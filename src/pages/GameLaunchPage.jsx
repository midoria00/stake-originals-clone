import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../account/AuthContext'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, Expand, Maximize, Minimize, RefreshCw, Shrink, Star, TriangleAlert } from 'lucide-react'
import { getProvider } from '../../server/casino/providers.js'
import { fetchGames, fetchLaunch } from '../casino/api'
import { favoriteId, GameArt } from '../casino/components'
import SiteFooter from '../components/SiteFooter'
import { t } from '../i18n'
import { formatDate, formatNumber } from '../i18n/format'
import { recordRecentGame, useFavoriteGames } from '../lib/storage'
import { useResponsibleGaming } from '../lib/responsibleGaming'
import { ResponsibleGamingIllustration } from '../illustrations/BrandIllustrations'

const percent = (value) => `${formatNumber(value, 2)}%`

// Spribe turbo games (Mines, Dice, Plinko, Goal, Hi-Lo, Keno, Hotline, Mini Roulette) render a
// fixed-size playfield centered in black bars when given a giant viewport. Rendering them at their
// native desktop playfield size and scaling smoothly to fit removes the black letterbox margins.
const SPRIBE_TURBO_VIEWPORT = { width: 960, height: 540 }
const isSpribeTurbo = (game) => game?.provider === 'spribe' && !String(game.externalId ?? '').toLowerCase().startsWith('aviator')

function rtpText(rtp) {
    if (!rtp) return t('casino.game.unknown')
    if (rtp.min === null) return `≤ ${percent(rtp.max)}`
    return rtp.min === rtp.max ? percent(rtp.min) : `${percent(rtp.min)} – ${percent(rtp.max)}`
}

function Details({ game }) {
    return (
        <dl className="game-details">
            <div><dt>{t('casino.category')}</dt><dd>{t(`casino.categories.${game.category}`)}</dd></div>
            <div><dt>{t('casino.game.rtp')}</dt><dd>{rtpText(game.rtp)}</dd></div>
            <div><dt>{t('casino.game.volatility')}</dt><dd>{game.volatility ? t(`casino.game.volatilities.${game.volatility}`) : t('casino.game.unknown')}</dd></div>
            <div><dt>{t('casino.game.platforms')}</dt><dd>{game.platforms.length ? game.platforms.map((p) => t(`casino.game.platformNames.${p}`)).join(', ') : t('casino.game.unknown')}</dd></div>
            <div><dt>{t('casino.game.languages')}</dt><dd>{game.languages.length ? game.languages.join(', ') : t('casino.game.unknown')}</dd></div>
            <div><dt>{t('casino.game.maxWin')}</dt><dd>{game.maxWin ? `${formatNumber(game.maxWin)}×` : t('casino.game.unknown')}</dd></div>
            <div><dt>{t('casino.game.releasedAt')}</dt><dd>{game.releasedAt ? formatDate(`${game.releasedAt}T12:00:00Z`) : t('casino.game.unknown')}</dd></div>
            <div><dt>{t('casino.game.features')}</dt><dd>{game.features?.length ? game.features.map((f) => f.replace(/-/g, ' ')).join(', ') : t('casino.game.unknown')}</dd></div>
        </dl>
    )
}

