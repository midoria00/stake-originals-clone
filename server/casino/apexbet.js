// ApexBet Operator Integration API client and seamless-wallet webhook verifier
// (https://apexbet.to/operator/integration -> https://api.apexbet.to/api/provider).
import { createHmac, timingSafeEqual } from 'node:crypto'
import { memo } from '../sports/cache.js'
import { httpsUrl, normalizeGame, resolveProviderId } from './catalog.js'
import { mapCategory } from './categories.js'

const DEFAULT_BASE_URL = 'https://api.apexbet.to/api/provider'

const STUDIO_ALIASES = {
    pp: 'pragmatic-play',
    pragmatic: 'pragmatic-play',
    pg: 'pg-soft',
    pgsoft: 'pg-soft',
    hs: 'hacksaw-gaming',
    hacksaw: 'hacksaw-gaming',
    evo: 'evolution',
    bg: 'bgaming',
    booming: 'booming-games',
    caleta: 'caleta-gaming',
    mancala: 'mancala-gaming',
    smartsoft: 'smartsoft-gaming',
    tada: 'tada-gaming',
    luelon: 'luelon-play',
}

export function readApexBetConfig(env = process.env) {
    let sourceJson = null
    if (env?.CASINO_SOURCE_APEXBET) {
        try {
            const parsed = JSON.parse(env.CASINO_SOURCE_APEXBET)
            if (parsed && typeof parsed === 'object') sourceJson = parsed
        } catch {
            sourceJson = null
        }
    }
    const apiKey = String(env?.APEXBET_API_KEY ?? sourceJson?.apiKey ?? '').trim()
    const apiSecret = String(env?.APEXBET_API_SECRET ?? sourceJson?.apiSecret ?? '').trim()
    const webhookSecret = String(env?.APEXBET_WEBHOOK_SECRET ?? sourceJson?.webhookSecret ?? '').trim()
    const rawBase = String(env?.APEXBET_BASE_URL ?? sourceJson?.apiUrl ?? DEFAULT_BASE_URL).trim().replace(/\/+$/, '')
    const baseUrl = httpsUrl(rawBase)
    if (!apiKey || !baseUrl) return null
    return { apiKey, apiSecret, webhookSecret, baseUrl }
}

export function signApexBetRequest(apiSecret, timestamp, rawBody) {
    return createHmac('sha256', apiSecret).update(`${timestamp}.${rawBody}`).digest('hex')
}

export function verifyApexBetWebhook(rawBody, signatureHeader, webhookSecret) {
    if (!webhookSecret || typeof signatureHeader !== 'string' || !signatureHeader) return false
    const provided = signatureHeader.trim().replace(/^sha256=/i, '').toLowerCase()
    if (!/^[0-9a-f]{64}$/.test(provided)) return false
    const expected = createHmac('sha256', webhookSecret).update(rawBody).digest('hex')
    return timingSafeEqual(Buffer.from(provided, 'hex'), Buffer.from(expected, 'hex'))
}

function resolveStudio(studio) {
    const key = String(studio ?? '').trim().toLowerCase()
    return STUDIO_ALIASES[key] ?? resolveProviderId(studio)
}

export function normalizeApexBetGames(list, { imageHosts = null } = {}) {
    if (!Array.isArray(list)) throw new Error('Catálogo ApexBet inválido')
    return list.flatMap((item) => {
        const provider = resolveStudio(item?.studio)
        if (!provider || typeof item?.code !== 'string') return []
        const name = item.name_en ?? item.name ?? item.title
        if (typeof name !== 'string' || !name.trim()) return []
        const { game } = normalizeGame({
            provider,
            externalId: item.code,
            name,
            category: mapCategory(item.category),
            image: item.image_portrait_url ?? item.thumbnail_url ?? null,
            rtp: item.rtp,
            volatility: item.volatility,
            maxWin: item.max_win,
            platforms: item.platforms,
            languages: item.supported_languages,
            demo: item.demo === true,
            available: item.enabled !== false && item.available !== false,
        }, 'apexbet', undefined, { imageHosts })
        return game ? [game] : []
    })
}

