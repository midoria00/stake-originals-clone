import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Search } from 'lucide-react'
import { CATEGORIES } from '../../server/casino/categories.js'
import { CENTRAL_PROVIDERS, PROVIDERS } from '../../server/casino/providers.js'
import { useGameList, useProviderStatuses } from '../casino/api'
import { CatalogGrid, ProviderGrid } from '../casino/components'
import CasinoBannerArt from '../casino/CasinoBannerArt'
import Page from '../components/Page'
import { t } from '../i18n'
import { formatNumber } from '../i18n/format'

const SORTS = ['featured', 'az', 'recent']
const LEGACY_CATEGORIES = ['slots', 'crash']
const PROVIDER_IDS = new Set([...PROVIDERS, ...CENTRAL_PROVIDERS].map((provider) => provider.id))

export default function CasinoPage() {
    const [params, setParams] = useSearchParams()
    const filter = params.get('filtro')
    const categoryParam = params.get('categoria') ?? (LEGACY_CATEGORIES.includes(filter) ? filter : '')
    const category = CATEGORIES.includes(categoryParam) ? categoryParam : ''
    const provider = PROVIDER_IDS.has(params.get('provedor')) ? params.get('provedor') : ''
    const sort = SORTS.includes(params.get('ordem')) ? params.get('ordem') : ''
    const playable = params.get('jogaveis') === '1' ? '1' : ''
    const q = (params.get('q') ?? '').slice(0, 60)
    const [text, setText] = useState(q)
    const gamesList = useGameList({ q, provider, category, sort, playable })

    const update = useCallback((changes) => setParams((current) => {
        const next = new URLSearchParams(current)
        const oldCategory = next.get('filtro')
        if (LEGACY_CATEGORIES.includes(oldCategory)) {
            if (!next.has('categoria')) next.set('categoria', oldCategory)
            next.delete('filtro')
        }
        for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value)
            else next.delete(key)
        }
        return next
    }, { replace: true }), [setParams])

    // The header search can navigate to a new query while the catalog is already open.
    useEffect(() => {
        setText((current) => (current.trim() === q ? current : q))
    }, [q])

    useEffect(() => {
        if (text.trim() === q) return undefined
        const timer = setTimeout(() => update({ q: text.trim() }), 300)
        return () => clearTimeout(timer)
    }, [text, q, update])

    const statuses = useProviderStatuses()
    const allProviders = statuses.data?.providers ?? []
    const rows = statuses.data ? new Map(statuses.data.providers.map((row) => [row.id, row])) : null
    const topProviders = [...allProviders]
        .sort((a, b) => Number(b.status.executable) - Number(a.status.executable) || (a.order ?? 999) - (b.order ?? 999))
        .slice(0, 6)
    const totalGames = statuses.data?.totals?.executableGames ?? 0
    const activeStudios = statuses.data?.totals?.executable ?? 0

    const focusSearch = () => {
        const field = document.getElementById('buscar-jogo')
        if (!field) return
        field.focus({ preventScroll: true })
        field.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' })
    }

    return (
        <Page title={t('pages.casino.title')}>
            <section className="section-banner" aria-label={t('casino.lobbyBannerTag')}>
                <div className="section-banner__content">
                    <div className="section-banner__eyebrow">
                        <span className="section-banner__eyebrow-dot" aria-hidden="true" />
                        <span>{t('casino.lobbyBannerTag')}</span>
                        {activeStudios > 0 && (
                            <>
                                <span className="section-banner__eyebrow-sep" aria-hidden="true">·</span>
                                <span className="section-banner__eyebrow-meta">{t('casino.lobbyBannerStudios', { count: activeStudios, total: formatNumber(activeStudios) })}</span>
                            </>
                        )}
                    </div>
                    <h2>{totalGames > 0 ? t('casino.lobbyBannerTitleCount', { count: totalGames, total: formatNumber(totalGames) }) : t('casino.lobbyBannerTitle')}</h2>
                    <p>{t('casino.lobbyBannerBody')}</p>
                    <div className="section-banner__actions">
                        <button type="button" className="button button--primary button--small" onClick={focusSearch}>
                            <Search size={15} aria-hidden="true" />
                            <span>{t('casino.lobbyBannerCta')}</span>
                        </button>
                        <Link className="button button--ghost button--small" to="/cassino/provedores">
                            <span>{t('casino.lobbyBannerProvidersCta')}</span>
                            <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                    </div>
                </div>
                <div className="section-banner__visual" aria-hidden="true">
                    <CasinoBannerArt />
                </div>
            </section>
            <div className="catalog-filters" role="search" aria-label={t('casino.allGamesTitle')}>
                <label className="field field--wide">
                    {t('casino.search')}
                    <input id="buscar-jogo" type="search" value={text} placeholder={t('casino.searchPlaceholder')} maxLength={60} onChange={(event) => setText(event.target.value)} />
                </label>
                <label className="field">
                    {t('casino.provider')}
                    <select value={provider} onChange={(event) => update({ provedor: event.target.value })}>
                        <option value="">{t('casino.allProviders')}</option>
                        {allProviders.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                </label>
                <label className="field">
                    {t('casino.category')}
                    <select value={category} onChange={(event) => update({ categoria: event.target.value })}>
                        <option value="">{t('casino.allCategories')}</option>
                        {CATEGORIES.map((id) => <option key={id} value={id}>{t(`casino.categories.${id}`)}</option>)}
                    </select>
                </label>
                <label className="field">
                    {t('casino.sort')}
                    <select value={sort || 'featured'} onChange={(event) => update({ ordem: event.target.value })}>
                        {SORTS.map((id) => <option key={id} value={id}>{t(`casino.sorts.${id}`)}</option>)}
                    </select>
                </label>
            </div>
            <p className="catalog-summary" aria-live="polite">{gamesList.total !== null ? t('casino.results', { count: gamesList.total }) : '\u00a0'}</p>
            <CatalogGrid list={gamesList} emptyText={t('casino.noResults')} />
            <section className="page-section" aria-labelledby="casino-providers">
                <div className="page-section__head">
                    <h2 id="casino-providers">{t('nav.providers')}</h2>
                    <Link to="/cassino/provedores">{t('casino.seeAllProviders')}</Link>
                </div>
                <ProviderGrid providers={topProviders} rows={rows} />
            </section>
        </Page>
    )
}