export default function GameLaunchPage() {
    const { id } = useParams()
    const [state, setState] = useState({ status: 'loading', game: null, launch: null })
    const [fullscreen, setFullscreen] = useState(false)
    const [theater, setTheater] = useState(false)
    const [reloadKey, setReloadKey] = useState(0)
    const [fitScale, setFitScale] = useState(null)
    const stageRef = useRef(null)
    const favorites = useFavoriteGames()
    const { paused: rgPaused, controls: rgControls } = useResponsibleGaming()
    const { status: authStatus, me, openAuth } = useAuth()
    const userId = me?.user?.id

    useEffect(() => {
        if (authStatus === 'loading') return
        const controller = new AbortController()
        setState({ status: 'loading', game: null, launch: null })
        ;(async () => {
            try {
                const { items } = await fetchGames({ ids: id }, controller.signal)
                const game = items[0]
                if (!game) return setState({ status: 'missing', game: null, launch: null })
                if (game.internalPath) return setState({ status: 'internal', game, launch: null })
                if (!userId) {
                    const reason = authStatus === 'disabled' ? 'account_unavailable' : 'sign_in_required'
                    return setState({ status: 'ready', game, launch: { available: false, reason } })
                }
                setState({ status: 'checking', game, launch: null })
                const launch = await fetchLaunch(game.id, controller.signal).catch((error) => (error.name === 'AbortError' ? null : { available: false, reason: 'error' }))
                if (launch) setState({ status: 'ready', game, launch })
            } catch (error) {
                if (error.name !== 'AbortError') setState({ status: 'error', game: null, launch: null })
            }
        })()
        return () => controller.abort()
    }, [id, reloadKey, authStatus, userId])

    useEffect(() => {
        const onChange = () => setFullscreen(document.fullscreenElement === stageRef.current)
        document.addEventListener('fullscreenchange', onChange)
        return () => document.removeEventListener('fullscreenchange', onChange)
    }, [])

    const { status, game, launch } = state
    const recordedId = game && !game.internalPath ? game.id : null
    useEffect(() => {
        if (recordedId) recordRecentGame(recordedId)
    }, [recordedId])

    const turboFit = Boolean(game && launch?.available && isSpribeTurbo(game))
    useEffect(() => {
        if (!turboFit || !stageRef.current || typeof ResizeObserver === 'undefined') {
            setFitScale(null)
            return undefined
        }
        const stage = stageRef.current
        const update = () => {
            const { width, height } = stage.getBoundingClientRect()
            // On compact phones let Spribe use its native mobile responsive layout instead of scaling.
            if (width < 720 || height < 360) {
                setFitScale(null)
                return
            }
            const scale = Math.min(width / SPRIBE_TURBO_VIEWPORT.width, height / SPRIBE_TURBO_VIEWPORT.height)
            setFitScale(Number(scale.toFixed(4)))
        }
        update()
        const observer = new ResizeObserver(update)
        observer.observe(stage)
        return () => observer.disconnect()
    }, [turboFit, theater, fullscreen])

    if (rgPaused) {
        return (
            <div className="state-panel" role="status">
                <ResponsibleGamingIllustration style={{ width: 132, height: 'auto' }} />
                <h1>{rgControls.selfExcluded ? 'Autoexclusão ativa' : 'Pausa de jogos ativa'}</h1>
                <p>Você ativou uma restrição de jogo responsável neste navegador. A abertura de jogos está suspensa.</p>
                <div className="state-panel__actions">
                    <Link className="button button--primary" to="/conta/jogo-responsavel">Gerenciar limites</Link>
                    <Link className="button button--ghost" to="/cassino">{t('casino.game.back')}</Link>
                </div>
            </div>
        )
    }
    if (status === 'internal') return <Navigate to={game.internalPath} replace />
    if (status === 'missing' || status === 'error') {
        return (
            <div className="state-panel state-panel--error" role="alert">
                <TriangleAlert size={28} aria-hidden="true" />
                <h1>{status === 'missing' ? t('casino.game.notFound') : t('casino.loadError')}</h1>
                <Link className="button button--primary" to="/cassino">{t('casino.game.back')}</Link>
            </div>
        )
    }
    if (!game) return <div className="page-skeleton" role="status" aria-label={t('casino.game.loading')}><span className="skeleton skeleton--hero" /></div>

    const provider = getProvider(game.provider)
    const isFavorite = favorites.has(favoriteId(game))
    const canPlay = userId && launch?.available && launch.kind === 'iframe'
    const toggleFullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : stageRef.current?.requestFullscreen?.())

    return (
        <div className={`page game-player-page${theater ? ' is-theater' : ''}`}>
            <div className="game-player__inner">
                <header className="game-player__bar">
                    <div className="game-player__left">
                        <Link className="button button--ghost button--small" to="/cassino" aria-label={t('casino.game.back')}>
                            <ArrowLeft size={15} aria-hidden="true" />
                            <span>{t('casino.game.back')}</span>
                        </Link>
                        <div className="game-player__title">
                            <h1>{game.name}</h1>
                            <Link className="game-player__provider" to={`/cassino/provedores/${game.provider}`}>
                                {provider?.name ?? game.provider}
                            </Link>
                            {canPlay && (
                                <span className="game-player__live">
                                    <span className="game-player__dot" aria-hidden="true" />
                                    {t('casino.game.liveBadge')}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="game-player__actions">
                        <button
                            type="button"
                            className={`icon-button${isFavorite ? ' is-on' : ''}`}
                            aria-pressed={isFavorite}
                            aria-label={`${isFavorite ? t('common.unfavorite') : t('common.favorite')}: ${game.name}`}
                            title={isFavorite ? t('common.unfavorite') : t('common.favorite')}
                            onClick={() => favorites.toggle(favoriteId(game))}
                        >
                            <Star size={17} aria-hidden="true" fill={isFavorite ? 'currentColor' : 'none'} />
                        </button>
                        {canPlay && (
                            <>
                                <button
                                    type="button"
                                    className="icon-button"
                                    aria-label={t('casino.game.reload')}
                                    title={t('casino.game.reload')}
                                    onClick={() => setReloadKey((k) => k + 1)}
                                >
                                    <RefreshCw size={16} aria-hidden="true" />
                                </button>
                                <button
                                    type="button"
                                    className="button button--ghost button--small game-player__theater-btn"
                                    aria-pressed={theater}
                                    onClick={() => setTheater((v) => !v)}
                                >
                                    {theater ? <Shrink size={15} aria-hidden="true" /> : <Expand size={15} aria-hidden="true" />}
                                    <span>{theater ? t('casino.game.exitTheater') : t('casino.game.theater')}</span>
                                </button>
                                <button type="button" className="button button--primary button--small" onClick={toggleFullscreen}
                                    aria-label={t(fullscreen ? 'casino.game.exitFullscreen' : 'casino.game.fullscreen')}>
                                    {fullscreen ? <Minimize size={15} aria-hidden="true" /> : <Maximize size={15} aria-hidden="true" />}
                                    <span>{fullscreen ? t('casino.game.exitFullscreen') : t('casino.game.fullscreen')}</span>
                                </button>
                            </>
                        )}
                    </div>
                </header>

                {canPlay ? (
                    <div
                        className={`game-stage${fitScale ? ' game-stage--scaled' : ''}${theater ? ' game-stage--theater' : ''}`}
                        ref={stageRef}
                    >
                        <iframe
                            key={reloadKey}
                            src={launch.url}
                            title={t('casino.game.frameTitle', { name: game.name, provider: provider?.name ?? game.provider })}
                            allow="fullscreen; autoplay"
                            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
                            referrerPolicy="no-referrer"
                            style={fitScale ? {
                                width: `${SPRIBE_TURBO_VIEWPORT.width}px`,
                                height: `${SPRIBE_TURBO_VIEWPORT.height}px`,
                                transform: `translate(-50%, -50%) scale(${fitScale})`,
                            } : undefined}
                        />
                    </div>
                ) : (
                    <div className="game-hero">
                        <span className="game-hero__art catalog-card__art"><GameArt game={game} eager /></span>
                        <div className="game-hero__info" role="status">
                            {status === 'checking' ? <p>{t('casino.game.loading')}</p> : (
                                <>
                                    <TriangleAlert size={28} aria-hidden="true" />
                                    <h2>{t('casino.game.unavailableTitle')}</h2>
                                    <p>{t(`casino.game.reasons.${launch?.reason ?? 'error'}`)}</p>
                                    {launch?.reason === 'sign_in_required' && (
                                        <button type="button" className="button button--primary" onClick={() => openAuth('login')}>{t('account.signIn')}</button>
                                    )}
                                    {!game.image?.src && <p className="muted">{t('casino.game.noCover')}</p>}
                                </>
                            )}
                        </div>
                    </div>
                )}

                <section className="page-section game-player__details" aria-labelledby="game-details">
                    <div className="page-section__head"><h2 id="game-details">{t('casino.game.details')}</h2></div>
                    {game.description && <p>{game.description}</p>}
                    <Details game={game} />
                </section>
            </div>
            <SiteFooter />
        </div>
    )
}
