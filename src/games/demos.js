const definitions = [
    {
        id: 'orbita-de-cristal',
        navLabel: 'Órbita de Cristal',
        kind: 'symbols',
        category: 'slots',
        symbols: [
            { glyph: '◆', label: 'Cristal' },
            { glyph: '☾', label: 'Lua' },
            { glyph: '✷', label: 'Estrela' },
            { glyph: '◉', label: 'Planeta' },
        ],
    },
    {
        id: 'jardim-prisma',
        navLabel: 'Jardim Prisma',
        kind: 'symbols',
        category: 'slots',
        symbols: [
            { glyph: '✿', label: 'Flor' },
            { glyph: '❧', label: 'Folha' },
            { glyph: '●', label: 'Semente' },
            { glyph: '☀', label: 'Sol' },
        ],
    },
    {
        id: 'memoria-das-formas',
        navLabel: 'Memória das Formas',
        kind: 'memory',
        category: 'other',
        symbols: [
            { glyph: '●', label: 'Círculo' },
            { glyph: '▲', label: 'Triângulo' },
            { glyph: '■', label: 'Quadrado' },
            { glyph: '◆', label: 'Losango' },
            { glyph: '✚', label: 'Cruz' },
            { glyph: '★', label: 'Estrela' },
        ],
    },
]

export const DEMOS = definitions.map((game) => ({
    ...game,
    demoMode: 'free-play',
    path: `/cassino/demo/${game.id}`,
    addedAt: '2026-12-17',
}))

export const DEMO_CATALOG_ITEMS = DEMOS.map(({ id, navLabel, kind, path }) => ({
    id,
    name: navLabel,
    kind,
    path,
}))

export const getDemo = (id) => DEMOS.find((game) => game.id === id) ?? null

function browserRandomInt(max) {
    const cryptoApi = globalThis.crypto
    if (!cryptoApi?.getRandomValues) return Math.floor(Math.random() * max)
    const buffer = new Uint32Array(1)
    const limit = Math.floor(0x1_0000_0000 / max) * max
    let value
    do {
        cryptoApi.getRandomValues(buffer)
        value = buffer[0]
    } while (value >= limit)
    return value % max
}

export function playLocalDemoRound(game, nextInt = browserRandomInt) {
    if (game.kind === 'memory') {
        const tiles = [...game.symbols, ...game.symbols]
        for (let index = tiles.length - 1; index > 0; index -= 1) {
            const position = nextInt(index + 1)
            const tile = tiles[index]
            tiles[index] = tiles[position]
            tiles[position] = tile
        }
        return { game: game.id, tiles }
    }
    const symbols = Array.from({ length: 3 }, () => game.symbols[nextInt(game.symbols.length)])
    return { game: game.id, symbols }
}
