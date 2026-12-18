import { handleGamesCentralGameCallback, handleGamesCentralUserBalance } from '../server/casino/gamescentral.js'
import { app } from '../server/account/runtime.js'

const MAX_BODY_BYTES = 64 * 1024

function resolveRoute(request) {
    const url = new URL(request.url)
    const fromQuery = url.searchParams.get('route')
    if (fromQuery) return fromQuery.replace(/^\/+|\/+$/g, '')
    return url.pathname.replace(/^\/(?:api\/)?gold_api\//, '').replace(/\/+$/, '')
}

export async function POST(request) {
    const contentLength = Number(request.headers.get('content-length') || 0)
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
        return Response.json({ status: 0, msg: 'PAYLOAD_TOO_LARGE' }, { status: 413, headers: { 'Cache-Control': 'no-store' } })
    }
    const route = resolveRoute(request)
    if (route === 'game_callback') return handleGamesCentralGameCallback(request, app.gamesCentralWallet)
    if (route === 'user_balance') return handleGamesCentralUserBalance(request, app.gamesCentralWallet)
    return Response.json({ status: 0, msg: 'NOT_FOUND' }, { status: 404, headers: { 'Cache-Control': 'no-store' } })
}
