import assert from 'node:assert/strict'
import test from 'node:test'
import {
    createGamesCentralClient,
    createGamesCentralWalletStore,
    handleGamesCentralGameCallback,
    handleGamesCentralUserBalance,
    normalizeGamesCentralCatalog,
} from './gamescentral.js'
import { handle } from './http.js'
import { createCasinoService } from './service.js'

const payload = { all: [
    { code: 'example', name: 'Fortune Tiger', provider: 'PGSOFT', banner: 'https://api.gamescentral.online/banner.webp' },
    { code: 'nurahrn-direct', name: 'Aviator', provider: 'SPRIBE', banner: 'https://api.nurahrn.com/uploads/games/SPB_aviator.webp' },
    { code: 'uploads-rewrite', name: 'Midas Fortune', provider: 'PGSOFT', banner: 'https://api.gamescentral.online/uploads/games/20260827_004405_975a6d8c52d2.png' },
    { code: 'untrusted', name: 'Untrusted Cover', provider: 'PGSOFT', banner: 'https://evil.example/banner.webp' },
    { code: 'sportsbook', name: 'Sportsbook', provider: 'SPORTSBOOK' },
    { code: 'other', name: 'Provedor desconhecido', provider: 'OTHER' },
    null,
] }
const env = { CASINO_GAMESCENTRAL_ENABLED: 'true' }
const auth = { ...env, CASINO_GAMESCENTRAL_AGENT_TOKEN: 'fixture-token', CASINO_GAMESCENTRAL_SECRET_KEY: 'fixture-secret' }
const catalog = { games: normalizeGamesCentralCatalog(payload), imports: [] }

test('Central iGaming: catalogue preserves trusted covers, rewrites /uploads/games/ to media CDN, drops untrusted covers and excludes unconfigured vendors', () => {
    assert.equal(catalog.games.length, 4)
    const [game, direct, rewritten, untrusted] = catalog.games
    assert.equal(game.id, 'pg-soft:gc:example')
    assert.equal(game.category, 'slots')
    assert.equal(game.image?.src, 'https://api.gamescentral.online/banner.webp')
    assert.equal(direct.image?.src, 'https://api.nurahrn.com/uploads/games/SPB_aviator.webp')
    assert.equal(rewritten.image?.src, 'https://api.nurahrn.com/uploads/games/20260827_004405_975a6d8c52d2.png')
    assert.equal(untrusted.image, null)
    const service = createCasinoService({ catalog, env })
    assert.equal(service.games(new URLSearchParams({ ids: game.id })).items[0].launchable, false)
    assert.deepEqual(service.launch(new URLSearchParams({ game: game.id })), {
        available: false,
        reason: 'integration_not_configured',
    })
})

test('Central iGaming: launch runs in production mode (is_influencer=false) by default and never leaks credentials', async () => {
    const calls = []
    const service = createCasinoService({
        catalog,
        env: auth,
        fetchImpl: async (url, options) => {
            assert.equal(url.href, 'https://api.gamescentral.online/api/launch')
            assert.equal(options.method, 'POST')
            assert.equal(options.redirect, 'error')
            calls.push(JSON.parse(options.body))
            return Response.json({ status: 1, launch_url: 'https://api.gamescentral.online/game?token=live' })
        },
    })
    const url = 'http://localhost/api/casino/launch?game=pg-soft%3Agc%3Aexample'
    for (let i = 0; i < 2; i++) {
        const response = await handle(new Request(url), 'launch', service)
        assert.equal(response.headers.get('Cache-Control'), 'no-store')
        assert.deepEqual(await response.json(), { available: true, kind: 'iframe', url: 'https://api.gamescentral.online/game?token=live' })
    }
    assert.equal(calls.length, 2)
    assert.notEqual(calls[0].user_code, calls[1].user_code)
    for (const call of calls) {
        assert.equal(call.is_influencer, false)
        assert.equal(call.user_balance, 0)
        assert.equal(call.game_code, 'example')
        assert.equal(call.provider, 'PGSOFT')
        assert.equal(call.agentToken, 'fixture-token')
        assert.equal(call.secretKey, 'fixture-secret')
    }
})

