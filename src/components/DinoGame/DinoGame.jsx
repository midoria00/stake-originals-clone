// DinoGame - React Wrapper integrating original Phaser game with betting
import { useEffect, useRef, useState, useCallback } from 'react';
import { DINO_SURVIVAL } from './difficulties';
import Phaser from 'phaser';
import {
    Button,
    Space,
    Tooltip,
    Typography,
    Modal,
    Drawer,
    Statistic,
    Row,
    Col,
    Card,
    Tag,
    App,
    Progress,
    InputNumber,
    Radio,
    Input,
    Divider,
    Popover,
    Switch
} from 'antd';
import {
    SettingOutlined,
    ExpandOutlined,
    BarChartOutlined,
    SafetyCertificateOutlined,
    SoundOutlined,
    FullscreenExitOutlined,
    TrophyOutlined,
    ThunderboltOutlined,
    CheckCircleOutlined,
    FireOutlined,
    StarOutlined,
    PlayCircleOutlined,
    StopOutlined,
    SyncOutlined,
    BugOutlined,
    CloseOutlined,
    BulbOutlined,
    LineChartOutlined,
    ReloadOutlined,
    RightOutlined
} from '@ant-design/icons';
import Chart from 'chart.js/auto';

// Import game config and scenes from original source
import CONFIG from './core/config/game';
import BootScene from './core/scenes/boot/BootScene';
import GameScene from './core/scenes/game/GameScene';
import ProvablyFair from '../../utils/ProvablyFair';
import { Coins, CoinIcon, Logo } from '../../brand/Brand';
import { t } from '../../i18n';
import { formatCoins, formatMultiplier, formatNumber } from '../../i18n/format';

import { useWallet } from '../../context/WalletContext';
import { gameApi, errorMessage, centsToCoins } from '../../account/api';
import { dinoMultiplier } from '../../games/dino/dino';
import MobileBetSheet from '../MobileBetSheet';
import './DinoGame.css';

const { Text, Title, Paragraph } = Typography;

// Difficulty presets
const DIFFICULTIES = {
    easy: { get label() { return t('dino.difficultyLevels.easy'); }, survivalChance: DINO_SURVIVAL.easy, multiplierPerJump: 1.15, color: '#35d06f' },
    medium: { get label() { return t('dino.difficultyLevels.medium'); }, survivalChance: DINO_SURVIVAL.medium, multiplierPerJump: 1.40, color: '#f7931a' },
    hard: { get label() { return t('dino.difficultyLevels.hard'); }, survivalChance: DINO_SURVIVAL.hard, multiplierPerJump: 1.90, color: '#ed4245' },
};

const DEFAULT_BALANCE = 200;

// Create the extended Game class
class DinoGameInstance extends Phaser.Game {
    static CONFIG = CONFIG.GAME;

    constructor(config, callbacks) {
        super(config);
        this.callbacks = callbacks;
        this.registerResizeHandler();
        this.addScenes();
        this.startScene();
    }

    registerResizeHandler() {
        this.scale.on('resize', () => {
            const { parentSize } = this.scale;
            const { width, height } = parentSize;

            if (width === this.prevParentWidth && height === this.prevParentHeight) {
                return;
            }

            this.prevParentWidth = width;
            this.prevParentHeight = height;
            this.resize(parentSize);
        });
    }

    addScenes() {
        this.scene.add(BootScene.CONFIG.NAME, BootScene);
        this.scene.add(GameScene.CONFIG.NAME, GameScene);
    }

    startScene() {
        this.scene.start(BootScene.CONFIG.NAME);
    }

    resize(parentSize) {
        const { width: parentWidth, height: parentHeight } = parentSize;
        const gameWidth = parentWidth < parentHeight
            ? DinoGameInstance.CONFIG.WIDTH.PORTRAIT
            : DinoGameInstance.CONFIG.WIDTH.LANDSCAPE;
        const gameHeight = DinoGameInstance.CONFIG.HEIGHT;

        this.canvas.style.width = `${parentWidth}px`;
        this.canvas.style.height = `${gameHeight * (parentWidth / gameWidth)}px`;
        this.scale.resize(gameWidth, gameHeight);
    }
}

