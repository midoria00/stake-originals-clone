import { sign } from 'node:crypto'

// The Hub88 staging endpoint requires onboarding and a registered operator public key.
const STAGING = 'https://api.server1.ih.testenv.io'

export function createHub88StagingClient({ operatorId, privateKey, allowedDemoOrigins = [], fetchImpl = fetch }) {
    if (!Number.isSafeInteger(operatorId) || operatorId <= 0 || typeof privateKey !== 'string' || !privateKey) {
        throw new Error('Hub88 staging não configurado')
    }

    async function post(path, fields) {
        const body = JSON.stringify({ operator_id: operatorId, ...fields })
        const signature = sign('RSA-SHA256', Buffer.from(body), privateKey).toString('base64')
        const response = await fetchImpl(`${STAGING}${path}`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'X-Hub88-Signature': signature },
            body,
            signal: AbortSignal.timeout(10000),
        })
        if (!response.ok) throw new Error(`Hub88 staging indisponível (${response.status})`)
        return response.json()
    }

    return {
        async listGames() {
            const games = await post('/operator/generic/v2/game/list', {})
            if (!Array.isArray(games)) throw new Error('Catálogo Hub88 inválido')
            return games
        },
        async demoUrl({ gameCode, platform, country, lobbyUrl }) {
            if (!/^[a-zA-Z0-9_-]{1,100}$/.test(gameCode ?? '') || !['GPL_DESKTOP', 'GPL_MOBILE'].includes(platform) || !/^[A-Z]{2}$/.test(country ?? '')) {
                throw new Error('Dados de demonstração inválidos')
            }
            let lobby
            try { lobby = new URL(lobbyUrl) } catch { throw new Error('URL do lobby inválida') }
            if (lobby.protocol !== 'https:' || lobby.href.length > 255) throw new Error('URL do lobby inválida')
            const games = await post('/operator/generic/v2/game/list', {})
            const game = Array.isArray(games) && games.find((entry) => entry.game_code === gameCode)
            if (!game || game.enabled !== true || game.demo_game_support !== true || !Array.isArray(game.blocked_countries) || !Array.isArray(game.restricted_countries) || game.blocked_countries.includes(country) || game.restricted_countries.includes(country)) {
                throw new Error('Demonstração indisponível')
            }
            const result = await post('/operator/generic/v2/game/url', {
                game_code: gameCode, platform, country, currency: 'XXX', game_currency: 'XXX', lang: 'pt-br', lobby_url: lobby.href,
            })
            let url
            try { url = new URL(result?.url) } catch { throw new Error('URL de demonstração inválida') }
            if (url.protocol !== 'https:' || !allowedDemoOrigins.includes(url.origin)) throw new Error('URL de demonstração inválida')
            return url.href
        },
    }
}
