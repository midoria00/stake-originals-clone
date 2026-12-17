import { handleGamesCentralUserBalance } from '../../server/casino/gamescentral.js'

export function POST(request) {
    return handleGamesCentralUserBalance(request)
}
