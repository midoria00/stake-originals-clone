import assert from 'node:assert/strict'
import { generateKeyPairSync, verify } from 'node:crypto'
import test from 'node:test'
import { createHub88StagingClient } from './hub88.js'

test('Hub88 signs exact request bodies and launches demo currency only', async () => {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
    const calls = []
    const game = { game_code: 'demo', enabled: true, demo_game_support: true, blocked_countries: [], restricted_countries: [] }
    const client = createHub88StagingClient({ operatorId: 1, privateKey: privateKey.export({ format: 'pem', type: 'pkcs8' }), allowedDemoOrigins: ['https://launcher.hub88.io'], fetchImpl: async (url, init) => {
        calls.push({ url, body: JSON.parse(init.body) })
        assert.equal(verify('RSA-SHA256', Buffer.from(init.body), publicKey, Buffer.from(init.headers['X-Hub88-Signature'], 'base64')), true)
        return Response.json(url.endsWith('/list') ? [game] : { url: 'https://launcher.hub88.io/demo' })
    } })
    assert.deepEqual(await client.listGames(), [game])
    assert.equal(await client.demoUrl({ gameCode: 'demo', platform: 'GPL_DESKTOP', country: 'BR', lobbyUrl: 'https://example.com/' }), 'https://launcher.hub88.io/demo')
    assert.equal(calls[2].body.currency, 'XXX')
    assert.equal('user' in calls[2].body, false)
    await assert.rejects(client.demoUrl({ gameCode: '../bad', platform: 'GPL_DESKTOP', country: 'BR' }), /inválidos/)
    game.blocked_countries.push('BR')
    await assert.rejects(client.demoUrl({ gameCode: 'demo', platform: 'GPL_DESKTOP', country: 'BR', lobbyUrl: 'https://example.com/' }), /indisponível/)
})
