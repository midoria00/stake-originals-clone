import assert from 'node:assert/strict'
import test from 'node:test'
import { createApexBetClient, handleApexBetWebhook, normalizeApexBetGames, readApexBetConfig, signApexBetRequest, verifyApexBetWebhook } from './apexbet.js'

test('ApexBet config reads APEXBET_* and CASINO_SOURCE_APEXBET safely', () => {
    assert.equal(readApexBetConfig({}), null)
    assert.equal(readApexBetConfig({ APEXBET_API_KEY: 'key_1', APEXBET_BASE_URL: 'http://insecure.test' }), null)
    assert.deepEqual(readApexBetConfig({ APEXBET_API_KEY: 'key_1', APEXBET_API_SECRET: 'sec_1' }), {
        apiKey: 'key_1',
        apiSecret: 'sec_1',
        webhookSecret: '',
        baseUrl: 'https://api.apexbet.to/api/provider',
    })
    assert.deepEqual(readApexBetConfig({
        CASINO_SOURCE_APEXBET: JSON.stringify({ apiUrl: 'https://api.apexbet.to/api/provider/', apiKey: 'key_2', webhookSecret: 'wh_2' }),
    }), {
        apiKey: 'key_2',
        apiSecret: '',
        webhookSecret: 'wh_2',
        baseUrl: 'https://api.apexbet.to/api/provider',
    })
})

test('ApexBet normalizes studio codes and signs list/launch requests', async () => {
    const games = normalizeApexBetGames([
        { code: 'vs20olympgate', name_en: 'Gates of Olympus', studio: 'pp', category: 'slots', rtp: 96.5, volatility: 'high', demo: true, platforms: ['desktop', 'mobile'], supported_languages: ['en', 'pt'] },
        { code: 'unknown-game', name_en: 'Unknown Studio Game', studio: 'unknown-studio', demo: true },
    ])
    assert.equal(games.length, 1)
    assert.equal(games[0].id, 'pragmatic-play:vs20olympgate')
    assert.equal(games[0].source, 'apexbet')
    assert.equal(games[0].demo.available, true)

    const calls = []
    const client = createApexBetClient({
        apiKey: 'key_test',
        apiSecret: 'secret_test',
        allowedDemoOrigins: ['https://games.apexbet.to'],
        fetchImpl: async (url, init) => {
            calls.push({ url, init })
            if (url.endsWith('/gamelist/game/list')) {
                return Response.json({ status: 1, data: [{ code: 'vs20olympgate', name_en: 'Gates of Olympus', studio: 'pp', demo: true }] })
            }
            return Response.json({ status: 1, data: { url: 'https://games.apexbet.to/launch?session=tok1', session_token: 'tok1', mode: 'demo', currency: 'BRL' } })
        },
    })

    const listed = await client.listGames()
    assert.equal(listed.length, 1)
    const launch = await client.launchGame({ gameCode: 'vs20olympgate', playerId: 'demo-visitor', mode: 'demo' })
    assert.equal(launch.url, 'https://games.apexbet.to/launch?session=tok1')
    assert.equal(calls.length, 2)
    for (const call of calls) {
        assert.equal(call.init.headers['X-Api-Key'], 'key_test')
        assert.equal(
            call.init.headers['X-Signature'],
            signApexBetRequest('secret_test', call.init.headers['X-Timestamp'], call.init.body),
        )
    }

    await assert.rejects(
        () => createApexBetClient({
            apiKey: 'key_test',
            allowedDemoOrigins: ['https://games.apexbet.to'],
            fetchImpl: async () => Response.json({ status: 1, data: { url: 'https://evil.example/launch' } }),
        }).launchGame({ gameCode: 'vs20olympgate', playerId: 'p1' }),
        /não autorizada/,
    )
})

test('ApexBet webhook verifies X-Apexbet-Signature with timingSafeEqual', async () => {
    const secret = 'webhook_secret_32_chars_minimum_00'
    const payload = JSON.stringify({ type: 'bet', player_id: 'u1', amount: 100 })
    const signature = signApexBetRequest('', '', '') // unused check below
    void signature

    const validSig = (await import('node:crypto')).createHmac('sha256', secret).update(payload).digest('hex')
    assert.equal(verifyApexBetWebhook(payload, validSig, secret), true)
    assert.equal(verifyApexBetWebhook(payload, `sha256=${validSig}`, secret), true)
    assert.equal(verifyApexBetWebhook(payload, '0'.repeat(64), secret), false)

    const env = { APEXBET_API_KEY: 'key_1', APEXBET_WEBHOOK_SECRET: secret }
    const badRes = await handleApexBetWebhook(new Request('https://example.test/api/casino/apexbet-webhook', {
        method: 'POST',
        headers: { 'x-apexbet-signature': 'bad' },
        body: payload,
    }), { env, onEvent: async () => ({ balance: 900 }) })
    assert.equal(badRes.status, 401)

    const okRes = await handleApexBetWebhook(new Request('https://example.test/api/casino/apexbet-webhook', {
        method: 'POST',
        headers: { 'x-apexbet-signature': validSig, 'x-apexbet-attempt': '1' },
        body: payload,
    }), { env, onEvent: async (event, body, meta) => ({ event, player: body.player_id, attempt: meta.attempt, balance: 900 }) })
    assert.equal(okRes.status, 200)
    assert.deepEqual(await okRes.json(), { status: 1, event: 'bet', player: 'u1', attempt: '1', balance: 900 })
})
