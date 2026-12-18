import assert from 'node:assert/strict'
import test from 'node:test'
import { generatePassword, passwordIssue } from './password.js'

test('registration feedback identifies the password rule that needs attention', () => {
    const identity = { username: 'conta_teste', email: 'pessoa@example.test' }
    assert.equal(passwordIssue('Curta1', identity), 'length')
    assert.equal(passwordIssue('UmaSenhaLonga', identity), 'lettersAndNumbers')
    assert.equal(passwordIssue('Liquida-CONTA_TESTE42', identity), 'username')
    assert.equal(passwordIssue('Letras-PESSOA-42', identity), 'email')
    assert.equal(passwordIssue(`B7${'🔒'.repeat(18)}`, identity), 'bytes')
    assert.equal(passwordIssue('Caderno-Verde-49', identity), null)
})

test('generated passwords satisfy the same rules used by the account server', () => {
    const identity = { username: 'conta_teste', email: 'a@example.test' }
    const samples = new Set(Array.from({ length: 25 }, () => generatePassword(identity)))
    assert.equal(samples.size, 25)
    for (const value of samples) {
        assert.equal(value.length, 24)
        assert.equal(passwordIssue(value, identity), null)
    }
})
