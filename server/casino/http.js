// Web-standard handler shared by the Vercel Functions in /api/casino and the Vite dev/preview server.
import { randomInt } from 'node:crypto'
import { DEMO_CATALOG_ITEMS, getDemo, playLocalDemoRound } from '../../src/games/demos.js'
import { createCasinoService } from './service.js'
import { handleApexBetWebhook } from './apexbet.js'
import { createGamesCentralClient, loadGamesCentral, readGamesCentralConfig } from './gamescentral.js'
import { gamesCentralPlayerCode } from './gamescentral-wallet.js'

let cachedGamesCentral
let cachedConfigKey
let cachedService
export async function defaultCasinoRuntime() {
    const env = {
        ...process.env,
        CASINO_GAMESCENTRAL_ENABLED: process.env.CASINO_GAMESCENTRAL_ENABLED ?? 'true',
    }
    const centralGames = await loadGamesCentral(env)
    const configKey = `${env.CASINO_GAMESCENTRAL_ENABLED}:${Boolean(env.CASINO_GAMESCENTRAL_AGENT_TOKEN && env.CASINO_GAMESCENTRAL_SECRET_KEY)}:${env.CASINO_GAMESCENTRAL_DEMO === 'true'}`
    const catalog = {
        generatedAt: new Date().toISOString(),
        imports: [],
        imageSources: [],
        games: centralGames,
        rejected: [],
        duplicates: [],
    }
    if (cachedService && centralGames === cachedGamesCentral && configKey === cachedConfigKey) {
        return { catalog, service: cachedService }
    }
    cachedGamesCentral = centralGames
    cachedConfigKey = configKey
    cachedService = createCasinoService({ env, catalog, gamesCentralOnly: true })
    return { catalog, service: cachedService }
}

const WINDOW_MS = 60_000
const MAX_PER_WINDOW = 120
const hits = new Map()

function rateLimited(request) {
    const ip = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
    const now = Date.now()
    const entry = hits.get(ip)
    if (!entry || now - entry.start >= WINDOW_MS) {
        hits.delete(ip)
        hits.set(ip, { start: now, count: 1 })
        if (hits.size > 5000) hits.delete(hits.keys().next().value)
        return false
    }
    entry.count += 1
    return entry.count > MAX_PER_WINDOW
}

const json = (body, status, headers = {}) => new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Robots-Tag': 'noindex', ...headers },
})

// Catalog data changes only with a deploy or an import, so the CDN can share it for minutes and
// the browser reuses a page for a minute (going back to a list or a game makes no request).
const CACHE = { providers: 300, games: 300, demos: 300 }
const BROWSER_MAX_AGE = 60

export async function handleAccountCasino(request, kind, account, service) {
    if (kind !== 'launch' && kind !== 'sportsbook') return handle(request, kind, service)

    const session = await account.handle(new Request(new URL('/api/app/me', request.url), { headers: request.headers }))
    const headers = { 'Cache-Control': 'no-store' }
    const me = session.ok ? await session.json() : null
    let response
    if (!me || me.accountsEnabled === false) {
        response = json({ available: false, reason: 'account_unavailable' }, 200, headers)
    } else if (!me.user) {
        response = json({ available: false, reason: 'sign_in_required' }, 200, headers)
    } else {
        const playerId = gamesCentralPlayerCode(me.user.id)
        try {
            const balance = await account.gamesCentralWallet.resolveBalance(playerId)
            if (!Number.isFinite(balance)) throw new Error('Wallet not found')
            response = await handle(request, kind, service, { playerId, balance, persistentWallet: true })
        } catch {
            response = json({ available: false, reason: 'account_unavailable' }, 200, headers)
        }
    }
    for (const cookie of session.headers.getSetCookie()) response.headers.append('Set-Cookie', cookie)
    return response
}

export async function handle(request, kind, service, options = {}) {
    if (kind === 'apexbet-webhook') return handleApexBetWebhook(request)
    if (rateLimited(request)) return json({ error: 'Muitas requisições. Aguarde um minuto.' }, 429, { 'Cache-Control': 'no-store', 'Retry-After': '60' })
    const params = new URL(request.url).searchParams
    const maxAge = CACHE[kind]
    const cache = { 'Cache-Control': maxAge ? `public, max-age=${BROWSER_MAX_AGE}, s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 2}` : 'no-store' }
    if (kind === 'demos') {
        if (request.method !== 'GET') return json({ error: 'Método não permitido.' }, 405, { 'Cache-Control': 'no-store', Allow: 'GET' })
        return json({ items: DEMO_CATALOG_ITEMS }, 200, cache)
    }
    if (kind === 'round') {
        const headers = { 'Cache-Control': 'no-store' }
        if (request.method !== 'POST') return json({ error: 'Método não permitido.' }, 405, { ...headers, Allow: 'POST' })
        if (params.size !== 1 || !params.has('game')) return json({ error: 'Informe o identificador da demonstração.' }, 400, headers)
        const game = getDemo(params.get('game'))
        if (!game) return json({ error: 'Demonstração não encontrada.' }, 404, headers)
        return json(playLocalDemoRound(game, randomInt), 200, headers)
    }
    if (kind === 'sportsbook') {
        const env = { ...process.env, CASINO_GAMESCENTRAL_ENABLED: process.env.CASINO_GAMESCENTRAL_ENABLED ?? 'true' }
        const config = readGamesCentralConfig(env)
        if (!config) return json({ available: false, reason: 'integration_not_configured' }, 200, { 'Cache-Control': 'no-store' })
        try {
            const client = createGamesCentralClient({ ...config, ...(options.persistentWallet && { walletStore: null }) })
            const url = await client.launchSportsbook({ userCode: options.playerId, userBalance: options.balance, ...(options.persistentWallet && { isInfluencer: false }) })
            return json({ available: true, kind: 'iframe', url }, 200, { 'Cache-Control': 'no-store' })
        } catch {
            return json({ available: false, reason: 'demo_not_authorized' }, 200, { 'Cache-Control': 'no-store' })
        }
    }
    try {
        service ??= (await defaultCasinoRuntime()).service
        const body = kind === 'providers'
            ? service.providers()
            : kind === 'games'
                ? service.games(params)
                : await (service.launchAsync ? service.launchAsync(params, options) : service.launch(params))
        return json(body, 200, cache)
    } catch (error) {
        const status = error.status ?? 500
        if (status >= 500) console.error('[casino]', error.message)
        return json({ error: error.expose ? error.message : 'Falha ao consultar o catálogo' }, status, { 'Cache-Control': 'no-store' })
    }
}
