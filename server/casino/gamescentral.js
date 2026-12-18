import { randomUUID, timingSafeEqual } from 'node:crypto'
import { normalizeGame } from './catalog.js'

const API_ORIGIN = 'https://api.gamescentral.online'
const MEDIA_ORIGIN = 'https://api.nurahrn.com'
const IMAGE_HOSTS = new Set([new URL(API_ORIGIN).hostname, new URL(MEDIA_ORIGIN).hostname])

function resolveBannerUrl(banner) {
    if (typeof banner !== 'string' || !banner.trim()) return null
    try {
        const parsed = new URL(banner.trim())
        if (parsed.protocol !== 'https:') return null
        if (parsed.hostname === new URL(API_ORIGIN).hostname && parsed.pathname.startsWith('/uploads/games/')) {
            parsed.hostname = new URL(MEDIA_ORIGIN).hostname
        }
        return parsed.href
    } catch {
        return null
    }
}
const CATALOG_TTL_MS = 5 * 60_000
const MAX_DEDUPE_KEYS = 20_000
const EMPTY = Object.freeze([])
const PROVIDER_IDS = {
    '759': '759-gaming',
    AMBS: 'ambs',
    BGAMING: 'bgaming',
    CPGAMES: 'cp-games',
    EVOPLAY: 'evoplay',
    FACHAI: 'fachai',
    HACKSAW: 'hacksaw-gaming',
    HG: 'hg',
    INOUT: 'inout-games',
    JDB: 'jdb',
    KAGAMING: 'ka-gaming',
    PANDA: 'panda',
    PGSOFT: 'pg-soft',
    PIXMOVE: 'pixmove',
    POPOK: 'popok-gaming',
    PRAGMATIC: 'pragmatic-play',
    REDTIGER: 'red-tiger',
    SMARTSOFT: 'smartsoft-gaming',
    SPRIBE: 'spribe',
    WG: 'wg',
}
const CRASH_PROVIDERS = new Set(['SPRIBE', 'SMARTSOFT'])
const INSTANT_PROVIDERS = new Set(['INOUT'])
const validGameCode = (code) => typeof code === 'string' && /^[a-z0-9_-]{1,80}$/i.test(code)
const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100

function inferCategory(provider, name) {
    const title = String(name ?? '').toLowerCase()
    if (/\b(aviator|crash|jetx|spaceman|balloon|rocket|zeppelin)\b/.test(title)) return 'crash'
    if (/\bmines?\b/.test(title)) return 'mines'
    if (/\bplinko\b/.test(title)) return 'plinko'
    if (/\broulette|roleta\b/.test(title)) return 'roulette'
    if (/\bblackjack\b/.test(title)) return 'blackjack'
    if (/\bbaccarat|bacar[aá]\b/.test(title)) return 'baccarat'
    if (CRASH_PROVIDERS.has(provider)) return 'crash'
    if (INSTANT_PROVIDERS.has(provider)) return 'instant'
    return 'slots'
}

export function gamesCentralEnabled(env = process.env) {
    return env.CASINO_GAMESCENTRAL_ENABLED === 'true'
}

export function readGamesCentralConfig(env = process.env) {
    if (!gamesCentralEnabled(env)) return null
    const agentToken = env.CASINO_GAMESCENTRAL_AGENT_TOKEN?.trim()
    const secretKey = env.CASINO_GAMESCENTRAL_SECRET_KEY?.trim()
    const demo = env.CASINO_GAMESCENTRAL_DEMO === 'true'
    const currency = /^[A-Z]{3}$/.test(env.CASINO_CURRENCY ?? '') ? env.CASINO_CURRENCY : 'BRL'
    const parsedBalance = Number(env.CASINO_GAMESCENTRAL_DEFAULT_BALANCE)
    const defaultBalance = Number.isFinite(parsedBalance) && parsedBalance >= 0 ? parsedBalance : 1000
    return agentToken && secretKey ? { agentToken, secretKey, demo, currency, defaultBalance } : null
}

export function verifyGamesCentralSecret(provided, expected) {
    if (typeof provided !== 'string' || typeof expected !== 'string' || !provided || !expected) return false
    const left = Buffer.from(provided)
    const right = Buffer.from(expected)
    return left.length === right.length && timingSafeEqual(left, right)
}

