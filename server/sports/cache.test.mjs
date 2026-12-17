import test from 'node:test'
import assert from 'node:assert/strict'
import { clearCache, memo } from './cache.js'

test('expired odds are not returned when refresh fails', async () => {
    clearCache()
    await memo('odds-test', -1, async () => ({ odd: 2 }), { allowStale: false })
    await assert.rejects(memo('odds-test', 1000, async () => { throw new Error('unavailable') }, { allowStale: false }), /unavailable/)
})
