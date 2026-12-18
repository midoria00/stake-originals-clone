import { createHash } from 'node:crypto'

const prefix = '123bet-account-'
const accountId = /^123bet-account-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i

export const gamesCentralPlayerCode = (userId) => `${prefix}${userId}`

function identifier(value) {
    if (typeof value !== 'string' && !Number.isSafeInteger(value)) return null
    const text = String(value).trim()
    return text.length > 0 && text.length <= 120 && !/[\u0000-\u001f]/.test(text) ? text : null
}

function cents(value) {
    if (value === undefined) return 0
    if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+(?:\.\d+)?$/.test(value))) return null
    const amount = Number(value) * 100
    const rounded = Math.round(amount)
    return Number.isSafeInteger(rounded) && rounded >= 0 && rounded <= 1_000_000_000 && Math.abs(amount - rounded) < 0.000001 ? rounded : null
}

function eventOf(body) {
    const crash = Boolean(body.crash && !body.slot)
    const detail = crash ? body.crash : body.slot
    const provider = identifier(detail?.provider_code)?.toUpperCase()
    const game = identifier(detail?.game_code)
    if (!provider || !game) return null

    const round = identifier(detail.round_id)
    const betId = identifier(detail.bet_id)
    const transaction = identifier(detail.txn_id)
    const splitRound = crash && (game.toLowerCase() === 'aviator' || Boolean(betId))
    if (crash ? !round || (splitRound && !betId) : !transaction) return null

    let direction = 'round'
    if (splitRound) {
        if (detail.is_cancel === true) direction = 'cancel'
        else direction = detail.is_bet === true ? 'bet' : 'win'
    }
    const stake = cents(direction === 'win' || direction === 'cancel' ? undefined : detail.bet)
    const payout = cents(direction === 'bet' || direction === 'cancel' ? undefined : detail.win)
    if (stake === null || payout === null || (direction === 'bet' && !stake)) return null

    const key = createHash('sha256').update(JSON.stringify([crash ? 'crash' : 'slot', provider, game, crash ? [round, betId] : transaction])).digest('hex')
    return {
        p_event: `${key}:${direction}`,
        p_round: splitRound ? key : null,
        p_direction: direction,
        p_stake: stake,
        p_payout: payout,
        p_origin: provider === 'SPORTSBOOK' ? 'sports' : 'casino',
        p_metadata: { source: 'gamescentral', provider, game, round, transaction, betId, direction },
    }
}

export function createGamesCentralAccountWallet(sb) {
    return {
        async resolveBalance(userCode) {
            const userId = accountId.exec(userCode)?.[1]
            if (!userId) return null
            if (!sb) throw new Error('GamesCentral wallet unavailable')
            const balance = await sb.rpc('gamescentral_balance', { p_user: userId })
            return balance === null ? null : balance / 100
        },
        async applyEvent(userCode, body) {
            const userId = accountId.exec(userCode)?.[1]
            if (!userId) return { status: 0, msg: 'INVALID_USER', user_balance: 0 }
            const event = eventOf(body)
            if (!event) return { status: 0, msg: 'INVALID_ROUND' }
            if (!sb) throw new Error('GamesCentral wallet unavailable')
            return sb.rpc('gamescentral_apply_event', { p_user: userId, ...event })
        },
    }
}
