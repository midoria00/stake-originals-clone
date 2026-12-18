import { handleAccountCasino } from '../server/casino/http.js'
import { app } from '../server/account/runtime.js'

const GET_ROUTES = new Set(['providers', 'games', 'launch', 'sportsbook', 'demos'])
const POST_ROUTES = new Set(['round', 'apexbet-webhook'])

function parseRequest(request) {
    const url = new URL(request.url)
    const fromQuery = url.searchParams.get('route')
    const route = fromQuery
        ? fromQuery.replace(/^\/+|\/+$/g, '')
        : url.pathname.replace(/^\/api\/casino\//, '').replace(/\/+$/, '')
    if (!fromQuery) return { route, cleanRequest: request }
    url.searchParams.delete('route')
    url.pathname = `/api/casino/${route}`
    const cleanRequest = new Request(url, {
        method: request.method,
        headers: request.headers,
        body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
        ...(request.method === 'GET' || request.method === 'HEAD' ? {} : { duplex: 'half' }),
    })
    return { route, cleanRequest }
}

const notFound = () => Response.json(
    { error: 'Não encontrado.' },
    { status: 404, headers: { 'Cache-Control': 'no-store' } },
)

export function GET(request) {
    const { route, cleanRequest } = parseRequest(request)
    if (!GET_ROUTES.has(route)) return notFound()
    return handleAccountCasino(cleanRequest, route, app)
}

export function POST(request) {
    const { route, cleanRequest } = parseRequest(request)
    if (!POST_ROUTES.has(route)) return notFound()
    return handleAccountCasino(cleanRequest, route, app)
}