export function createApexBetClient({ apiKey, apiSecret = '', baseUrl = DEFAULT_BASE_URL, allowedDemoOrigins = [], fetchImpl = fetch } = {}) {
    const validBase = httpsUrl(String(baseUrl).replace(/\/+$/, ''))
    if (!apiKey || typeof apiKey !== 'string' || !validBase) {
        throw new Error('ApexBet não configurado')
    }

    async function post(path, payload = {}) {
        const rawBody = JSON.stringify(payload)
        const headers = {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-Api-Key': apiKey,
        }
        if (apiSecret) {
            const timestamp = String(Math.floor(Date.now() / 1000))
            headers['X-Timestamp'] = timestamp
            headers['X-Signature'] = signApexBetRequest(apiSecret, timestamp, rawBody)
        }
        const response = await fetchImpl(`${validBase}${path}`, {
            method: 'POST',
            headers,
            body: rawBody,
            redirect: 'error',
            signal: AbortSignal.timeout(10_000),
        })
        const json = await response.json().catch(() => null)
        if (!response.ok || json?.status === 0) {
            throw new Error(json?.error ?? `ApexBet indisponível (${response.status})`)
        }
        return json
    }

    return {
        async listGames() {
            const result = await post('/gamelist/game/list', {})
            if (!Array.isArray(result?.data)) throw new Error('Catálogo ApexBet inválido')
            return result.data
        },
        async launchGame({ gameCode, playerId, mode = 'demo', balance, currency = 'BRL' }) {
            if (!/^[a-zA-Z0-9_:-]{1,100}$/.test(gameCode ?? '') || typeof playerId !== 'string' || !playerId.trim() || playerId.length > 100) {
                throw new Error('Dados de abertura ApexBet inválidos')
            }
            if (mode !== 'demo' && mode !== 'real') throw new Error('Modo ApexBet inválido')
            if (!/^[A-Z]{3}$/.test(currency ?? '')) throw new Error('Moeda ApexBet inválida')
            const body = { game_code: gameCode, player_id: playerId.trim(), mode, currency }
            if (mode === 'real') {
                if (!Number.isFinite(balance) || balance < 0) throw new Error('Saldo ApexBet inválido')
                body.balance = balance
            }
            const result = await post('/gamelist/get/game/url', body)
            const launchUrl = httpsUrl(result?.data?.url)
            if (!launchUrl) throw new Error('URL de jogo ApexBet inválida')
            const parsed = new URL(launchUrl)
            if (parsed.username || parsed.password) throw new Error('URL de jogo ApexBet inválida')
            if (allowedDemoOrigins.length > 0 && !allowedDemoOrigins.includes(parsed.origin)) {
                throw new Error('Origem de jogo ApexBet não autorizada')
            }
            return {
                url: launchUrl,
                sessionToken: result.data.session_token ?? null,
                mode: result.data.mode ?? mode,
                currency: result.data.currency ?? currency,
                language: result.data.language ?? null,
                platform: result.data.platform ?? null,
                expiresAt: result.data.expires_at ?? null,
            }
        },
        async getPlayerBalance({ playerId, gameCode }) {
            if (typeof playerId !== 'string' || !playerId.trim()) throw new Error('Jogador inválido')
            return post('/player/balance', { player_id: playerId.trim(), ...(gameCode ? { game_code: gameCode } : {}) })
        },
        async setBalance({ balance, sessionToken, playerId }) {
            if (!Number.isFinite(balance) || balance < 0 || (!sessionToken && !playerId)) {
                throw new Error('Dados de ajuste de saldo ApexBet inválidos')
            }
            return post('/set/balance', { balance, ...(sessionToken ? { session_token: sessionToken } : { player_id: playerId }) })
        },
    }
}

export function loadApexBet({ env = process.env, fetchImpl = fetch, imageHosts = null } = {}) {
    const config = readApexBetConfig(env)
    if (!config) return Promise.resolve([])
    const cacheKey = `casino:apexbet-catalog:${config.baseUrl}`
    return memo(cacheKey, 3_600_000, async () => {
        const client = createApexBetClient({ ...config, fetchImpl })
        return normalizeApexBetGames(await client.listGames(), { imageHosts })
    })
}

const VALID_EVENTS = new Set(['balance', 'bet', 'win', 'void'])

export async function handleApexBetWebhook(request, { env = process.env, onEvent } = {}) {
    const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
    if (request.method !== 'POST') {
        return Response.json({ status: 0, error: 'Método não permitido.' }, { status: 405, headers: { ...headers, Allow: 'POST' } })
    }
    const config = readApexBetConfig(env)
    if (!config?.webhookSecret) {
        return Response.json({ status: 0, error: 'Webhook ApexBet não configurado.' }, { status: 404, headers })
    }
    const rawBody = await request.text()
    const signature = request.headers.get('x-apexbet-signature')
    if (!verifyApexBetWebhook(rawBody, signature, config.webhookSecret)) {
        return Response.json({ status: 0, error: 'Assinatura inválida.' }, { status: 401, headers })
    }
    let payload
    try {
        payload = JSON.parse(rawBody)
    } catch {
        return Response.json({ status: 0, error: 'JSON inválido.' }, { status: 400, headers })
    }
    const event = String(payload?.type ?? payload?.event ?? '').toLowerCase()
    if (!VALID_EVENTS.has(event) || typeof payload?.player_id !== 'string' || !payload.player_id.trim()) {
        return Response.json({ status: 0, error: 'Evento inválido.' }, { status: 400, headers })
    }
    if (typeof onEvent !== 'function') {
        return Response.json({ status: 0, error: 'Carteira seamless indisponível.' }, { status: 501, headers })
    }
    const result = await onEvent(event, payload, { attempt: request.headers.get('x-apexbet-attempt') })
    return Response.json({ status: 1, ...result }, { status: 200, headers })
}
