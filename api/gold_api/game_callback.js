import { handleGamesCentralGameCallback } from '../../server/casino/gamescentral.js'

export function POST(request) {
    return handleGamesCentralGameCallback(request)
}