export function createGamesCentralWalletStore() {
    const balances = new Map()
    const processed = new Map()

    function remember(key, result) {
        processed.set(key, result)
        if (processed.size > MAX_DEDUPE_KEYS) processed.delete(processed.keys().next().value)
        return result
    }

    return {
        registerPlayer(userCode, balance) {
            const safe = round2(Math.max(0, Number(balance) || 0))
            balances.set(userCode, safe)
            return safe
        },
        hasPlayer(userCode) {
            return balances.has(userCode)
        },
        getBalance(userCode) {
            return balances.has(userCode) ? balances.get(userCode) : null
        },
        setBalance(userCode, balance) {
            const safe = round2(Math.max(0, Number(balance) || 0))
            balances.set(userCode, safe)
            return safe
        },
        getProcessed(key) {
            return processed.get(key)
        },
        remember,
    }
}

export const defaultGamesCentralWalletStore = createGamesCentralWalletStore()

export function normalizeGamesCentralCatalog(payload, addedAt) {
    if (!Array.isArray(payload?.all)) throw new Error('Catálogo da Central iGaming inválido')
    return payload.all.flatMap(entry => {
        const { code, name, provider, banner } = entry ?? {}
        if (!validGameCode(code) || !Object.hasOwn(PROVIDER_IDS, provider)) return []
        const { game } = normalizeGame({
            provider: PROVIDER_IDS[provider],
            externalId: code,
            name,
            category: inferCategory(provider, name),
            image: resolveBannerUrl(banner),
            platforms: ['desktop', 'mobile'],
            demo: true,
        }, 'gamescentral', addedAt, { imageHosts: IMAGE_HOSTS })
        return game ? [{ ...game, id: game.provider + ':gc:' + code, vendorProvider: provider }] : []
    })
}

export function createGamesCentralClient({ fetchImpl = globalThis.fetch, agentToken, secretKey, demo = false, currency = 'BRL', defaultBalance = 1000, walletStore = defaultGamesCentralWalletStore } = {}) {
    async function request(path, body) {
        const response = await fetchImpl(new URL(path, API_ORIGIN), {
            method: body === undefined ? 'GET' : 'POST',
            headers: { Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }) },
            body: body === undefined ? undefined : JSON.stringify(body),
            redirect: 'error',
            signal: AbortSignal.timeout(8_000),
        })
        if (!response.ok) throw new Error('API da Central iGaming indisponível')
        return response.json()
    }

    function requireCredentials() {
        if (!agentToken || !secretKey) throw new Error('Central iGaming sem credenciais')
        return { agentToken, secretKey }
    }

    async function launch({ gameCode, vendorProvider, userCode, userBalance, isInfluencer = demo, freeRounds, freeRoundValue }) {
        const creds = requireCredentials()
        const isSportsbook = vendorProvider === 'SPORTSBOOK' && gameCode === 'sportsbook'
        if (!isSportsbook && (!validGameCode(gameCode) || !Object.hasOwn(PROVIDER_IDS, vendorProvider))) {
            throw new Error('Jogo da Central iGaming inválido')
        }
        const safeUserCode = typeof userCode === 'string' && userCode.trim()
            ? userCode.trim().slice(0, 80)
            : `123bet-${isInfluencer ? 'demo' : 'player'}-${randomUUID()}`
        const balance = Number.isFinite(userBalance) && userBalance >= 0 ? round2(userBalance) : defaultBalance
        const payload = {
            ...creds,
            user_code: safeUserCode,
            user_balance: balance,
            game_code: gameCode,
            provider: vendorProvider,
            currency,
            is_influencer: Boolean(isInfluencer),
            ...(Number.isInteger(freeRounds) && freeRounds > 0 ? { free_rounds: freeRounds } : {}),
            ...(Number.isFinite(freeRoundValue) && freeRoundValue > 0 ? { free_round_value: freeRoundValue } : {}),
        }
        const result = await request('/api/launch', payload)
        if (result?.status !== 1 || typeof result.launch_url !== 'string') {
            throw new Error(result?.message ?? 'A Central iGaming recusou a abertura do jogo')
        }
        const url = new URL(result.launch_url)
        if (url.origin !== API_ORIGIN || url.username || url.password) {
            throw new Error('Origem do jogo da Central iGaming não autorizada')
        }
        if (!walletStore && result.user_code != null && result.user_code !== safeUserCode) {
            throw new Error('Jogador da Central iGaming não corresponde à sessão')
        }
        walletStore?.registerPlayer(result.user_code ?? safeUserCode, result.user_balance ?? balance)
        return url.href
    }

    return {
        async listGames() {
            return normalizeGamesCentralCatalog(await request('/api/gamelist'), new Date())
        },
        launch,
        launchDemo: (params) => launch({ ...params, isInfluencer: demo }),
        launchSportsbook: ({ userCode, userBalance, isInfluencer = demo } = {}) => launch({
            gameCode: 'sportsbook',
            vendorProvider: 'SPORTSBOOK',
            userCode,
            userBalance,
            isInfluencer,
        }),
        getAgent: () => request('/api/getagent', requireCredentials()),
        updateAgent: ({ probganho, probbonus, limitadorganho, limitadorbonus, crash_delta, lva, callbackurl } = {}) => {
            if (probganho === undefined || probbonus === undefined) {
                throw new Error('Envie sempre probganho e probbonus para não zerar o RTP.')
            }
            return request('/api/attagent', {
                ...requireCredentials(),
                probganho: String(probganho),
                probbonus: String(probbonus),
                ...(limitadorganho !== undefined ? { limitadorganho } : {}),
                ...(limitadorbonus !== undefined ? { limitadorbonus } : {}),
                ...(crash_delta !== undefined ? { crash_delta } : {}),
                ...(lva !== undefined ? { lva } : {}),
                ...(callbackurl !== undefined ? { callbackurl } : {}),
            })
        },
        getJackpot: (limit = 50) => request('/api/jackpot/get', { ...requireCredentials(), limit }),
        setJackpot: (params = {}) => request('/api/jackpot/set', { ...requireCredentials(), ...params }),
        grantFreeRounds: ({ userCode, gameCode, freeRounds, freeRoundValue, expiresDays } = {}) => request('/api/free-rounds/grant', {
            ...requireCredentials(),
            user_code: userCode,
            game_code: gameCode,
            free_rounds: freeRounds,
            ...(freeRoundValue !== undefined ? { free_round_value: freeRoundValue } : {}),
            ...(expiresDays !== undefined ? { expires_days: expiresDays } : {}),
        }),
        getFreeRoundsStatus: (userCode) => request('/api/free-rounds/status', {
            ...requireCredentials(),
            user_code: userCode,
        }),
    }
}

