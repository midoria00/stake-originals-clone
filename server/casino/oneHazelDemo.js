import { randomUUID } from 'node:crypto'
import { isCategory } from './categories.js'

function readOneHazelConfig(host, env = process.env) {
    const key = env.ONEHAZEL_DEMO_EMBED_KEY
    const origin = env.ONEHAZEL_DEMO_ORIGIN
    if (!/^ohpk_[A-Za-z0-9_-]+$/.test(key ?? '') || !/^http:\/\/localhost:\d{1,5}$/.test(origin ?? '') || origin !== `http://${host}`) {
        return null
    }
    return { key, origin }
}

function parseLaunchUrl(value) {
    try {
        const url = new URL(value)
        if (url.protocol !== 'https:' || url.username || url.password) return null
        return url.href
    } catch {
        return null
    }
}

export async function loadOneHazelDemoCatalog(host, { env = process.env, fetchImpl = fetch } = {}) {
    const config = readOneHazelConfig(host, env)
    if (!config) return undefined

    try {
        const response = await fetchImpl(`https://api.onehazel.com/onehazel-api/embed/v1/${config.key}/manifest`, {
            headers: { Accept: 'application/json', Origin: config.origin },
            redirect: 'error',
            signal: AbortSignal.timeout(4000),
        })
        if (!response.ok) return { unavailable: true }

        const manifest = await response.json()
        const providers = manifest?.surfaces?.lobby?.vendors
        if (!Array.isArray(providers)) return { unavailable: true }

        return {
            providers: providers
                .filter((provider) => provider?.mode === 'demo' && typeof provider.name === 'string' && Array.isArray(provider.games))
                .map(({ key, name, games }) => ({
                    ...(typeof key === 'string' && key ? { key } : {}),
                    name,
                    games: games
                        .filter((game) => typeof game?.code === 'string' && typeof game.name === 'string')
                        .map(({ code, name: title, category }) => ({
                            code,
                            title,
                            category: isCategory(category) ? category : 'other',
                        })),
                })),
        }
    } catch {
        return { unavailable: true }
    }
}

const sessionHeaders = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }

export async function handleOneHazelDemoSession(request, options = {}) {
    if (request.method !== 'POST') {
        return Response.json({ error: 'Método não permitido.' }, { status: 405, headers: { ...sessionHeaders, Allow: 'POST' } })
    }

    const host = request.headers.get('host')
    const origin = request.headers.get('origin')
    if (origin && origin !== `http://${host}`) {
        return Response.json({ error: 'Origem não autorizada.' }, { status: 403, headers: sessionHeaders })
    }

    const params = new URL(request.url).searchParams
    const provider = params.get('provider') ?? ''
    const code = params.get('game') ?? ''
    if (params.size !== 2 || !provider || provider.length > 120 || !code || code.length > 120) {
        return Response.json({ error: 'Identificação da demonstração inválida.' }, { status: 400, headers: sessionHeaders })
    }

    const { env = process.env, fetchImpl = fetch } = options
    const config = readOneHazelConfig(host, env)
    const catalog = config ? await loadOneHazelDemoCatalog(host, { env, fetchImpl }) : undefined
    if (!catalog) return Response.json({ error: 'Teste local indisponível.' }, { status: 404, headers: sessionHeaders })
    if (catalog.unavailable) {
        return Response.json({ error: 'Catálogo externo indisponível no momento.' }, { status: 503, headers: sessionHeaders })
    }

    const providerEntry = catalog.providers.find(({ name }) => name === provider)
    const game = providerEntry?.games.find((item) => item.code === code)
    if (!game) return Response.json({ error: 'Título demo não encontrado.' }, { status: 404, headers: sessionHeaders })

    if (!providerEntry.key) {
        return Response.json({ sessionId: randomUUID(), mode: 'simulation', provider, game }, { headers: sessionHeaders })
    }

    try {
        const launchResponse = await fetchImpl(`https://api.onehazel.com/onehazel-api/embed/v1/${config.key}/demo-launch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: config.origin },
            body: JSON.stringify({ key: providerEntry.key, game_code: code }),
            redirect: 'error',
            signal: AbortSignal.timeout(8000),
        })
        if (!launchResponse.ok) {
            return Response.json({ error: 'Não foi possível iniciar a demonstração externa.' }, { status: 502, headers: sessionHeaders })
        }
        const payload = await launchResponse.json().catch(() => null)
        const launchUrl = parseLaunchUrl(payload?.game_url)
        if (!launchUrl) {
            return Response.json({ error: 'URL de demonstração inválida.' }, { status: 502, headers: sessionHeaders })
        }
        return Response.json({ sessionId: randomUUID(), mode: 'demo-launch', launchUrl, provider, game }, { headers: sessionHeaders })
    } catch {
        return Response.json({ error: 'Não foi possível iniciar a demonstração externa.' }, { status: 502, headers: sessionHeaders })
    }
}
