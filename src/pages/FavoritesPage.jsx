import { Link } from 'react-router-dom'
import { useGameList } from '../casino/api'
import { CatalogGrid } from '../casino/components'
import Page, { EmptyState } from '../components/Page'
import { EmptyStateIllustration } from '../illustrations/BrandIllustrations'
import { t } from '../i18n'
import { useFavoriteGames } from '../lib/storage'

export default function FavoritesPage() {
    const favorites = useFavoriteGames()
    const catalogIds = favorites.ids.filter((id) => id.includes(':'))
    const catalog = useGameList({ ids: catalogIds.join(','), skip: catalogIds.length === 0 })

    return (
        <Page title={t('pages.favorites.title')} subtitle={t('pages.favorites.subtitle')}>
            <section className="page-section" aria-labelledby="fav-games">
                <div className="page-section__head">
                    <h2 id="fav-games">{t('pages.favorites.games')}</h2>
                    {catalogIds.length > 0 && <button type="button" className="button button--ghost button--small" onClick={favorites.clear}>{t('pages.favorites.clearGames')}</button>}
                </div>
                {catalogIds.length > 0
                    ? <CatalogGrid list={catalog} emptyText={t('pages.favorites.providerGamesGone')} />
                    : <EmptyState illustration={EmptyStateIllustration} text={t('pages.favorites.emptyGames')} action={<Link className="button button--primary" to="/cassino">{t('pages.favorites.seeGames')}</Link>} />}
            </section>
        </Page>
    )
}
