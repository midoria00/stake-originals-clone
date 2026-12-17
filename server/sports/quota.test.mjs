import test from 'node:test'
import assert from 'node:assert/strict'
import { createFootballQuota } from './quota.js'

test('quota is shared across instances and fails closed', async () => {
    const counts = new Map()
    const rpc = async (_, { p_key, p_limit }) => {
        const hits = (counts.get(p_key) ?? 0) + 1
        counts.set(p_key, hits)
        return { allowed: hits <= p_limit }
    }
    const first = createFootballQuota({ env: {}, rpc })
    const second = createFootballQuota({ env: {}, rpc })
    assert.deepEqual(await Promise.all([first(), second(), first(), second(), first()]), [true, true, true, true, false])
    assert.equal(await createFootballQuota({ env: {} })(), false)
    assert.equal(await createFootballQuota({ env: {}, rpc: async () => { throw new Error('offline') } })(), false)
})

test('daily exhaustion denies requests before the minute limiter', async () => {
    const calls = []
    const gate = createFootballQuota({ env: {}, rpc: async (_, params) => {
        calls.push(params)
        return { allowed: false }
    } })
    assert.equal(await gate(), false)
    assert.deepEqual(calls.map((call) => [call.p_limit, call.p_window_seconds]), [[80, 86400]])
})
