import assert from 'node:assert/strict'
import test from 'node:test'
import { createCasinoService } from './service.js'
import { normalizeLuelonCatalog } from './luelon.js'

test('Luelon catalog exposes only verified demo URLs and keeps games separate from wallet', () => {
    const entry = { id: 'example', name: 'Example', category: 'slot', artworkUrl: 'https://luelonplay.com/example.webp', embedUrl: 'https://luelonplay.com/embed/example/?lang=en', mobile: true }
    const games = normalizeLuelonCatalog({ mode: 'demo', realMoney: false, games: [entry, { ...entry, id: 'bad', embedUrl: 'https://other.example/embed/bad/?lang=en' }] })
    assert.equal(games.length, 1)
    const service = createCasinoService({ env: {}, catalog: { games, imports: [] } })
    const publicGame = service.games(new URLSearchParams('provider=luelon-play')).items[0]
    assert.equal(publicGame.launchable, true)
    assert.equal(publicGame.demo.url, undefined)
    assert.deepEqual(service.launch(new URLSearchParams({ game: publicGame.id })), { available: true, kind: 'iframe', url: 'https://luelonplay.com/embed/example/?lang=en' })
    assert.throws(() => normalizeLuelonCatalog({ mode: 'real', realMoney: true, games: [entry] }), /inválido/)
})