const callbackHeaders = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }

export async function handleGamesCentralUserBalance(request, { env = process.env, store = defaultGamesCentralWalletStore, resolveBalance } = {}) {
    if (request.method !== 'POST') {
        return Response.json({ msg: 'METHOD_NOT_ALLOWED' }, { status: 405, headers: { ...callbackHeaders, Allow: 'POST' } })
    }
    const secretKey = env.CASINO_GAMESCENTRAL_SECRET_KEY?.trim() ?? ''
    if (!secretKey) {
        return Response.json({ msg: 'NOT_CONFIGURED' }, { status: 503, headers: callbackHeaders })
    }
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
        return Response.json({ msg: 'INVALID_REQUEST' }, { status: 400, headers: callbackHeaders })
    }
    if (!verifyGamesCentralSecret(body.agent_secret, secretKey)) {
        return Response.json({ msg: 'FORBIDDEN' }, { status: 403, headers: callbackHeaders })
    }
    const userCode = typeof body.user_code === 'string' ? body.user_code.trim() : ''
    if (!userCode) {
        return Response.json({ msg: 'INVALID_USER' }, { status: 200, headers: callbackHeaders })
    }
    let balance
    try {
        balance = resolveBalance ? await resolveBalance(userCode) : store.getBalance(userCode)
    } catch {
        return Response.json({ msg: 'WALLET_UNAVAILABLE' }, { status: 503, headers: callbackHeaders })
    }
    if (balance === null || balance === undefined || !Number.isFinite(Number(balance))) {
        return Response.json({ msg: 'INVALID_USER' }, { status: 200, headers: callbackHeaders })
    }
    const current = round2(Number(balance))
    if (current <= 0) {
        return Response.json({ msg: 'INSUFFICIENT_USER_FUNDS', user_balance: 0 }, { status: 200, headers: callbackHeaders })
    }
    return Response.json({ msg: 'SUCCESS', user_balance: current }, { status: 200, headers: callbackHeaders })
}

