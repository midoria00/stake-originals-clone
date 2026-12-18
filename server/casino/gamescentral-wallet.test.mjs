import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createAccountApp } from '../account/app.js'
import { createEmulator } from '../account/testing/emulator.js'
import { asUser, createTestDatabase, fundTestWallet } from '../account/testing/pg.js'
import { handleGamesCentralGameCallback, handleGamesCentralUserBalance } from './gamescentral.js'
import { gamesCentralPlayerCode } from './gamescentral-wallet.js'
import { handleAccountCasino } from './http.js'

test('GamesCentral uses the signed-in wallet and posts each event once across instances', async (t) => {
    const db = await createTestDatabase()
    t.after(() => db.close())
    const serviceKey = 'sb_secret_fixture_0000000000000'
    const anonKey = 'sb_publishable_fixture_0000000'
    const emulator = createEmulator({ db, serviceKey, anonKey })
    const env = {
        SUPABASE_URL: 'https://emulator.supabase.local', SUPABASE_ANON_KEY: anonKey,
        SUPABASE_SERVICE_ROLE_KEY: serviceKey, ACCOUNT_HASH_SECRET: 'fixture-account-secret-0000000000000',
        CASINO_GAMESCENTRAL_SECRET_KEY: 'fixture-provider-secret',
    }
    const createApp = () => createAccountApp({ env, fetch: emulator.fetch })
    const app = createApp()
    const email = 'wallet-test@example.test'
    const password = 'Senha-teste-123456'
    await emulator.seedUser({ email, password, username: 'wallet_test' })
    const request = (path, init) => new Request(`https://example.test${path}`, init)
    const login = await app.handle(request('/api/app/auth/login', {
        method: 'POST', headers: { Origin: 'https://example.test', 'X-Requested-With': '123bet', 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    }))
    assert.equal(login.status, 200)
    const { user } = await login.json()
    const cookie = login.headers.getSetCookie().map((line) => line.split(';')[0]).join('; ')
    const userCode = gamesCentralPlayerCode(user.id)
    const launchRequest = (headers) => request('/api/casino/launch?game=pg-soft:gc:fortune-tiger', { headers })
    const service = { launchAsync: (params, options) => ({ game: params.get('game'), ...options }) }
    assert.equal((await (await handleAccountCasino(launchRequest(), 'launch', app, service)).json()).reason, 'sign_in_required')
    const launch = await handleAccountCasino(launchRequest({ cookie }), 'launch', app, service)
    assert.equal(launch.headers.get('cache-control'), 'no-store')
    assert.deepEqual(await launch.json(), {
        game: 'pg-soft:gc:fortune-tiger', playerId: userCode, balance: 0, persistentWallet: true,
    })
    await fundTestWallet(db, user.id)

    const callbackRequest = (path, body) => request(`/gold_api/${path}`, {
        method: 'POST', body: JSON.stringify({ agent_secret: env.CASINO_GAMESCENTRAL_SECRET_KEY, user_code: userCode, ...body }),
    })
    const call = (body, instance = app) => handleGamesCentralGameCallback(callbackRequest('game_callback', body), { env, ...instance.gamesCentralWallet })
    const round = (detail) => ({ user_balance: 500000, slot: { provider_code: 'PGSOFT', game_code: 'fortune-tiger', ...detail } })
    assert.equal((await call({ ...round({ txn_id: 'denied', bet: 5 }), agent_secret: 'bad-secret' })).status, 403)
    assert.deepEqual(await (await call(round({ txn_id: 't1', bet: 5, win: 8 }))).json(), { status: 1, user_balance: 1003 })
    assert.deepEqual(await (await call(round({ txn_id: 't1', bet: 5, win: 8 }), createApp())).json(), { status: 1, user_balance: 1003 })
    assert.equal((await (await call(round({ txn_id: 't2', bet: 1004, win: 2000 }))).json()).msg, 'INSUFFICIENT_USER_FUNDS')
    assert.equal((await (await call(round({ bet: 5 }))).json()).msg, 'INVALID_ROUND')

    const crash = (detail, betId = 'b1') => ({ crash: { provider_code: 'SPRIBE', game_code: 'aviator', round_id: 'r1', bet_id: betId, ...detail } })
    assert.equal((await (await call(crash({ is_bet: true, bet: 20 }))).json()).user_balance, 983)
    assert.equal((await (await call(crash({ is_cancel: true, win: 999 }))).json()).user_balance, 1003)
    assert.equal((await (await call(crash({ win: 50 }))).json()).msg, 'INVALID_ROUND')
    assert.equal((await (await call(crash({ is_bet: true, bet: 3 }, 'b2'))).json()).user_balance, 1000)
    assert.equal((await (await call(crash({ is_bet: false, bet: 3, win: 7 }, 'b2'))).json()).user_balance, 1007)
    const sportsbook = (detail) => ({ slot: { provider_code: 'SPORTSBOOK', game_code: 'sportsbook', ...detail } })
    assert.equal((await (await call(sportsbook({ txn_id: 't1', bet: 57 }))).json()).user_balance, 950)
    assert.equal((await (await call(sportsbook({ txn_id: 't2', win: 42 }))).json()).user_balance, 992)

    const mines = { game_type: 'crash', crash: { provider_code: 'spribe', game_code: 'mines', round_id: 'm1', bet: 12, win: 18 } }
    assert.deepEqual(await (await call(mines)).json(), { status: 1, user_balance: 998 })
    assert.deepEqual(await (await call(mines, createApp())).json(), { status: 1, user_balance: 998 })

    const balance = await handleGamesCentralUserBalance(callbackRequest('user_balance'), { env, ...createApp().gamesCentralWallet })
    assert.deepEqual(await balance.json(), { msg: 'SUCCESS', user_balance: 998 })
    const ledger = await db.query(`select type, amount::int, origin from public.wallet_transactions where user_id = $1 order by seq`, [user.id])
    assert.deepEqual(ledger.rows.slice(1).map(({ type, amount, origin }) => [type, amount, origin]), [
        ['bet', -500, 'casino'], ['win', 800, 'casino'], ['bet', -2000, 'casino'], ['refund', 2000, 'casino'],
        ['bet', -300, 'casino'], ['win', 700, 'casino'], ['bet', -5700, 'sports'], ['win', 4200, 'sports'],
        ['bet', -1200, 'casino'], ['win', 1800, 'casino'],
    ])
    await assert.rejects(asUser(db, user.id, 'select * from public.gamescentral_events'), /permission denied/)
})
