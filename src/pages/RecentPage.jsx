import { Link } from 'react-router-dom'
import { useGameList } from '../casino/api'
import { CatalogGrid } from '../casino/components'
import Page, { EmptyState } from '../components/Page'
import { EmptyStateIllustration } from '../illustrations/BrandIllustrations'
import { t } from '../i18n'
import { formatDateTime } from '../i18n/format'
import { useRecentGames } from '../lib/storage'

export default function RecentPage() {
    const recent = useRecentGames()
    const catalogIds = recent.items.filter((item) => item.id.includes(':')).map((item) => item.id)
    const catalog = useGameList({ ids: catalogIds.join(','), skip: catalogIds.length === 0 })
    const openedAt = new Map(recent.items.map((item) => [item.id, item.at]))
    const openedText = (id) => t('pages.recent.openedAt', { date: formatDateTime(openedAt.get(id)) })
    const empty = catalogIds.length === 0

    return (
        <Page
            title={t('pages.recent.title')}
            subtitle={t('pages.recent.subtitle')}
            actions={!empty && <button type="button" className="button button--ghost button--small" onClick={recent.clear}>{t('pages.recent.clear')}</button>}
        >
            {empty ? (
                <EmptyState illustration={EmptyStateIllustration} text={t('pages.recent.empty')} action={<Link className="button button--primary" to="/cassino">{t('pages.favorites.seeGames')}</Link>} />
            ) : (
                <section className="page-section" aria-labelledby="recent-catalog">
                    <div className="page-section__head"><h2 id="recent-catalog">{t('pages.recent.providerGames')}</h2></div>
                    <CatalogGrid list={catalog} emptyText={t('pages.favorites.providerGamesGone')} metaFor={(game) => openedText(game.id)} />
                </section>
            )}
        </Page>
    )
}
