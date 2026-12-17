import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { fetchDemos } from '../casino/api'
import Page from '../components/Page'
import { DEMO_CATALOG_ITEMS } from '../games/demos'
import { t } from '../i18n'
import ProviderDemoCatalog from './ProviderDemoCatalog'
import './demo-games.css'

export default function DemoCatalogPage() {
    const [catalog, setCatalog] = useState(null)

    useEffect(() => {
        const controller = new AbortController()
        fetchDemos(controller.signal).then(setCatalog, () => {
            if (!controller.signal.aborted) setCatalog({ items: DEMO_CATALOG_ITEMS })
        })
        return () => controller.abort()
    }, [])

    return (
        <Page
            title={t('casino.demos.title')}
            subtitle={t('casino.demos.subtitle')}
            narrow
            actions={<Link className="button button--ghost button--small" to="/cassino/jogos?provedor=luelon-play">{t('casino.demos.luelonLink')}</Link>}
        >
            {!catalog && <p role="status">{t('common.loading')}</p>}
            {catalog && (
                <ul className="demo-list">
                    {catalog.items.map((game) => (
                        <li key={game.id}>
                            <Link to={game.path}>
                                <strong>{game.name}</strong>
                                <span>{t(`casino.demos.${game.kind}.name`)}</span>
                                <ArrowRight size={18} aria-hidden="true" />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
            <ProviderDemoCatalog catalog={catalog?.oneHazel} />
        </Page>
    )
}
