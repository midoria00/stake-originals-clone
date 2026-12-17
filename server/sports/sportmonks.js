import { createHash } from 'node:crypto'
import { memo } from './cache.js'
import { describeStatus } from './status.js'

const BASE_URL = 'https://api.sportmonks.com/v3/football'
const INCLUDES = 'participants;scores;state;league.country'

const STATE = { 1: 'NS', 2: '1H', 3: 'HT', 4: 'BT', 5: 'FT', 6: 'ET', 7: 'AET', 8: 'PEN', 9: 'P', 10: 'PST', 11: 'SUSP', 12: 'CANC', 14: 'WO', 15: 'ABD', 17: 'AWD', 18: 'INT', 22: '2H', 23: 'ET' }

export function normalizeSportmonksFixture(item) {
    const home = item?.participants?.find((team) => team.meta?.location === 'home')
    const away = item?.participants?.find((team) => team.meta?.location === 'away')
    if (!home?.name || !away?.name || !Number.isSafeInteger(item.id) || item.id <= 0 || !Number.isSafeInteger(item.league_id) || !Number.isFinite(item.starting_at_timestamp) || !Number.isFinite(new Date(item.starting_at_timestamp * 1000).getTime())) return null
    const code = STATE[item.state_id] ?? 'TBD'
    const status = describeStatus(code)
    const score = (kind, side) => item.scores?.find((entry) => entry.description === kind && entry.score?.participant === side)?.score?.goals ?? null
    const pair = (kind) => {
        const homeScore = score(kind, 'home')
        const awayScore = score(kind, 'away')
        return Number.isInteger(homeScore) && Number.isInteger(awayScore) ? { home: homeScore, away: awayScore } : null
    }
    return {
        id: `sm-${item.id}`, simulated: false,
        league: { id: `sm-${item.league_id}`, name: item.league?.name ?? 'Campeonato', country: item.league?.country?.name ?? null, logo: item.league?.image_path ?? null, flag: null, round: null, featured: false, order: 1000 },
        kickoff: new Date(item.starting_at_timestamp * 1000).toISOString(), status,
        home: { id: String(home.id), name: home.name, logo: home.image_path ?? null },
        away: { id: String(away.id), name: away.name, logo: away.image_path ?? null },
        score: { home: score('CURRENT', 'home'), away: score('CURRENT', 'away'), ht: pair('1ST_HALF'), ft: status.phase === 'finished' ? pair('2ND_HALF') : null },
        totals: null, odds: { main: null, live: status.phase === 'live', source: null }, venue: null, referee: null,
    }
}

// Raw Sportmonks client; the UI adapter must be validated with the account's real responses.
export function createSportmonksClient({ token, fetchImpl = fetch }) {
    if (typeof token !== 'string' || !token.trim()) throw new Error('Sportmonks não configurado')
    const account = createHash('sha256').update(token).digest('hex')

    async function get(path, ttl, page = 1) {
        const url = new URL(`${BASE_URL}${path}`)
        url.searchParams.set('include', INCLUDES)
        url.searchParams.set('page', String(page))
        return memo(`sportmonks:${account}:${url.pathname}${url.search}`, ttl, async () => {
            let response
            try {
                response = await fetchImpl(url, { headers: { Authorization: token, accept: 'application/json' }, signal: AbortSignal.timeout(10000) })
            } catch {
                throw new Error('Sportmonks indisponível')
            }
            if (!response.ok) throw new Error(`Sportmonks indisponível (${response.status})`)
            const body = await response.json()
            if (!body || typeof body !== 'object' || !('data' in body)) throw new Error('Resposta Sportmonks inválida')
            return body
        }, { allowStale: false })
    }

    async function list(path, ttl) {
        const items = []
        for (let page = 1; page <= 10; page++) {
            const body = await get(path, ttl, page)
            if (!Array.isArray(body.data)) throw new Error('Resposta Sportmonks inválida')
            items.push(...body.data)
            if (!body.pagination?.has_more) return items
        }
        throw new Error('Limite de páginas Sportmonks atingido')
    }

    return {
        live: () => list('/livescores/inplay', 20000),
        byDate: (date) => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Data inválida')
            return list(`/fixtures/date/${date}`, 60000)
        },
        match: async (id) => {
            if (!/^\d{1,10}$/.test(String(id))) throw new Error('Id inválido')
            return (await get(`/fixtures/${id}`, 20000)).data
        },
        byIds: (ids) => {
            if (!Array.isArray(ids) || !ids.length || ids.length > 20 || !ids.every((id) => /^\d{1,10}$/.test(String(id)))) throw new Error('Ids inválidos')
            return list(`/fixtures/multi/${ids.join(',')}`, 30000)
        },
    }
}

export function createSportmonksProvider({ token, fetchImpl }) {
    const client = createSportmonksClient({ token, fetchImpl })
    const normalize = (items) => items.map(normalizeSportmonksFixture).filter(Boolean)
    return {
        mode: 'sportmonks', source: 'Sportmonks',
        live: async () => normalize(await client.live()),
        byDate: async (date) => normalize(await client.byDate(date)),
        byIds: async (ids) => normalize(await client.byIds(ids.map((id) => id.slice(3)))),
        match: async (id) => {
            const raw = await client.match(id.slice(3))
            const match = normalizeSportmonksFixture(raw)
            return match ? { ...match, markets: [], stats: [], events: [] } : null
        },
    }
}
