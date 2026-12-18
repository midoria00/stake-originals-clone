import { Link, useParams } from 'react-router-dom'
import { getProvider } from '../../server/casino/providers.js'
import { useGameList, useProviderStatuses } from '../casino/api'
import { CatalogGrid } from '../casino/components'
import Page from '../components/Page'
import { t } from '../i18n'

export default function ProviderPage() {
    const { slug } = useParams()
    const found = getProvider(slug)
    const provider = found && !found.inHouse ? found : null
    const statuses = useProviderStatuses()
    const list = useGameList({ provider: provider?.id, sort: 'featured', skip: !provider })

    if (!provider) {
        return (
            <div className="state-panel">
                <h1>{t('casino.providerPage.notFound')}</h1>
                <Link className="button button--primary" to="/cassino/provedores">{t('casino.providerPage.back')}</Link>
            </div>
        )
    }
    const row = statuses.data?.providers.find((item) => item.id === provider.id)
    const group = provider.group ? getProvider(provider.group)?.name : null

    return (
        <Page
            title={provider.name}
            subtitle={group ? t('casino.providerPage.partOf', { group }) : (row?.executableGames ? t('casino.gamesCount', { count: row.executableGames }) : t('casino.providerPage.registeredBody'))}
            actions={<Link className="button button--ghost button--small" to="/cassino/provedores">{t('casino.providerPage.back')}</Link>}
        >
            <section className="page-section" aria-labelledby="provider-games">
                <div className="page-section__head"><h2 id="provider-games">{t('casino.providerPage.gamesTitle')}</h2></div>
                <CatalogGrid list={list} emptyText={t('casino.providerPage.emptyGames')} />
            </section>
        </Page>
    )
}
