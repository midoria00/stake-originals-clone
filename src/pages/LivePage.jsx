import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Radio, Zap } from 'lucide-react'
import { useGameList } from '../casino/api'
import { CatalogGrid, GameCarouselRow } from '../casino/components'
import SiteFooter from '../components/SiteFooter'
import { t } from '../i18n'
import { CentralSportsWidget } from '../sports/CentralSportsWidget'
import '../styles/home.css'

export default function LivePage() {
    const liveRaw = useGameList({ category: 'live', sort: 'featured', limit: 12 })
    const rouletteRaw = useGameList({ category: 'roulette', sort: 'featured', limit: 12 })
    const crashRaw = useGameList({ category: 'crash', sort: 'featured', limit: 12 })

    const tableAndLive = useMemo(() => {
        const seen = new Set()
        const items = []
        for (const game of [...liveRaw.items, ...rouletteRaw.items]) {
            if (!seen.has(game.id)) {
                seen.add(game.id)
                items.push(game)
            }
        }
        return {
            ...rouletteRaw,
            loading: liveRaw.loading || rouletteRaw.loading,
            items,
            total: items.length,
            hasMore: false,
        }
    }, [liveRaw, rouletteRaw])

    return (
        <div className="page">
            <div className="page__inner">
                <section className="home-section" style={{ marginTop: 0 }} aria-labelledby="live-sports-heading">
                    <div className="home-section__head">
                        <h1
                            id="live-sports-heading"
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 8,
                                margin: 0,
                                color: 'var(--text-primary)',
                                fontFamily: 'var(--font-display)',
                                fontSize: 20,
                                fontWeight: 800,
                                letterSpacing: '-0.02em',
                            }}
                        >
                            <Radio size={18} style={{ color: 'var(--promo-lime)' }} aria-hidden="true" />
                            <span>Partidas ao vivo agora</span>
                        </h1>
                        <Link className="home-section__link" to="/sports">
                            {t('common.seeAll')}
                            <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                    </div>
                    <CentralSportsWidget liveOnly height={186} />
                </section>

                {(tableAndLive.loading || tableAndLive.items.length > 0) && (
                    <section className="home-section" aria-labelledby="live-tables-heading">
                        <div className="home-section__head">
                            <h2 id="live-tables-heading">Roleta e mesas</h2>
                            <Link className="home-section__link" to="/cassino?categoria=roulette">
                                {t('common.seeAll')}
                                <ArrowRight size={14} aria-hidden="true" />
                            </Link>
                        </div>
                        <CatalogGrid list={tableAndLive} emptyText="Nenhuma mesa disponível no momento." />
                    </section>
                )}

                <GameCarouselRow
                    id="live-crash-row"
                    icon={Zap}
                    iconTone="emerald"
                    title="Crash em tempo real"
                    hint="Rodadas contínuas de Aviator, JetX e jogos instantâneos."
                    list={crashRaw}
                    seeAllTo="/cassino?categoria=crash"
                />
            </div>
            <SiteFooter />
        </div>
    )
}
