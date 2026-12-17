import { memo } from '../sports/cache.js'
import { normalizeGame } from './catalog.js'

const URL_CATALOG = 'https://luelonplay.com/demo-api/v1/games?lang=en'

export function normalizeLuelonCatalog(body) {
    if (body?.mode !== 'demo' || body.realMoney !== false || !Array.isArray(body.games) || body.games.length > 5000) throw new Error('Catálogo Luelon inválido')
    const hosts = new Set(['luelonplay.com'])
    return body.games.flatMap((item) => {
        if (!/^[a-z0-9-]{1,80}$/.test(item?.id ?? '')) return []
        let url
        try { url = new URL(item.embedUrl) } catch { return [] }
        if (url.origin !== 'https://luelonplay.com' || url.username || url.password || url.pathname !== `/embed/${item.id}/` || url.searchParams.get('lang') !== 'en') return []
        const demoUrl = `https://luelonplay.com/embed/${item.id}/?lang=en`
        const { game } = normalizeGame({
            provider: 'luelon-play', externalId: item.id, name: item.name, category: item.category,
            image: item.artworkUrl, demoUrl, platforms: item.mobile ? ['desktop', 'mobile'] : ['desktop'],
            languages: ['en'], maxWin: item.maxWinMultiplier,
        }, 'luelon', undefined, { imageHosts: hosts })
        return game ? [game] : []
    })
}

export function loadLuelon(fetchImpl = fetch) {
    return memo('casino:luelon-catalog', 3600000, async () => {
        const response = await fetchImpl(URL_CATALOG, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(8000) })
        if (!response.ok) throw new Error('Luelon indisponível')
        return normalizeLuelonCatalog(await response.json())
    })
}