export async function handleGamesCentralGameCallback(request, { env = process.env, store = defaultGamesCentralWalletStore, onRound, applyEvent } = {}) {
    if (request.method !== 'POST') {
        return Response.json({ status: 0, msg: 'METHOD_NOT_ALLOWED' }, { status: 405, headers: { ...callbackHeaders, Allow: 'POST' } })
    }
    const secretKey = env.CASINO_GAMESCENTRAL_SECRET_KEY?.trim() ?? ''
    if (!secretKey) {
        return Response.json({ status: 0, msg: 'NOT_CONFIGURED' }, { status: 503, headers: callbackHeaders })
    }
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
        return Response.json({ status: 0, msg: 'INVALID_REQUEST' }, { status: 400, headers: callbackHeaders })
    }
    if (!verifyGamesCentralSecret(body.agent_secret, secretKey)) {
        return Response.json({ status: 0, msg: 'FORBIDDEN' }, { status: 403, headers: callbackHeaders })
    }
    const userCode = typeof body.user_code === 'string' ? body.user_code.trim() : ''
    if (!userCode) {
        return Response.json({ status: 0, msg: 'INVALID_USER' }, { status: 400, headers: callbackHeaders })
    }
    if (applyEvent) {
        try {
            return Response.json(await applyEvent(userCode, body), { status: 200, headers: callbackHeaders })
        } catch {
            return Response.json({ status: 0, msg: 'WALLET_UNAVAILABLE' }, { status: 503, headers: callbackHeaders })
        }
    }

    // 1. Sportsbook synchronous callback (provider_code === 'SPORTSBOOK' inside slot, flat envelope).
    if (body.slot?.provider_code === 'SPORTSBOOK') {
        const detail = body.slot
        const txnKey = detail.txn_id ? `sb:${detail.txn_id}` : null
        if (txnKey) {
            const cached = store.getProcessed(txnKey)
            if (cached) return Response.json(cached, { status: 200, headers: callbackHeaders })
        }
        const current = store.getBalance(userCode)
        if (current === null) {
            return Response.json({ status: 0, msg: 'INVALID_USER', user_balance: 0 }, { status: 200, headers: callbackHeaders })
        }
        const bet = Number(detail.bet) || 0
        const win = Number(detail.win) || 0
        if (bet > 0 && win === 0) {
            if (bet > current) {
                return Response.json({ status: 0, msg: 'INSUFFICIENT_USER_FUNDS', user_balance: current }, { status: 200, headers: callbackHeaders })
            }
            const next = store.setBalance(userCode, current - bet)
            await onRound?.({ kind: 'sportsbook', direction: 'bet', userCode, bet, win: 0, balance: next, detail })
            const reply = { status: 1, user_balance: next }
            if (txnKey) store.remember(txnKey, reply)
            return Response.json(reply, { status: 200, headers: callbackHeaders })
        }
        const next = store.setBalance(userCode, current - bet + win)
        await onRound?.({ kind: 'sportsbook', direction: 'win', userCode, bet, win, balance: next, detail })
        const reply = { status: 1, user_balance: next }
        if (txnKey) store.remember(txnKey, reply)
        return Response.json(reply, { status: 200, headers: callbackHeaders })
    }

    // 2. Crash (Spribe / Aviator): route by presence of crash object or game_type === 'crash'.
    const isCrash = body.game_type === 'crash' || Boolean(body.crash && !body.slot)
    const detail = isCrash ? body.crash : body.slot
    if (!detail || typeof detail !== 'object') {
        return Response.json({ status: 0, msg: 'INVALID_ROUND' }, { status: 400, headers: callbackHeaders })
    }

    let dedupeKey = null
    let direction = 'round'
    if (isCrash) {
        direction = detail.is_bet === true ? 'bet' : detail.is_cancel === true ? 'cancel' : 'win'
        const roundPart = detail.round_id ?? ''
        const betPart = detail.bet_id ?? ''
        if (roundPart !== '') dedupeKey = `crash:${roundPart}:${betPart}:${direction}`
    } else if (detail.txn_id) {
        dedupeKey = `slot:${detail.txn_id}`
    }

    if (dedupeKey) {
        const cached = store.getProcessed(dedupeKey)
        if (cached) return Response.json(cached, { status: 200, headers: callbackHeaders })
    }

    const incomingBalance = Number(body.user_balance)
    const nextBalance = Number.isFinite(incomingBalance)
        ? store.setBalance(userCode, incomingBalance)
        : (store.getBalance(userCode) ?? 0)

    await onRound?.({
        kind: isCrash ? 'crash' : (body.game_type ?? 'slot'),
        direction,
        userCode,
        bet: Number(detail.bet) || 0,
        win: Number(detail.win) || 0,
        balance: nextBalance,
        detail,
    })

    const reply = { status: 1, user_balance: nextBalance }
    if (dedupeKey) store.remember(dedupeKey, reply)
    return Response.json(reply, { status: 200, headers: callbackHeaders })
}

let catalog = EMPTY
let refreshAt = 0
let pending

export function loadGamesCentral(env = process.env) {
    if (!gamesCentralEnabled(env)) return EMPTY
    if (Date.now() < refreshAt) return catalog
    pending ??= createGamesCentralClient().listGames()
        .then(games => {
            catalog = games
            refreshAt = Date.now() + CATALOG_TTL_MS
            return catalog
        })
        .catch(() => {
            refreshAt = Date.now() + 30_000
            return catalog
        })
        .finally(() => { pending = undefined })
    return pending
}