function DinoGame() {
    App.useApp();
    const { balance, placeBet: walletPlaceBet, addWinnings, showToast, mode, syncWallet } = useWallet();
    const server = mode === 'server';
    // Server mode: the server rolls every obstacle. `busy` blocks parallel requests (ref covers same-tick clicks).
    const [busy, setBusy] = useState(false);
    const busyRef = useRef(false);
    const roundIdRef = useRef(null);
    const roundStepRef = useRef(0);
    // Round left open by an earlier visit (server mode): the player can cash it out or let the next bet close it.
    const [openRound, setOpenRound] = useState(null);
    const [betAmount, setBetAmount] = useState(1);
    const [difficulty, setDifficulty] = useState('medium');
    const [gamePhase, setGamePhase] = useState('idle'); // idle | betting | running | waiting | crashed | cashed_out
    const [obstaclesCleared, setObstaclesCleared] = useState(0);
    const [currentMultiplier, setCurrentMultiplier] = useState(1.00);
    const [potentialWin, setPotentialWin] = useState(0);
    const [lastResult, setLastResult] = useState(null);

    // Stats
    const [gamesPlayed, setGamesPlayed] = useState(0);
    const [highScore, setHighScore] = useState(0);
    const [totalWagered, setTotalWagered] = useState(0);
    const [totalProfit, setTotalProfit] = useState(0);

    // UI
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [statsDrawerOpen, setStatsDrawerOpen] = useState(false);
    const [fairnessModalOpen, setFairnessModalOpen] = useState(false);
    const [isDebugMode, setIsDebugMode] = useState(false);
    const [debugData, setDebugData] = useState(null);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [winRecords, setWinRecords] = useState([]);
    const [historyModalOpen, setHistoryModalOpen] = useState(false);
    const [hoveredProfitValue, setHoveredProfitValue] = useState(null);

    const gameContainerRef = useRef(null);
    const phaserContainerRef = useRef(null);
    const gameRef = useRef(null);
    const gameSceneRef = useRef(null);
    const betAmountRef = useRef(1);
    const difficultyRef = useRef('medium');
    const gamePhaseRef = useRef('idle');
    const placeBetRef = useRef(null);

    const widgetRef = useRef(null);
    const chartCanvasRef = useRef(null);
    const chartInstanceRef = useRef(null);
    const profitHistoryRef = useRef([0]);
    const isDragging = useRef(false);
    const dragOffset = useRef({ x: 0, y: 0 });

    // Provably Fair
    const fairnessRef = useRef(null);
    const [fairnessData, setFairnessData] = useState({
        serverSeedHash: t('dino.fair.loading'),
        clientSeed: t('dino.fair.loading'),
        nonce: 0,
    });
    const [revealedSeed, setRevealedSeed] = useState(null);
    const [clientSeedInput, setClientSeedInput] = useState('');

    // Debug Widget Refs
    const debugWidgetRef = useRef(null);
    const isDebugDragging = useRef(false);
    const debugDragOffset = useRef({ x: 0, y: 0 });

    // Initialize ProvablyFair
    useEffect(() => {
        const pf = new ProvablyFair();
        fairnessRef.current = pf;
        pf.waitReady().then(async () => {
            const data = await pf.getFairnessData();
            setFairnessData(data);
            setClientSeedInput(data.clientSeed);
        });
    }, []);

    // Keep refs in sync
    useEffect(() => { betAmountRef.current = betAmount; }, [betAmount]);
    useEffect(() => { difficultyRef.current = difficulty; }, [difficulty]);
    useEffect(() => { gamePhaseRef.current = gamePhase; }, [gamePhase]);

    // Force Dark Mode on game canvas when setting changes
    useEffect(() => {
        if (gameSceneRef.current && gameRef.current) {
            gameSceneRef.current.events.emit('FORCE_DARK_MODE', isDarkMode);
        }
    }, [isDarkMode]);

    // Fetch peek data for Fairness Debug whenever conditions change
    useEffect(() => {
        const pf = fairnessRef.current;
        if (isDebugMode && pf && pf._hashReady && !server) {
            const diff = DIFFICULTIES[difficulty];
            pf.peekDinoStep(diff.survivalChance).then(data => {
                setDebugData(data);
            }).catch(err => console.error("Peek info error:", err));
        }
    }, [isDebugMode, fairnessData, difficulty, gamePhase, server]);

    // Calculate multiplier from obstacles cleared with precise 99% RTP
    const getMultiplierForCleared = useCallback((cleared) => dinoMultiplier(difficulty, cleared), [difficulty]);

    // Resume: look for a round left open on the server.
    useEffect(() => {
        if (!server) {
            setOpenRound(null);
            return undefined;
        }
        let cancelled = false;
        gameApi.dino.current()
            .then(({ round }) => {
                if (cancelled || !round || round.status !== 'open' || roundIdRef.current || busyRef.current) return;
                const cleared = round.state?.cleared ?? 0;
                setOpenRound({ id: round.id, stake: centsToCoins(round.stake), difficulty: round.params.difficulty, cleared, multiplier: dinoMultiplier(round.params.difficulty, cleared) });
            })
            .catch((error) => { if (!cancelled) showToast('error', t('dino.toast.serverErrorTitle'), errorMessage(error)); });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [server]);

    // Initialize Phaser game
    useEffect(() => {
        if (!phaserContainerRef.current || gameRef.current) return;

        const config = {
            type: Phaser.AUTO,
            parent: phaserContainerRef.current,
            backgroundColor: '#fff',
            render: { antialias: false },
            scale: {
                width: CONFIG.GAME.WIDTH.LANDSCAPE,
                height: CONFIG.GAME.HEIGHT,
                mode: Phaser.Scale.ScaleModes.FIT,
                autoCenter: Phaser.Scale.CENTER_BOTH,
            },
            physics: {
                default: 'arcade',
                arcade: {
                    gravity: { y: 0 },
                    debug: false,
                },
            },
        };

        gameRef.current = new DinoGameInstance(config, {});

        // Wait for GameScene to be ready and hook into events
        const checkGame = setInterval(() => {
            const game = gameRef.current;
            if (game?.scene?.scenes?.length > 1) {
                const gameScene = game.scene.getScene('SCENE_GAME');
                if (gameScene && gameScene.events) {
                    gameSceneRef.current = gameScene;

                    // Hook into GAME_START and GAME_RESTART events
                    const onGameStartOrRestart = () => {
                        if (gamePhaseRef.current === 'betting') {
                            setGamePhase('running');
                            // Enable betting mode in Phaser
                            gameScene.events.emit(CONFIG.EVENTS.BETTING_MODE_ON);
                        }
                    };

                    gameScene.events.on(CONFIG.EVENTS.GAME_START, onGameStartOrRestart);
                    gameScene.events.on(CONFIG.EVENTS.GAME_RESTART, onGameStartOrRestart);

                    // Hook into WAITING_FOR_JUMP event (Phaser detected obstacle)
                    gameScene.events.on(CONFIG.EVENTS.WAITING_FOR_JUMP, (cleared) => {
                        setGamePhase('waiting');
                        setObstaclesCleared(cleared);
                    });

                    // Sync dark mode once scene is ready
                    gameScene.events.emit('FORCE_DARK_MODE', isDarkMode);

                    // Hook into GAME_OVER event
                    gameScene.events.on(CONFIG.EVENTS.GAME_OVER, (finalScore, hi) => {
                        if (gamePhaseRef.current === 'running' || gamePhaseRef.current === 'waiting') {
                            setGamePhase('crashed');
                            gamePhaseRef.current = 'crashed'; // Immediate sync to prevent multiple triggers
                            setTotalProfit(prev => prev - betAmountRef.current);
                            setWinRecords(prev => [...prev, -betAmountRef.current]);
                            setLastResult({
                                type: 'loss',
                                obstaclesCleared: gameSceneRef.current?.obstaclesCleared || 0,
                                amount: betAmountRef.current,
                            });

                            showToast('loss', t('dino.toast.crashTitle'), t('dino.toast.lossAmount', { amount: formatCoins(betAmountRef.current) }), 3000);
                        }
                    });

                    // Listen to UI restart from Phaser canvas
                    gameScene.events.on('UI_RESTART_REQUEST', () => {
                        if (placeBetRef.current) {
                            placeBetRef.current();
                        }
                    });

                    clearInterval(checkGame);
                }
            }
        }, 100);

        return () => {
            clearInterval(checkGame);
            if (gameRef.current) {
                gameRef.current.destroy(true);
                gameRef.current = null;
                gameSceneRef.current = null;
            }
        };
    }, []);

    // Place bet
    const placeBet = useCallback(async () => {
        if (betAmount <= 0 || betAmount > balance || busyRef.current) return;

        if (server) {
            busyRef.current = true;
            setBusy(true);
            try {
                // Starting a round also closes any abandoned one as a cash out.
                const response = await gameApi.dino.start({ stake: betAmount, difficulty });
                syncWallet(response.wallet);
                roundIdRef.current = response.round.id;
                roundStepRef.current = response.round.step;
                setOpenRound(null);
            } catch (error) {
                showToast('error', t('dino.toast.serverErrorTitle'), errorMessage(error));
                return;
            } finally {
                busyRef.current = false;
                setBusy(false);
            }
        } else if (!walletPlaceBet(betAmount, 'dino')) return;
        setTotalWagered(prev => prev + betAmount);
        setGamesPlayed(prev => prev + 1);
        setGamePhase('betting');
        setObstaclesCleared(0);
        setCurrentMultiplier(1.00);
        setPotentialWin(betAmount);
        setLastResult(null);

        showToast('bet', t('dino.toast.startedTitle'), t('dino.toast.startedDesc', { amount: formatCoins(betAmount), difficulty: DIFFICULTIES[difficulty].label }), 2500);

        // Trigger game start immediately without spacebar
        if (gameSceneRef.current) {
            // Need to update ref synchronously so the listener catches it this tick
            gamePhaseRef.current = 'betting';

            const scene = gameSceneRef.current;
            if (scene.isInitialStart) {
                scene.events.emit(CONFIG.EVENTS.GAME_START);
            } else {
                scene.events.emit(CONFIG.EVENTS.GAME_RESTART);
            }
        }
    }, [betAmount, balance, difficulty, showToast, walletPlaceBet, server, syncWallet]);

    // Keep placeBet ref updated for Phaser to call
    useEffect(() => {
        placeBetRef.current = placeBet;
    }, [placeBet]);

    // Shared end-of-run bookkeeping for a cash out (the wallet was already credited by the caller).
    const finishCashOut = useCallback((winAmount, multiplier, cleared) => {
        const gameScene = gameSceneRef.current;
        const profit = winAmount - betAmountRef.current;
        setTotalProfit(prev => prev + profit);
        setWinRecords(prev => [...prev, profit]);
        setLastResult({
            type: 'win',
            obstaclesCleared: cleared,
            multiplier,
            amount: winAmount,
            profit,
        });
        setGamePhase('cashed_out');
        gamePhaseRef.current = 'cashed_out'; // Immediate sync to prevent GAME_OVER listener from logging a loss

        // Disable betting mode and trigger game over to reset
        if (gameScene) {
            gameScene.events.emit(CONFIG.EVENTS.BETTING_MODE_OFF);
            gameScene.events.emit(CONFIG.EVENTS.GAME_OVER, gameScene.score, gameScene.highScore);
        }

        showToast('win', t('dino.toast.cashedTitle'), t('dino.toast.cashedDesc', { amount: formatCoins(winAmount - betAmountRef.current), multiplier: formatMultiplier(multiplier) }), 4000);
    }, [showToast]);

    // Jump (gamble for next obstacle): visitors use ProvablyFair, signed-in players ask the server
    const handleJump = useCallback(async () => {
        if (gamePhase !== 'waiting' || busyRef.current) return;
        const gameScene = gameSceneRef.current;
        if (!gameScene) return;

        const diff = DIFFICULTIES[difficultyRef.current];
        const pf = fairnessRef.current;

        let survived;
        let serverCleared;
        let serverMultiplier;
        if (server) {
            busyRef.current = true;
            setBusy(true);
            try {
                const response = await gameApi.dino.jump(roundIdRef.current, roundStepRef.current);
                if (response.outcome === 'cleared') {
                    roundStepRef.current = response.round.step;
                    survived = true;
                    serverCleared = response.cleared;
                    serverMultiplier = response.multiplier;
                } else {
                    if (response.wallet) syncWallet(response.wallet);
                    roundIdRef.current = null;
                    if (response.outcome === 'settled' && response.round?.payout > 0) {
                        // The round was already cashed out elsewhere.
                        finishCashOut(centsToCoins(response.round.payout), response.round.result?.multiplier ?? 1, response.round.result?.cleared ?? 0);
                        return;
                    }
                    survived = false;
                }
            } catch (error) {
                showToast('error', t('dino.toast.serverErrorTitle'), errorMessage(error));
                return;
            } finally {
                busyRef.current = false;
                setBusy(false);
            }
        } else if (pf) {
            // Use ProvablyFair HMAC-SHA256
            const result = await pf.generateDinoStep(diff.survivalChance);
            survived = result.survived;
            // Update fairness data
            const data = await pf.getFairnessData();
            setFairnessData(data);
        } else {
            // Fallback
            survived = Math.random() < diff.survivalChance;
        }

        if (survived) {
            // RNG says survive!
            gameScene.events.emit(CONFIG.EVENTS.JUMP_SUCCESS);
            const newCleared = serverCleared ?? obstaclesCleared + 1;
            const newMult = serverMultiplier ?? getMultiplierForCleared(newCleared);
            setObstaclesCleared(newCleared);
            setCurrentMultiplier(newMult);
            setPotentialWin(betAmountRef.current * newMult);
            // Keep gamePhase as 'running' - the next WAITING_FOR_JUMP event
            // will set it to 'waiting' when the next obstacle approaches
            setGamePhase('running');

            if (newCleared > highScore) setHighScore(newCleared);

            showToast('win', t('dino.toast.clearedTitle'), t('dino.toast.clearedDesc', { count: newCleared, multiplier: formatMultiplier(newMult) }), 1500);
        } else {
            // RNG says die!
            gameScene.events.emit(CONFIG.EVENTS.JUMP_FAIL);
            // Don't change gamePhase here - GAME_OVER event from Phaser will handle it
        }
    }, [gamePhase, obstaclesCleared, getMultiplierForCleared, highScore, showToast, server, syncWallet, finishCashOut]);

    // Cash out
    const cashOut = useCallback(async () => {
        if (gamePhase !== 'waiting' && gamePhase !== 'running') return;
        if (busyRef.current) return;

        if (server) {
            busyRef.current = true;
            setBusy(true);
            try {
                const response = await gameApi.dino.cashout(roundIdRef.current);
                if (response.wallet) syncWallet(response.wallet);
                roundIdRef.current = null;
                finishCashOut(centsToCoins(response.round.payout), response.round.result?.multiplier ?? currentMultiplier, response.round.result?.cleared ?? obstaclesCleared);
            } catch (error) {
                showToast('error', t('dino.toast.serverErrorTitle'), errorMessage(error));
            } finally {
                busyRef.current = false;
                setBusy(false);
            }
            return;
        }

        const winAmount = betAmountRef.current * currentMultiplier;
        addWinnings(winAmount, 'dino');
        finishCashOut(winAmount, currentMultiplier, obstaclesCleared);
    }, [gamePhase, currentMultiplier, obstaclesCleared, showToast, server, syncWallet, finishCashOut, addWinnings]);

    // Cash out a round left open by an earlier visit (server mode only).
    const cashOutOpenRound = useCallback(async () => {
        if (!openRound || busyRef.current) return;
        busyRef.current = true;
        setBusy(true);
        try {
            const response = await gameApi.dino.cashout(openRound.id);
            if (response.wallet) syncWallet(response.wallet);
            const payout = centsToCoins(response.round.payout);
            setOpenRound(null);
            setWinRecords(prev => [...prev, payout - openRound.stake]);
            setTotalProfit(prev => prev + payout - openRound.stake);
            showToast('win', t('dino.toast.cashedTitle'), t('dino.toast.cashedDesc', { amount: formatCoins(payout - openRound.stake), multiplier: formatMultiplier(openRound.multiplier) }), 4000);
        } catch (error) {
            showToast('error', t('dino.toast.serverErrorTitle'), errorMessage(error));
        } finally {
            busyRef.current = false;
            setBusy(false);
        }
    }, [openRound, showToast, syncWallet]);

    // Fullscreen
    const toggleFullscreen = useCallback(() => {
        if (!document.fullscreenElement) {
            gameContainerRef.current?.requestFullscreen();
        } else {
            document.exitFullscreen();
        }
    }, []);

    useEffect(() => {
        const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
        document.addEventListener('fullscreenchange', onChange);
        return () => document.removeEventListener('fullscreenchange', onChange);
    }, []);

    // Handle client seed change
    const handleChangeClientSeed = useCallback(async () => {
        const pf = fairnessRef.current;
        if (!pf || !clientSeedInput) return;
        await pf.setClientSeed(clientSeedInput);
        const data = await pf.getFairnessData();
        setFairnessData(data);
    }, [clientSeedInput]);

    // Handle seed rotation (reveals current seed)
    const handleRotateSeed = useCallback(async () => {
        const pf = fairnessRef.current;
        if (!pf) return;
        const revealed = await pf.rotateSeed();
        setRevealedSeed(revealed);
        const data = await pf.getFairnessData();
        setFairnessData(data);
        setClientSeedInput(data.clientSeed);
    }, []);

    // Destroy chart when window closes
    useEffect(() => {
        if (!statsDrawerOpen) {
            if (chartInstanceRef.current) {
                chartInstanceRef.current.destroy();
                chartInstanceRef.current = null;
            }
        }
    }, [statsDrawerOpen]);

    // Setup Chart.js
    useEffect(() => {
        if (!statsDrawerOpen || !chartCanvasRef.current) return;

        const WIN_COLOR = 'rgb(74, 222, 128)';
        const WIN_COLOR_FILL = 'rgba(74, 222, 128, 0.3)';
        const LOSS_COLOR = 'rgb(248, 113, 113)';
        const LOSS_COLOR_FILL = 'rgba(248, 113, 113, 0.3)';
        const X_AXIS_COLOR = '#2a3f4d';
        const POINT_HOVER_COLOR = '#fff';

        const profitHistory = [0];
        let runningTotal = 0;
        winRecords.forEach(profit => {
            runningTotal += profit;
            profitHistory.push(runningTotal);
        });
        profitHistoryRef.current = profitHistory;

        if (chartInstanceRef.current) {
            chartInstanceRef.current.data.labels = Array(profitHistory.length).fill(0);
            chartInstanceRef.current.data.datasets[0].data = profitHistory;
            chartInstanceRef.current.update();
        } else {
            chartInstanceRef.current = new Chart(chartCanvasRef.current, {
                type: 'line',
                data: {
                    labels: Array(profitHistory.length).fill(0),
                    datasets: [
                        {
                            label: t('dino.stats.profit'),
                            data: profitHistory,
                            fill: { target: 'origin', above: WIN_COLOR_FILL, below: LOSS_COLOR_FILL },
                            cubicInterpolationMode: 'monotone',
                            segment: {
                                borderColor: (ctx) => {
                                    if (!ctx.p0 || !ctx.p1) return WIN_COLOR;
                                    const y0 = ctx.p0.parsed.y;
                                    const y1 = ctx.p1.parsed.y;
                                    if (y1 === 0) return y0 < 0 ? LOSS_COLOR : WIN_COLOR;
                                    return y1 < 0 ? LOSS_COLOR : WIN_COLOR;
                                },
                            },
                            pointRadius: 0,
                            pointHoverRadius: 5,
                            pointHoverBackgroundColor: POINT_HOVER_COLOR,
                            pointHoverBorderColor: POINT_HOVER_COLOR,
                        },
                    ],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    animations: { y: { duration: 0 } },
                    interaction: { intersect: false, mode: 'index' },
                    plugins: { legend: { display: false }, tooltip: { enabled: false } },
                    scales: {
                        x: { display: false },
                        y: {
                            border: { display: false },
                            grid: { color: (ctx) => (ctx.tick.value === 0 ? X_AXIS_COLOR : 'transparent'), lineWidth: 2 },
                            ticks: { display: false },
                            grace: '1%',
                        },
                    },
                    onHover: (_, elements) => {
                        if (elements.length) {
                            const idx = elements[0].index;
                            const val = profitHistoryRef.current[idx];
                            setHoveredProfitValue(val !== undefined ? val : null);
                        } else {
                            setHoveredProfitValue(null);
                        }
                    },
                },
            });
        }
    }, [statsDrawerOpen, winRecords]);

    // Drag handler for debug widget
    const handleDebugDragStart = useCallback((e) => {
        if (!debugWidgetRef.current) return;
        isDebugDragging.current = true;
        const rect = debugWidgetRef.current.getBoundingClientRect();
        debugDragOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };

        const handleMouseMove = (moveEvt) => {
            if (!isDebugDragging.current || !debugWidgetRef.current) return;
            const newX = moveEvt.clientX - debugDragOffset.current.x;
            const newY = moveEvt.clientY - debugDragOffset.current.y;
            // Clamp to viewport
            const maxX = window.innerWidth - debugWidgetRef.current.offsetWidth;
            const maxY = window.innerHeight - debugWidgetRef.current.offsetHeight;
            debugWidgetRef.current.style.left = `${Math.max(0, Math.min(newX, maxX))}px`;
            debugWidgetRef.current.style.top = `${Math.max(0, Math.min(newY, maxY))}px`;
            debugWidgetRef.current.style.right = 'auto';
            debugWidgetRef.current.style.bottom = 'auto';
            debugWidgetRef.current.style.transform = 'none'; // Prevents centering transform from messing up
        };

        const handleMouseUp = () => {
            isDebugDragging.current = false;
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    }, []);

    // Drag handler for Live Stats widget
    const handleDragStart = useCallback((e) => {
        if (!widgetRef.current) return;
        isDragging.current = true;
        const rect = widgetRef.current.getBoundingClientRect();
        dragOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };

        const handleMouseMove = (moveEvt) => {
            if (!isDragging.current || !widgetRef.current) return;
            const newX = moveEvt.clientX - dragOffset.current.x;
            const newY = moveEvt.clientY - dragOffset.current.y;
            // Clamp to viewport
            const maxX = window.innerWidth - widgetRef.current.offsetWidth;
            const maxY = window.innerHeight - widgetRef.current.offsetHeight;
            widgetRef.current.style.left = `${Math.max(0, Math.min(newX, maxX))}px`;
            widgetRef.current.style.top = `${Math.max(0, Math.min(newY, maxY))}px`;
            widgetRef.current.style.right = 'auto';
            widgetRef.current.style.bottom = 'auto';
            widgetRef.current.style.transform = 'none'; // Clear any residual transform
        };

        const handleMouseUp = () => {
            isDragging.current = false;
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    }, []);

    const diffConfig = DIFFICULTIES[difficulty];
    const isPlaying = gamePhase === 'running' || gamePhase === 'waiting';
    const canBet = gamePhase === 'idle' || gamePhase === 'crashed' || gamePhase === 'cashed_out';

    const winsCount = winRecords.filter(r => r > 0).length;
    const lossesCount = winRecords.filter(r => r < 0).length;

    return (
        <div className="dino-game-page" ref={gameContainerRef}>
            <div className="dino-main">
                <div className="dino-container">
                    {/* Betting Sidebar */}
                    <MobileBetSheet
                        title={t('dino.betControls')}
                        className={`dino-bet-sheet${isPlaying ? ' dino-bet-sheet--playing' : ''}`}
                        collapseOn={gamePhase === 'running' || gamePhase === 'waiting'}
                    >
                        <div className="dino-sidebar">
                        {/* Bet Amount */}
                        <div className="form-group">
                            <div className="form-header">
                                <label className="form-label" style={{ margin: 0 }}>{t('dino.betAmount')}</label>
                                <Text type="secondary" style={{ margin: 0 }}><Coins value={betAmount ?? 0} size={14} /></Text>
                            </div>
                            <div className="input-row">
                                <InputNumber
                                    value={betAmount}
                                    onChange={(val) => setBetAmount(Math.max(0.1, isNaN(Number(val)) ? 0.1 : Number(val)))}
                                    min={0.1}
                                    step={0.1}
                                    disabled={!canBet}
                                    style={{ flex: 1 }}
                                    controls={false}
                                    formatter={(v) => `${v}`}
                                    parser={(v) => v.replace(/,/g, '')}
                                    addonBefore={
                                        <div className="dino-currency-icon"><CoinIcon size={16} /></div>
                                    }
                                />
                                <Button.Group className="dino-btn-group">
                                    <Button
                                        onClick={() => setBetAmount(prev => Math.max(0.1, parseFloat((Number(prev || 0.1) / 2).toFixed(2))))}
                                        disabled={!canBet}
                                        aria-label={t('dino.half')}
                                    >
                                        ½
                                    </Button>
                                    <Button
                                        onClick={() => setBetAmount(prev => Math.min(balance, parseFloat((Number(prev || 0.1) * 2).toFixed(2))))}
                                        disabled={!canBet}
                                        aria-label={t('dino.double')}
                                    >
                                        2×
                                    </Button>
                                </Button.Group>
                            </div>
                            {betAmount > balance && (
                                <p className="error-text">{t('dino.betTooHigh')}</p>
                            )}
                        </div>

                        {/* Difficulty Selector */}
                        <div className="form-group difficulty-section">
                            <div className="form-header" style={{ marginBottom: 12 }}>
                                <label className="form-label" style={{ margin: 0 }}>{t('dino.difficulty')}</label>
                                <div
                                    className="survive-badge"
                                    style={{ '--diff-color': diffConfig.color }}
                                >
                                    <div className="survive-indicator"></div>
                                    {t('dino.surviveChance', { percent: Math.round(diffConfig.survivalChance * 100) })}
                                </div>
                            </div>
                            <div className="difficulty-tabs">
                                {Object.entries(DIFFICULTIES).map(([key, val]) => (
                                    <button
                                        key={key}
                                        className={`diff-tab ${difficulty === key ? 'active' : ''}`}
                                        onClick={() => setDifficulty(key)}
                                        disabled={!canBet}
                                        style={{ '--diff-color': val.color }}
                                    >
                                        {val.label}
                                    </button>
                                ))}
                            </div>
                            <div className="difficulty-info">
                                <Text type="secondary" style={{ fontSize: 11 }}>
                                    {t(server ? 'dino.rtpServer' : 'dino.rtp', { rtp: '99%' })}
                                </Text>
                            </div>
                        </div>

                        {/* Round left open on the server */}
                        {server && canBet && openRound && (
                            <div className="last-win-card current">
                                <div className="last-win-header">
                                    <FireOutlined className="fire-icon" />
                                    <span>{t('dino.openRound.title')}</span>
                                </div>
                                <div className="last-win-multiplier">{formatMultiplier(openRound.multiplier)}</div>
                                <div className="last-win-score">{t('dino.cleared', { count: openRound.cleared })}</div>
                                <button className="bet-button" style={{ marginTop: 8 }} onClick={cashOutOpenRound} disabled={busy}>
                                    <TrophyOutlined /> {t('dino.cashOut')} <Coins value={openRound.stake * openRound.multiplier} size={14} />
                                </button>
                                <Text type="secondary" style={{ fontSize: 11 }}>{t('dino.openRound.hint')}</Text>
                            </div>
                        )}

                        {/* Action Buttons */}
                        {canBet && (
                            <button
                                className="bet-button"
                                onClick={placeBet}
                                disabled={betAmount <= 0 || betAmount > balance || busy}
                            >
                                <PlayCircleOutlined /> {gamePhase === 'idle' ? t('dino.placeBet') : t('dino.playAgain')}
                            </button>
                        )}

                        {(gamePhase === 'running' || gamePhase === 'waiting') && (
                            <div className="jump-decision">
                                <button
                                    className="bet-button jump-btn"
                                    style={{ marginBottom: '12px' }}
                                    onClick={handleJump}
                                    disabled={gamePhase !== 'waiting' || busy}
                                >
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                            <ThunderboltOutlined /> {t('dino.jump')}
                                        </div>
                                        <div style={{ fontSize: '12px', fontWeight: '500', color: gamePhase === 'waiting' ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.4)', textTransform: 'none', marginTop: '4px' }}>
                                            {t('dino.jumpRisk', { multiplier: formatMultiplier(getMultiplierForCleared(obstaclesCleared + 1)) })}
                                        </div>
                                    </div>
                                </button>
                                <button
                                    className="bet-button"
                                    onClick={cashOut}
                                    disabled={busy || !(gamePhase === 'waiting' || (gamePhase === 'running' && obstaclesCleared > 0))}
                                >
                                    <TrophyOutlined /> {t('dino.cashOut')} <Coins value={betAmount * currentMultiplier} size={14} />
                                </button>
                            </div>
                        )}

                        {/* Current Status Card */}
                        {isPlaying && (
                            // Phones: the collapsed sheet keeps only PULAR!/SACAR; the run card shows when expanded.
                            <div className="last-win-card current mobile-sheet-secondary">
                                <div className="last-win-header">
                                    <FireOutlined className="fire-icon" />
                                    <span>{t('dino.currentRun')}</span>
                                </div>
                                <div className="last-win-multiplier" style={{ '--run-color': diffConfig.color }}>
                                    {formatMultiplier(currentMultiplier)}
                                </div>
                                <div className="last-win-amount">
                                    +<Coins value={betAmount * currentMultiplier} size={14} />
                                </div>
                                <div className="last-win-score">
                                    {t('dino.cleared', { count: obstaclesCleared })}
                                </div>
                            </div>
                        )}



                        {/* Last Result Card */}
                        {lastResult && (
                            <div className={`last-win-card mobile-sheet-secondary ${lastResult.type === 'loss' ? 'lost' : 'won'}`}>
                                <div className="last-win-header">
                                    <TrophyOutlined />
                                    <span>{t('dino.lastGame')}</span>
                                </div>
                                {lastResult.type === 'loss' ? (
                                    <>
                                        <div className="last-win-result lost">💀 {t('dino.crashed')}</div>
                                        <div className="last-win-score">{t('dino.cleared', { count: lastResult.obstaclesCleared })}</div>
                                    </>
                                ) : (
                                    <>
                                        <div className="last-win-multiplier">{formatMultiplier(lastResult.multiplier)}</div>
                                        <div className="last-win-amount">+<Coins value={lastResult.profit ?? lastResult.amount} size={14} /></div>
                                        <div className="last-win-score">{t('dino.cleared', { count: lastResult.obstaclesCleared })}</div>
                                    </>
                                )}
                            </div>
                        )}

                        {/* Footer */}
                        <div className="sidebar-footer mobile-sheet-secondary">
                            <Tooltip title={t('dino.liveStats')}>
                                <Button type="text" icon={<LineChartOutlined />} aria-label={t('dino.liveStats')} className="footer-btn" onClick={() => setStatsDrawerOpen(true)} />
                            </Tooltip>
                            <Tooltip title={t('dino.dashboard')}>
                                <Button type="text" icon={<BarChartOutlined />} aria-label={t('dino.dashboard')} className="footer-btn" onClick={() => setHistoryModalOpen(true)} />
                            </Tooltip>
                            <Tooltip title={t('dino.fairness')}>
                                <Button type="text" icon={<SafetyCertificateOutlined />} aria-label={t('dino.fairness')} className="footer-btn" onClick={() => setFairnessModalOpen(true)} />
                            </Tooltip>
                        </div>
                        </div>
                    </MobileBetSheet>

                    {/* Game Area */}
                    <div className="dino-game-area">
                        <div className="game-hud">
                            <div className="hud-item score">
                                <span className="hud-label">{t('dino.hud.jumps')}</span>
                                <span className="hud-value">{obstaclesCleared}</span>
                            </div>
                            <div className="hud-item highscore">
                                <span className="hud-label">{t('dino.hud.best')}</span>
                                <span className="hud-value">{highScore}</span>
                            </div>
                            {isPlaying && (
                                <div className="hud-item multiplier">
                                    <span className="hud-value multiplier-glow" style={{ color: diffConfig.color }}>
                                        {formatMultiplier(currentMultiplier)}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Phaser Game Container */}
                        <div ref={phaserContainerRef} className="phaser-container" />

                        {gamePhase === 'idle' && (
                            <div className="bet-overlay">
                                <div className="bet-overlay-content">
                                    <div className="dino-icon">🦖</div>
                                    <div className="overlay-title">{t('dino.overlayTitle')}</div>
                                    <div className="overlay-subtitle">{t('dino.overlaySubtitle')}</div>
                                </div>
                            </div>
                        )}

                        {gamePhase === 'waiting' && (
                            <div className="obstacle-warning">
                                <div className="warning-pulse">⚠️ {t('dino.obstacleAhead')}</div>
                                <div className="warning-sub">{t('dino.obstacleChoice')}</div>
                            </div>
                        )}

                        {/* Debug Overlay */}
                        {isDebugMode && fairnessData && !server && (
                            <div className="fixed-widget debug-widget fade-in-scale" ref={debugWidgetRef}>
                                <div className="widget-header debug-widget-header" onMouseDown={handleDebugDragStart}>
                                    <div className="widget-title">
                                        <BugOutlined style={{ color: 'var(--primary)', fontSize: 18 }} />
                                        <span style={{ color: 'var(--primary)' }}>{t('dino.debug.title')}</span>
                                    </div>
                                    <div className="widget-actions">
                                        <button className="widget-btn-icon" aria-label={t('dino.debug.tooltip')} onMouseDown={(e) => e.stopPropagation()} onClick={() => setIsDebugMode(false)}>
                                            <CloseOutlined />
                                        </button>
                                    </div>
                                </div>
                                <div className="widget-content debug-widget-content">
                                    <div className="debug-row">
                                        <span className="debug-label">{t('dino.debug.nextHash')}</span>
                                        <span className="debug-value">{fairnessData.serverSeedHash?.substring(0, 16) || fairnessData.serverSeed?.substring(0, 16)}...</span>
                                    </div>
                                    <div className="debug-row">
                                        <span className="debug-label">{t('dino.debug.clientSeed')}</span>
                                        <span className="debug-value">{fairnessData.clientSeed?.substring(0, 10)}...</span>
                                    </div>
                                    <div className="debug-row">
                                        <span className="debug-label">{t('dino.debug.nextNonce')}</span>
                                        <span className="debug-value">{fairnessData.nonce}</span>
                                    </div>
                                    <div className="debug-target">
                                        {t('dino.debug.difficulty')} <span className="target-bin">{DIFFICULTIES[difficulty].label}</span>
                                        <div style={{ fontSize: 13, color: '#fff', marginTop: 4, textShadow: 'none' }}>
                                            {t('dino.debug.survival')} <span style={{ color: 'var(--primary)' }}>{Math.round(DIFFICULTIES[difficulty].survivalChance * 100)}%</span>
                                        </div>
                                    </div>

                                    {debugData && (
                                        <div className="debug-path-row" style={{ marginTop: 12 }}>
                                            <div style={{ color: '#b1bad3', fontSize: 11, width: '100%', textAlign: 'center', marginBottom: 4 }}>{t('dino.debug.prediction')}</div>
                                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                                                <span style={{ color: '#fff', fontSize: 16 }}>
                                                    {t('dino.debug.roll')} <span style={{ color: '#00b4d8' }}>{(debugData.roll * 100).toFixed(2)}</span>
                                                </span>
                                                <span style={{ color: '#fff', fontSize: 18, fontWeight: 'bold' }}>
                                                    {t('dino.debug.status')} <span style={{ color: debugData.survived ? 'var(--success)' : '#ff4d4f' }}>
                                                        {debugData.survived ? t('dino.debug.survive') : t('dino.debug.crash')}
                                                    </span>
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Bottom Controls */}
                        <div className="game-controls">
                            <Space>
                                <Popover
                                    content={
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 8px' }}>
                                            <BulbOutlined style={{ fontSize: 16, color: isDarkMode ? '#f7931a' : '#8c9bac' }} />
                                            <span style={{ color: '#fff', fontSize: 13, fontWeight: 500 }}>{t('dino.canvasDark')}</span>
                                            <Switch size="small" aria-label={t('dino.canvasDark')} checked={isDarkMode} onChange={setIsDarkMode} />
                                        </div>
                                    }
                                    title={null}
                                    trigger="click"
                                    placement="topLeft"
                                    overlayInnerStyle={{ background: '#1a2c38', border: '1px solid #2a3f4d', borderRadius: 8 }}
                                >
                                    <Tooltip title={t('dino.settings')}>
                                        <Button type="text" icon={<SettingOutlined />} aria-label={t('dino.settings')} className="control-btn" />
                                    </Tooltip>
                                </Popover>
                                <Tooltip title={t('dino.fullscreen')}>
                                    <Button type="text" icon={isFullscreen ? <FullscreenExitOutlined /> : <ExpandOutlined />} aria-label={t('dino.fullscreen')} className="control-btn" onClick={toggleFullscreen} />
                                </Tooltip>
                                <Tooltip title={soundEnabled ? t('dino.mute') : t('dino.unmute')}>
                                    <Button type="text" icon={<SoundOutlined />} aria-label={soundEnabled ? t('dino.mute') : t('dino.unmute')} className={`control-btn ${!soundEnabled ? 'muted' : ''}`} onClick={() => setSoundEnabled(!soundEnabled)} />
                                </Tooltip>
                                {/* Debug shows the next result before it is played: development builds only. */}
                                {import.meta.env.DEV && (
                                    <Tooltip title={t('dino.debug.tooltip')}>
                                        <Button type="text" icon={<BugOutlined style={{ color: isDebugMode ? 'var(--primary)' : undefined }} />} aria-label={t('dino.debug.tooltip')} className={`control-btn ${isDebugMode ? 'active' : ''}`} onClick={() => setIsDebugMode(!isDebugMode)} />
                                    </Tooltip>
                                )}
                            </Space>
                            <span className="logo" style={{ color: 'var(--text-primary)' }}><Logo size={24} /></span>
                            <Button type="text" icon={<SafetyCertificateOutlined />} className="fairness-btn" onClick={() => setFairnessModalOpen(true)}>
                                {t('dino.fairness')}
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Multiplier Track */}
                <div className="milestones-bar">
                    <div className="milestones-header">
                        <ThunderboltOutlined />
                        <span>{t('dino.track', { difficulty: DIFFICULTIES[difficulty].label })}</span>
                    </div>
                    <div className="milestones-list">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((jump) => {
                            const mult = getMultiplierForCleared(jump);
                            return (
                                <Tag
                                    key={jump}
                                    className={`milestone-tag ${obstaclesCleared >= jump ? 'achieved' : ''} ${obstaclesCleared + 1 === jump ? 'next' : ''}`}
                                >
                                    {t('dino.trackJump', { jump, multiplier: formatMultiplier(mult) })}
                                </Tag>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Live Stats Draggable Widget */}
            {statsDrawerOpen && (
                <div className="fixed-widget fade-in-scale" ref={widgetRef}>
                    <div className="widget-header" onMouseDown={handleDragStart}>
                        <div className="widget-title">
                            <LineChartOutlined style={{ fontSize: 20, color: '#94a3b8' }} />
                            <span>{t('dino.liveStats')}</span>
                        </div>
                        <div className="widget-actions">
                            <Tooltip title={t('dino.stats.reset')} placement="topRight">
                                <button className="widget-btn-icon" aria-label={t('dino.stats.reset')} onMouseDown={(e) => e.stopPropagation()} onClick={() => setWinRecords([])}>
                                    <ReloadOutlined />
                                </button>
                            </Tooltip>
                            <Tooltip title={t('dino.stats.viewHistory')} placement="topRight">
                                <button className="widget-btn-icon" aria-label={t('dino.stats.viewHistory')} onMouseDown={(e) => e.stopPropagation()} onClick={() => { setHistoryModalOpen(true); setStatsDrawerOpen(false); }}>
                                    <RightOutlined />
                                </button>
                            </Tooltip>
                            <button className="widget-btn-icon" aria-label={t('dino.liveStats')} onMouseDown={(e) => e.stopPropagation()} onClick={() => setStatsDrawerOpen(false)}>
                                <CloseOutlined />
                            </button>
                        </div>
                    </div>

                    <div className="widget-content">
                        {/* Profit Overview */}
                        <div className="profit-box">
                            <div className="profit-main">
                                <p className="label">{t('dino.stats.profit')}</p>
                                <p className="value" style={{ color: totalProfit >= 0 ? '#4ade80' : '#f87171' }}>
                                    <Coins value={totalProfit} size={16} />
                                </p>
                            </div>
                            <div className="profit-divider"></div>
                            <div className="profit-stats">
                                <div className="stat-row">
                                    <p className="label">{t('dino.stats.wins')}</p>
                                    <p className="value" style={{ color: '#4ade80' }}>{formatNumber(winsCount)}</p>
                                </div>
                                <div className="stat-row">
                                    <p className="label">{t('dino.stats.losses')}</p>
                                    <p className="value" style={{ color: '#f87171' }}>{formatNumber(lossesCount)}</p>
                                </div>
                            </div>
                        </div>

                        {/* Chart.js Container */}
                        <div className="chart-box" onMouseLeave={() => setHoveredProfitValue(null)}>
                            <p className="label">{t('dino.stats.history')}</p>
                            {hoveredProfitValue !== null && (
                                <p className="hovered-value" style={{ color: hoveredProfitValue >= 0 ? '#4ade80' : '#f87171' }}>
                                    {hoveredProfitValue >= 0 ? '' : '-'}<Coins value={Math.abs(hoveredProfitValue)} size={14} />
                                </p>
                            )}
                            <div className="canvas-wrapper">
                                <canvas ref={chartCanvasRef}></canvas>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Statistics Dashboard */}
            <Modal
                title={
                    <Space className="history-window-header-title">
                        <div className="icon-wrapper"><ThunderboltOutlined /></div>
                        <span>{t('dino.history.title')}</span>
                    </Space>
                }
                centered
                footer={null}
                onCancel={() => setHistoryModalOpen(false)}
                open={historyModalOpen}
                width={460}
                rootClassName="dino-history-modal-portal mobile-game-modal"
                className="history-window box-modal-3d"
                closeIcon={<CloseOutlined style={{ color: '#94a3b8' }} />}
            >
                <div className="history-window-content">
                    {/* Achievements Summary Style */}
                    <div className="dashboard-section">
                        <div className="section-title">{t('dino.history.lifetime')}</div>
                        <div className="profit-box" style={{ background: 'transparent', padding: 0, border: 'none' }}>
                            <div className="profit-main" style={{ marginBottom: 12 }}>
                                <p className="label">{t('dino.history.totalProfit')}</p>
                                <p className="value" style={{ color: totalProfit >= 0 ? '#4ade80' : '#f87171' }}>
                                    {totalProfit >= 0 ? '+' : ''}<Coins value={totalProfit} size={16} />
                                </p>
                            </div>
                            <div className="profit-divider" style={{ background: 'rgba(255,255,255,0.05)' }}></div>
                            <div className="profit-stats" style={{ marginTop: 12 }}>
                                <div className="stat-row">
                                    <p className="label">{t('dino.history.totalWagered')}</p>
                                    <p className="value" style={{ color: '#00b4d8' }}><Coins value={totalWagered} size={14} /></p>
                                </div>
                                <div className="stat-row">
                                    <p className="label">{t('dino.history.bestRun')}</p>
                                    <p className="value" style={{ color: '#ffd700' }}>{t('dino.history.bestRunValue', { count: highScore })}</p>
                                </div>
                                <div className="stat-row">
                                    <p className="label">{t('dino.history.gamesPlayed')}</p>
                                    <p className="value" style={{ color: '#fff' }}>{formatNumber(gamesPlayed)}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="dashboard-section">
                        <div className="section-title">{t('dino.history.achievements')}</div>
                        <div className="achievements-row">
                            <div className={`achievement-badge ${gamesPlayed > 0 ? 'unlocked' : 'locked'}`}>
                                <div className="achievement-icon"><StarOutlined /></div>
                                <div className="achievement-title">{t('dino.history.firstRun')}</div>
                            </div>
                            <div className={`achievement-badge ${highScore >= 5 ? 'unlocked' : 'locked'}`}>
                                <div className="achievement-icon"><FireOutlined /></div>
                                <div className="achievement-title">{t('dino.history.survivor5')}</div>
                            </div>
                            <div className={`achievement-badge ${totalProfit > 0 ? 'unlocked' : 'locked'}`}>
                                <div className="achievement-icon"><TrophyOutlined /></div>
                                <div className="achievement-title">{t('dino.history.inProfit')}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </Modal>

            {/* Fairness Modal */}
            <Modal
                title={
                    <Space>
                        <SafetyCertificateOutlined style={{ color: 'var(--primary)' }} />
                        <span>{t('dino.fair.title')}</span>
                    </Space>
                }
                open={fairnessModalOpen}
                onCancel={() => setFairnessModalOpen(false)}
                footer={null}
                width={480}
                rootClassName="dino-fairness-modal-portal mobile-game-modal"
                className="fairness-modal box-modal-3d"
                centered
                styles={{
                    content: { background: '#1a2c38', padding: 0 }
                }}
            >
                {server ? (
                    <div className="fairness-header">
                        <Title level={5}>
                            <CheckCircleOutlined style={{ marginRight: 8 }} />
                            {t('dino.fair.serverHeading')}
                        </Title>
                        <Paragraph>{t('dino.fair.serverNotice')}</Paragraph>
                    </div>
                ) : (<>
                <div className="fairness-header">
                    <Title level={5}>
                        <CheckCircleOutlined style={{ marginRight: 8 }} />
                        {t('dino.fair.heading')}
                    </Title>
                    <Paragraph>{t('dino.fair.description')}</Paragraph>
                </div>

                <div className="fairness-item">
                    <span className="fairness-label">{t('dino.fair.serverHash')}</span>
                    <div className="fairness-value">
                        <Text copyable={{ text: fairnessData.serverSeedHash }} style={{ fontSize: 11, wordBreak: 'break-all' }}>
                            {fairnessData.serverSeedHash?.slice(0, 24)}...
                        </Text>
                    </div>
                </div>

                <div className="fairness-item">
                    <span className="fairness-label">{t('dino.fair.clientSeed')}</span>
                    <div className="fairness-value" style={{ display: 'flex', gap: 6 }}>
                        <Input
                            size="small"
                            aria-label={t('dino.fair.clientSeed')}
                            value={clientSeedInput}
                            onChange={e => setClientSeedInput(e.target.value)}
                            style={{ background: '#2f4553', border: 'none', color: '#fff', flex: 1, fontSize: 12 }}
                        />
                        <Button size="small" onClick={handleChangeClientSeed} icon={<CheckCircleOutlined />} aria-label={t('dino.fair.applySeed')} />
                    </div>
                </div>

                <div className="fairness-item">
                    <span className="fairness-label">{t('dino.fair.nonce')}</span>
                    <div className="fairness-value">
                        <Text style={{ background: 'rgba(47, 69, 83, 0.5)', padding: '4px 12px', borderRadius: 6, color: '#fff' }}>
                            {fairnessData.nonce}
                        </Text>
                    </div>
                </div>

                <div className="fairness-item">
                    <span className="fairness-label">{t('dino.fair.difficulty')}</span>
                    <div className="fairness-value">
                        <Tag color={DIFFICULTIES[difficulty].color === '#35d06f' ? 'success' : DIFFICULTIES[difficulty].color === '#f7931a' ? 'warning' : 'error'}>
                            {DIFFICULTIES[difficulty].label} ({Math.round(DIFFICULTIES[difficulty].survivalChance * 100)}%)
                        </Tag>
                    </div>
                </div>

                <Divider style={{ borderColor: 'rgba(255,255,255,0.06)', margin: '12px 0' }} />

                {revealedSeed && (
                    <div style={{ marginBottom: 12 }}>
                        <Text type="secondary" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                            {t('dino.fair.previous')}
                        </Text>
                        <div className="fairness-item" style={{ marginTop: 6 }}>
                            <span className="fairness-label">{t('dino.fair.seed')}</span>
                            <div className="fairness-value">
                                <Text copyable={{ text: revealedSeed.serverSeed }} style={{ fontSize: 10, wordBreak: 'break-all' }}>
                                    {revealedSeed.serverSeed.slice(0, 20)}...
                                </Text>
                            </div>
                        </div>
                        <div className="fairness-item">
                            <span className="fairness-label">{t('dino.fair.hash')}</span>
                            <div className="fairness-value">
                                <Text style={{ fontSize: 10, wordBreak: 'break-all', color: 'var(--primary)' }}>
                                    {revealedSeed.serverSeedHash?.slice(0, 20)}...
                                </Text>
                            </div>
                        </div>
                    </div>
                )}

                <Button
                    type="primary"
                    block
                    className="fairness-verify-btn"
                    icon={<SyncOutlined />}
                    onClick={handleRotateSeed}
                >
                    {t('dino.fair.rotate')}
                </Button>
                </>)}
            </Modal>
        </div>
    );
}

export default DinoGame;
