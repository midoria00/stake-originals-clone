import { handle } from '../../server/casino/http.js'

const GET_ROUTES = new Set(['providers', 'games', 'launch', 'sportsbook', 'demos'])
const POST_ROUTES = new Set(['round', 'apexbet-webhook'])

function resolveRoute(request) {
    const url = new URL(request.url)
    const fromQuery = url.searchParams.get('route')
    if (fromQuery) return fromQuery.replace(/^\/+|\/+$/g, '')
    return url.pathname.replace(/^\/api\/casino\//, '').replace(/\/+$/, '')
}

const notFound = () => Response.json(
    { error: 'Não encontrado.' },
    { status: 404, headers: { 'Cache-Control': 'no-store' } },
)

export function GET(request) {
    const route = resolveRoute(request)
    if (!GET_ROUTES.has(route)) return notFound()
    return handle(request, route)
}

export function POST(request) {
    const route = resolveRoute(request)
    if (!POST_ROUTES.has(route)) return notFound()
    return handle(request, route)
}
