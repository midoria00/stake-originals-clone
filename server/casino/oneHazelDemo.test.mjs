import assert from 'node:assert/strict'
import test from 'node:test'
import { handleOneHazelDemoSession, loadOneHazelDemoCatalog } from './oneHazelDemo.js'

const env = { ONEHAZEL_DEMO_EMBED_KEY: 'ohpk_test_fixture', ONEHAZEL_DEMO_ORIGIN: 'http://localhost:4178' }

test('reads demo metadata only for the configured local origin', async () => {
    let calls = 0
    const fetchImpl = async (url, options) => {
        calls += 1
        assert.equal(new URL(url).hostname, 'api.onehazel.com')
        assert.deepEqual(options.headers, { Accept: 'application/json', Origin: 'http://localhost:4178' })
        assert.equal(options.redirect, 'error')
        return Response.json({ surfaces: { lobby: { vendors: [
            { name: 'Demo Studio', mode: 'demo', games: [{ code: 'g1', name: 'Demo game', category: 'slots', launch_url: 'https://example.test' }] },
            { name: 'Other Studio', mode: 'real', games: [{ code: 'g2', name: 'Other game' }] },
        ] } } })
    }
    assert.equal(await loadOneHazelDemoCatalog('127.0.0.1:4178', { env, fetchImpl }), undefined)
    assert.deepEqual(await loadOneHazelDemoCatalog('localhost:4178', { env, fetchImpl }), {
        providers: [{ name: 'Demo Studio', games: [{ code: 'g1', title: 'Demo game', category: 'slots' }] }],
    })
    assert.equal(calls, 1)
})

test('keeps a failed demo catalog separate from the local games', async () => {
    const unavailable = await loadOneHazelDemoCatalog('localhost:4178', { env, fetchImpl: async () => new Response(null, { status: 403 }) })
    assert.deepEqual(unavailable, { unavailable: true })
})

test('local demo session creates a simulated ID from authorized demo metadata only', async () => {
    let reads = 0
    const options = { env, fetchImpl: async (url, request) => {
        reads += 1
        assert.match(url, /\/manifest$/)
        assert.equal(request.method, undefined)
        return Response.json({ surfaces: { lobby: { vendors: [
            { name: 'Demo Studio', mode: 'demo', games: [{ code: 'g1', name: 'Demo game', category: 'slots', launch_url: 'https://example.test' }] },
            { name: 'Demo Studio', mode: 'real', games: [{ code: 'g2', name: 'Other game', category: 'slots' }] },
        ] } } })
    } }
    const url = 'http://localhost:4178/api/casino/demo-session?provider=Demo+Studio&game=g1'
    const headers = { host: 'localhost:4178', origin: 'http://localhost:4178' }
    const run = (address = url, settings = {}) => handleOneHazelDemoSession(new Request(address, { method: 'POST', headers, ...settings }), options)

    const reply = await run()
    assert.equal(reply.status, 200)
    assert.equal(reply.headers.get('Cache-Control'), 'no-store')
    const session = await reply.json()
    assert.match(session.sessionId, /^[0-9a-f-]{36}$/)
    assert.deepEqual(session, {
        sessionId: session.sessionId, mode: 'simulation', provider: 'Demo Studio',
        game: { code: 'g1', title: 'Demo game', category: 'slots' },
    })
    assert.equal((await run(url, { method: 'GET' })).status, 405)
    assert.equal((await run(url, { headers: { ...headers, origin: 'https://example.test' } })).status, 403)
    assert.equal((await run(url, { headers: { host: '127.0.0.1:4178' } })).status, 404)
    assert.equal((await run(url + '&amount=10')).status, 400)
    assert.equal(reads, 1)
    assert.equal((await run(url.replace('game=g1', 'game=g2'))).status, 404)
})

test('local demo session calls demo-launch when the manifest includes a vendor key', async () => {
    const requests = []
    const options = {
        env,
        fetchImpl: async (url, request) => {
            requests.push({ url, method: request.method ?? 'GET', body: request.body ?? null })
            if (url.endsWith('/manifest')) {
                return Response.json({ surfaces: { lobby: { vendors: [
                    { key: 'pateplay', name: 'PatePlay', mode: 'demo', games: [{ code: 'regal-spins-5', name: 'Regal Spins 5', category: 'slots' }] },
                ] } } })
            }
            if (url.endsWith('/demo-launch')) {
                return Response.json({ game_url: 'https://demo.example.test/play?game=regal-spins-5' })
            }
            return new Response(null, { status: 404 })
        },
    }
    const headers = { host: 'localhost:4178', origin: 'http://localhost:4178' }
    const reply = await handleOneHazelDemoSession(
        new Request('http://localhost:4178/api/casino/demo-session?provider=PatePlay&game=regal-spins-5', { method: 'POST', headers }),
        options,
    )
    assert.equal(reply.status, 200)
    const body = await reply.json()
    assert.equal(body.mode, 'demo-launch')
    assert.equal(body.launchUrl, 'https://demo.example.test/play?game=regal-spins-5')
    assert.equal(body.provider, 'PatePlay')
    assert.deepEqual(body.game, { code: 'regal-spins-5', title: 'Regal Spins 5', category: 'slots' })
    assert.equal(requests.length, 2)
    assert.equal(requests[1].method, 'POST')
    assert.deepEqual(JSON.parse(requests[1].body), { key: 'pateplay', game_code: 'regal-spins-5' })

    const invalidUrlReply = await handleOneHazelDemoSession(
        new Request('http://localhost:4178/api/casino/demo-session?provider=PatePlay&game=regal-spins-5', { method: 'POST', headers }),
        {
            env,
            fetchImpl: async (url) => (url.endsWith('/manifest')
                ? Response.json({ surfaces: { lobby: { vendors: [{ key: 'pateplay', name: 'PatePlay', mode: 'demo', games: [{ code: 'regal-spins-5', name: 'Regal Spins 5', category: 'slots' }] }] } } })
                : Response.json({ game_url: 'http://insecure.example.test/play' })),
        },
    )
    assert.equal(invalidUrlReply.status, 502)
})
