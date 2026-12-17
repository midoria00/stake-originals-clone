import { Link, useSearchParams } from 'react-router-dom'
import { Clock, Star } from 'lucide-react'
import { useGameList, useProviderStatuses } from '../casino/api'
import { CatalogGrid, ProviderGrid } from '../casino/components'
import Page, { Chips, EmptyState } from '../components/Page'
import { t } from '../i18n'
import { useFavoriteGames, useRecentGames } from '../lib/storage'

const FILTERS = ['all', 'slots', 'crash', 'favoritos', 'recentes']

export default function CasinoPage() {
    const [params, setParams] = useSearchParams()
    const filter = FILTERS.includes(params.get('filtro')) ? params.get('filtro') : 'all'
    const favorites = useFavoriteGames()
    const recent = useRecentGames()
    const favoriteCatalogIds = favorites.ids.filter((id) => id.includes(':'))
    const recentCatalogIds = recent.items.map((item) => item.id).filter((id) => id.includes(':'))
    const activeCatalogIds = filter === 'favoritos' ? favoriteCatalogIds : filter === 'recentes' ? recentCatalogIds : []

    const listParams = filter === 'favoritos' || filter === 'recentes'
        ? { ids: activeCatalogIds.join(','), skip: activeCatalogIds.length === 0 }
        : { ...(filter === 'slots' || filter === 'crash' ? { category: filter } : {}), sort: 'featured' }
    const gamesList = useGameList(listParams)

    const statuses = useProviderStatuses()
    const allProviders = statuses.data?.providers ?? []
    const rows = statuses.data ? new Map(statuses.data.providers.map((row) => [row.id, row])) : null
    const topProviders = [...allProviders]
        .sort((a, b) => Number(Boolean(rows?.get(b.id)?.status.executable)) - Number(Boolean(rows?.get(a.id)?.status.executable)) || (a.order ?? 999) - (b.order ?? 999))
        .slice(0, 6)
    const isEmptySaved = (filter === 'favoritos' || filter === 'recentes') && activeCatalogIds.length === 0

    return (
        <Page
            title={t('pages.casino.title')}
            subtitle={t('pages.casino.subtitle')}
            actions={<>
                <Link className="button button--ghost button--small" to="/cassino/provedores">{t('nav.providers')}</Link>
                <Link className="button button--ghost button--small" to="/cassino/jogos">{t('casino.allGamesTitle')}</Link>
            </>}
        >
            <section className="section-banner" aria-label={t('casino.lobbyBannerTag')}>
                <img className="section-banner__bg" src="/images/banners/banner-casino.jpg" alt="" decoding="async" />
                <div className="section-banner__content">
                    <span className="section-banner__tag">{t('casino.lobbyBannerTag')}</span>
                    <h2>{t('casino.lobbyBannerTitle')}</h2>
                    <p>{t('casino.lobbyBannerBody')}</p>
                    <Link className="button button--primary button--small" to="/cassino/jogos">{t('casino.lobbyBannerCta')}</Link>
                </div>
            </section>
            <Chips
                label={t('pages.casino.filterLabel')}
                value={filter}
                onChange={(value) => setParams(value === 'all' ? {} : { filtro: value }, { replace: true })}
                options={[
                    { value: 'all', label: t('pages.casino.all'), count: statuses.data?.totals?.executableGames },
                    { value: 'slots', label: t('casino.categories.slots') },
                    { value: 'crash', label: t('casino.categories.crash') },
                    { value: 'favoritos', label: t('pages.casino.favorites'), count: favoriteCatalogIds.length },
                    { value: 'recentes', label: t('pages.casino.recent'), count: recentCatalogIds.length },
                ]}
            />
            {isEmptySaved ? (
                <EmptyState icon={filter === 'favoritos' ? Star : Clock} text={t(filter === 'favoritos' ? 'pages.casino.emptyFavorites' : 'pages.casino.emptyRecent')} />
            ) : (
                <CatalogGrid list={gamesList} emptyText={t('casino.noResults')} />
            )}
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
