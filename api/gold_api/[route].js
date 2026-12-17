import { handleGamesCentralGameCallback, handleGamesCentralUserBalance } from '../../server/casino/gamescentral.js'

function resolveRoute(request) {
    const url = new URL(request.url)
    const fromQuery = url.searchParams.get('route')
    if (fromQuery) return fromQuery.replace(/^\/+|\/+$/g, '')
    return url.pathname.replace(/^\/(?:api\/)?gold_api\//, '').replace(/\/+$/, '')
}

export function POST(request) {
    const route = resolveRoute(request)
    if (route === 'game_callback') return handleGamesCentralGameCallback(request)
    if (route === 'user_balance') return handleGamesCentralUserBalance(request)
    return Response.json({ status: 0, msg: 'NOT_FOUND' }, { status: 404, headers: { 'Cache-Control': 'no-store' } })
}