test('Central iGaming: signed-in wallet launch stays in production mode (is_influencer=false) even when demo env is set', async () => {
    const options = { persistentWallet: true, playerId: 'fixture-player', balance: 37.5 }
    const service = createCasinoService({
        catalog,
        env: { ...auth, CASINO_GAMESCENTRAL_DEMO: 'true' },
        fetchImpl: async (_url, request) => {
            const launch = JSON.parse(request.body)
            assert.equal(launch.user_code, options.playerId)
            assert.equal(launch.user_balance, options.balance)
            assert.equal(launch.is_influencer, false)
            return Response.json({ status: 1, user_code: options.playerId, launch_url: 'https://api.gamescentral.online/game?token=live' })
        },
    })
    const launch = await service.launchAsync(new URLSearchParams({ game: 'pg-soft:gc:example' }), options)
    assert.equal(launch.available, true)
})

test('Central iGaming: rejects launch URLs on another origin and credential-bearing URLs', async () => {
    for (const launch_url of ['https://wrong.example/play', 'https://user:pass@api.gamescentral.online/play']) {
        const client = createGamesCentralClient({
            agentToken: 'fixture-token',
            secretKey: 'fixture-secret',
            fetchImpl: async () => Response.json({ status: 1, launch_url }),
        })
        await assert.rejects(
            () => client.launch({ gameCode: 'example', vendorProvider: 'PGSOFT' }),
            /Origem do jogo/,
        )
    }
})

test('Central iGaming: gold_api/user_balance validates agent_secret and returns player status', async () => {
    const store = createGamesCentralWalletStore()
    store.registerPlayer('jogador_1', 250.5)
    store.registerPlayer('zerado', 0)
    const call = (body) => handleGamesCentralUserBalance(
        new Request('https://example.test/gold_api/user_balance', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        }),
        { env: auth, store },
    )

    assert.equal((await call({ agent_secret: 'wrong', user_code: 'jogador_1' })).status, 403)
    assert.deepEqual(await (await call({ agent_secret: 'fixture-secret', user_code: 'nao_existe' })).json(), { msg: 'INVALID_USER' })
    assert.deepEqual(await (await call({ agent_secret: 'fixture-secret', user_code: 'zerado' })).json(), { msg: 'INSUFFICIENT_USER_FUNDS', user_balance: 0 })
    assert.deepEqual(await (await call({ agent_secret: 'fixture-secret', user_code: 'jogador_1' })).json(), { msg: 'SUCCESS', user_balance: 250.5 })
})

