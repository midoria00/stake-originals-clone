import assert from 'node:assert/strict'
import test from 'node:test'
import { DEMO_CATALOG_ITEMS, DEMOS, getDemo, playLocalDemoRound } from './demos.js'

test('local demo rounds produce valid symbols and shuffled memory pairs', () => {
    assert.equal(DEMO_CATALOG_ITEMS.length, DEMOS.length)

    const symbolsGame = getDemo('orbita-de-cristal')
    const symbolsRound = playLocalDemoRound(symbolsGame)
    assert.equal(symbolsRound.game, 'orbita-de-cristal')
    assert.equal(symbolsRound.symbols.length, 3)
    assert.ok(symbolsRound.symbols.every((item) => typeof item.glyph === 'string' && typeof item.label === 'string'))

    const memoryGame = getDemo('memoria-das-formas')
    const memoryRound = playLocalDemoRound(memoryGame)
    assert.equal(memoryRound.game, 'memoria-das-formas')
    assert.equal(memoryRound.tiles.length, memoryGame.symbols.length * 2)
    const counts = new Map()
    for (const tile of memoryRound.tiles) counts.set(tile.label, (counts.get(tile.label) ?? 0) + 1)
    assert.equal(counts.size, memoryGame.symbols.length)
    assert.ok([...counts.values()].every((count) => count === 2))
})
