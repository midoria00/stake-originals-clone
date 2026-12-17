import { handle } from '../../server/casino/http.js'

export function POST(request) {
    return handle(request, 'apexbet-webhook')
}