test('Central iGaming: gold_api/game_callback handles slot dedupe, Aviator crash split/cancel, and synchronous Sportsbook', async () => {
    const store = createGamesCentralWalletStore()
    store.registerPlayer('jogador_1', 150)
    const events = []
    const post = (body) => handleGamesCentralGameCallback(
        new Request('https://example.test/gold_api/game_callback', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        }),
        { env: auth, store, onRound: (ev) => events.push(ev) },
    )

    // Invalid secret rejected
    assert.equal((await post({ agent_secret: 'bad', user_code: 'jogador_1', slot: { txn_id: 't0' } })).status, 403)

    // Slot round + duplicate retry (txn_id deduplicated)
    const slotBody = {
        agent_secret: 'fixture-secret',
        user_code: 'jogador_1',
        user_balance: 148.5,
        game_type: 'slot',
        slot: { provider_code: 'PGSOFT', game_code: 'fortune-tiger', round_id: 'r1', bet: 1.5, win: 0, txn_id: 'txn-1' },
    }
    assert.deepEqual(await (await post(slotBody)).json(), { status: 1, user_balance: 148.5 })
    assert.deepEqual(await (await post(slotBody)).json(), { status: 1, user_balance: 148.5 })
    assert.equal(events.length, 1)

    // Crash Aviator: separate bet, win and cancel on same round_id/bet_id must NOT collide
    const crashBet = {
        agent_secret: 'fixture-secret',
        user_code: 'jogador_1',
        user_balance: 138.5,
        game_type: 'crash',
        crash: { provider_code: 'spribe', game_code: 'aviator', round_id: '5501', bet_id: 99, bet: 10, win: 0, multiplier: 0, is_bet: true },
    }
    const crashWin = {
        agent_secret: 'fixture-secret',
        user_code: 'jogador_1',
        user_balance: 163.5,
        game_type: 'crash',
        crash: { provider_code: 'spribe', game_code: 'aviator', round_id: '5501', bet_id: 99, bet: 0, win: 25, multiplier: 2.5, is_bet: false },
    }
    const crashCancel = {
        agent_secret: 'fixture-secret',
        user_code: 'jogador_1',
        user_balance: 173.5,
        game_type: 'crash',
        crash: { provider_code: 'spribe', game_code: 'aviator', round_id: '5502', bet_id: 100, bet: 10, win: 10, multiplier: 0, is_bet: false, is_cancel: true },
    }
    assert.deepEqual(await (await post(crashBet)).json(), { status: 1, user_balance: 138.5 })
    assert.deepEqual(await (await post(crashWin)).json(), { status: 1, user_balance: 163.5 })
    assert.deepEqual(await (await post(crashWin)).json(), { status: 1, user_balance: 163.5 }) // retry deduped
    assert.deepEqual(await (await post(crashCancel)).json(), { status: 1, user_balance: 173.5 })
    assert.deepEqual(events.slice(1).map((e) => e.direction), ['bet', 'win', 'cancel'])

    // Synchronous Sportsbook: insufficient funds rejected (status 0), valid bet debited (status 1), win credited
    assert.deepEqual(await (await post({
        agent_secret: 'fixture-secret',
        user_code: 'jogador_1',
        slot: { provider_code: 'SPORTSBOOK', game_code: 'sportsbook', bet: 500, win: 0, txn_id: 'sb-too-big' },
    })).json(), { status: 0, msg: 'INSUFFICIENT_USER_FUNDS', user_balance: 173.5 })
    assert.deepEqual(await (await post({
        agent_secret: 'fixture-secret',
        user_code: 'jogador_1',
        slot: { provider_code: 'SPORTSBOOK', game_code: 'sportsbook', bet: 20, win: 0, txn_id: 'sb-bet-1' },
    })).json(), { status: 1, user_balance: 153.5 })
    assert.deepEqual(await (await post({
        agent_secret: 'fixture-secret',
        user_code: 'jogador_1',
        slot: { provider_code: 'SPORTSBOOK', game_code: 'sportsbook', bet: 0, win: 45, txn_id: 'sb-win-1' },
    })).json(), { status: 1, user_balance: 198.5 })
})

test('Central iGaming: updateAgent requires probganho and probbonus, and launchSportsbook targets SPORTSBOOK', async () => {
    const client = createGamesCentralClient({
        agentToken: 'fixture-token',
        secretKey: 'fixture-secret',
        fetchImpl: async (url, options) => {
            const payload = JSON.parse(options.body)
            assert.equal(url.href, 'https://api.gamescentral.online/api/launch')
            assert.equal(payload.provider, 'SPORTSBOOK')
            assert.equal(payload.game_code, 'sportsbook')
            return Response.json({ status: 1, launch_url: 'https://api.gamescentral.online/sportsbook?t=1' })
        },
    })
    assert.throws(() => client.updateAgent({ lva: 2 }), /probganho e probbonus/)
    assert.equal(await client.launchSportsbook({ userCode: 'u1', userBalance: 50 }), 'https://api.gamescentral.online/sportsbook?t=1')
})
