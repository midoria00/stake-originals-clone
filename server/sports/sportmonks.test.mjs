import assert from 'node:assert/strict'
import test from 'node:test'
import { clearCache } from './cache.js'
import { createSportmonksClient, normalizeSportmonksFixture } from './sportmonks.js'

test('Sportmonks fixture keeps 90 minute results distinct from extra time', () => {
    const item = { id: 5, league_id: 501, starting_at_timestamp: 1700000000, state_id: 7,
        participants: [{ id: 1, name: 'A', meta: { location: 'home' } }, { id: 2, name: 'B', meta: { location: 'away' } }],
        scores: [{ description: 'CURRENT', score: { participant: 'home', goals: 2 } }, { description: 'CURRENT', score: { participant: 'away', goals: 1 } },
            { description: '2ND_HALF', score: { participant: 'home', goals: 1 } }, { description: '2ND_HALF', score: { participant: 'away', goals: 1 } }] }
    const match = normalizeSportmonksFixture(item)
    assert.equal(match.id, 'sm-5')
    assert.deepEqual(match.score.ft, { home: 1, away: 1 })
    assert.deepEqual([match.score.home, match.score.away], [2, 1])
    assert.equal(normalizeSportmonksFixture({}), null)
})

test('Sportmonks sends the token only in the header and follows pagination', async () => {
    clearCache()
    const calls = []
    const client = createSportmonksClient({ token: 'test-secret', fetchImpl: async (url, init) => {
        calls.push({ url: String(url), headers: init.headers })
        const page = Number(url.searchParams.get('page'))
        return Response.json({ data: [{ id: page }], pagination: { has_more: page === 1 } })
    } })
    assert.deepEqual(await client.live(), [{ id: 1 }, { id: 2 }])
    assert.equal(calls.length, 2)
    assert.ok(calls.every((call) => call.headers.Authorization === 'test-secret' && !call.url.includes('test-secret')))
    assert.throws(() => client.byDate('../invalid'), /inválida/)
    await assert.rejects(client.match('../invalid'), /inválido/)
})
