import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
    ArrowRight, Crown, Dices, Flame, LayoutGrid,
    ShieldCheck, Sparkles, Spade, Tv, Zap,
} from 'lucide-react'
import { useGameList, useProviderStatuses } from '../casino/api'
import { CatalogGrid, GameCarouselRow, ProviderGrid } from '../casino/components'
import { BehanceBanner, BehanceDualBanners, BehanceHeroCarousel, BehancePromoGrid } from '../components/PromoBanners'
import SiteFooter from '../components/SiteFooter'
import { FootballIcon } from '../components/icons'
import {
    HelpIllustration,
    SecurityIllustration,
} from '../illustrations/BrandIllustrations'
import { t } from '../i18n'
import { useFavoriteGames, useRecentGames } from '../lib/storage'
import { CentralSportsWidget } from '../sports/CentralSportsWidget'
import '../styles/home.css'

const TOP_PROVIDERS = 12

// Curated diverse picks across providers (only 1st row on Home; rows below exclude these IDs so zero cards repeat).
const CURATED_FEATURED_IDS = [
    'pg-soft:gc:fortune-tiger',
    'spribe:gc:aviator',
    'pragmatic-play:gc:vs20olympgate',
    'hacksaw-gaming:gc:1068',
    'pg-soft:gc:fortune-rabbit',
    'pragmatic-play:gc:vs20fruitsw',
    'smartsoft-gaming:gc:jetx',
    'pg-soft:gc:fortune-ox',
    'spribe:gc:mines',
    'pragmatic-play:gc:vs20sugarrush',
    'bgaming:gc:plinko',
    'pg-soft:gc:wild-bandito',
]

const CATEGORIES_GRID = [
    { id: 'slots', labelKey: 'casino.categories.slots', to: '/cassino?categoria=slots', Icon: Dices },
    { id: 'crash', labelKey: 'casino.categories.crash', to: '/cassino?categoria=crash', Icon: Zap },
    { id: 'live', labelKey: 'casino.categories.live', to: '/cassino?categoria=live', Icon: Tv },
    { id: 'table', labelKey: 'casino.categories.table', to: '/cassino?categoria=table', Icon: Spade },
    { id: 'instant', labelKey: 'casino.categories.instant', to: '/cassino?categoria=instant', Icon: Flame },
    { id: 'all', labelKey: 'nav.allGames', to: '/cassino', Icon: LayoutGrid },
]

const HERO_SLIDES = [
    {
        id: 'slots',
        tag: 'Cassino & Slots',
        titleWhite: 'Os melhores',
        titleLime: 'slots aqui!',
        body: (
            <>
                Explore <strong>PG Soft, Pragmatic Play, Hacksaw</strong> e os principais estúdios em um só lugar.
            </>
        ),
        primaryCta: { to: '/cassino?categoria=slots', label: 'Explorar slots' },
        secondaryCta: { to: '/sports', label: 'Ver esportes', icon: <FootballIcon size={16} aria-hidden="true" /> },
        desktopImage: '/images/banners/mascot-slots-desktop.avif',
        mobileImage: '/images/banners/mascot-slots-mobile.avif',
    },
    {
        id: 'roulette',
        tag: 'Cassino ao Vivo',
        titleWhite: 'Mesas e roleta',
        titleLime: 'ao vivo',
        body: (
            <>
                Curta <strong>roleta, blackjack e game shows</strong> com leitura clara e navegação rápida no desktop e celular.
            </>
        ),
        primaryCta: { to: '/cassino?categoria=live', label: 'Abrir ao vivo' },
        secondaryCta: { to: '/cassino', label: 'Ver catálogo' },
        desktopImage: '/images/banners/mascot-roulette-desktop.avif',
        mobileImage: '/images/banners/mascot-roulette-mobile.avif',
    },
    {
        id: 'sports',
        tag: 'Esportes ao Vivo',
        titleWhite: 'Esportes',
        titleLime: 'ao vivo',
        body: (
            <>
                Acompanhe <strong>futebol, basquete, tênis</strong> e os principais campeonatos com placares em tempo real.
            </>
        ),
        primaryCta: { to: '/sports', label: 'Abrir esportes' },
        secondaryCta: { to: '/cassino/provedores', label: 'Ver provedores' },
        desktopImage: '/images/banners/mascot-sports-desktop.avif',
        mobileImage: '/images/banners/mascot-sports-mobile.avif',
    },
    {
        id: 'crash',
        tag: 'Crash & Instantâneos',
        titleWhite: 'Jogos rápidos',
        titleLime: 'no navegador',
        body: (
            <>
                Acesse <strong>Aviator, JetX, Mines e Plinko</strong> com resposta imediata em qualquer tela.
            </>
        ),
        primaryCta: { to: '/cassino?categoria=crash', label: 'Explorar Crash' },
        secondaryCta: { to: '/cassino', label: 'Ver catálogo' },
        desktopImage: '/images/banners/mascot-crash-desktop.avif',
        mobileImage: '/images/banners/mascot-crash-mobile.avif',
    },
]

const DUAL_BANNERS = [
    {
        id: 'vault',
        to: '/conta/carteira',
        eyebrow: 'Minha área',
        titleWhite: 'Sua conta',
        titleAccent: 'no controle',
        accentTone: 'gold',
        cta: 'Abrir carteira',
        image: '/images/banners/mascot-vault-desktop.avif',
    },
    {
        id: 'throne',
        to: '/cassino/provedores',
        eyebrow: 'Catálogo oficial',
        titleWhite: 'Estúdios',
        titleAccent: 'selecionados',
        accentTone: 'lime',
        cta: 'Ver provedores',
        image: '/images/banners/mascot-throne-desktop.avif',
    },
]

const PROMO_CARDS = [
    {
        id: 'slots',
        to: '/cassino?categoria=slots',
        badge: 'Estúdios ativos',
        titleWhite: 'Os melhores slots',
        titleLime: 'em um só lugar',
        body: 'PG Soft, Pragmatic Play, Hacksaw e filtros por categoria.',
        cta: 'Explorar slots',
        image: '/images/banners/behance-promo-slots.avif',
    },
    {
        id: 'crash',
        to: '/cassino?categoria=crash',
        badge: 'Instantâneos',
        titleWhite: 'Jogos rápidos',
        titleLime: 'sem complicação',
        body: 'Spribe, SmartSoft e InOut com abertura direta no lobby.',
        cta: 'Abrir Crash',
        image: '/images/banners/behance-promo-crash.avif',
    },
    {
        id: 'sports',
        to: '/sports',
        badge: 'Área esportiva',
        titleWhite: 'Acompanhe jogos',
        titleLime: 'e campeonatos',
        body: 'Consulte placares, agendas e ligas em tempo real.',
        cta: 'Ver partidas',
        image: '/images/banners/behance-promo-sports.avif',
    },
    {
        id: 'wallet',
        to: '/conta/carteira',
        badge: 'Minha área',
        titleWhite: 'Sua conta com',
        titleLime: 'total controle',
        body: 'Histórico, carteira simulada e segurança da conta.',
        cta: 'Abrir carteira',
        image: '/images/banners/behance-promo-wallet.avif',
    },
]

function HomeHero() {
    return (
        <div className="home-hero">
            <BehanceHeroCarousel slides={HERO_SLIDES} label={t('home.carousel.label')} />
        </div>
    )
}

function CategoryStrip() {
    return (
        <section className="home-section home-section--categories" aria-labelledby="home-categories">
            <div className="home-section__head">
                <h2 id="home-categories">{t('home.categoriesTitle')}</h2>
            </div>
            <ul className="home-categories-grid">
                {CATEGORIES_GRID.map(({ id, labelKey, to, Icon }) => (
                    <li key={id}>
                        <Link to={to} className="home-category-card">
                            <span className="home-category-card__icon" aria-hidden="true">
                                <Icon size={18} />
                            </span>
                            <span className="home-category-card__label">{t(labelKey)}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    )
}

function PromoHighlightsSection() {
    return (
        <section className="home-section" aria-labelledby="home-promos">
            <div className="home-section__head">
                <div>
                    <h2 id="home-promos">Destaques Sorte no Play</h2>
                    <p>Acesso direto às principais áreas do cassino, esportes e controle da sua conta.</p>
                </div>
            </div>
            <BehancePromoGrid items={PROMO_CARDS} />
        </section>
    )
}

function SportsHighlightsSection() {
    return (
        <section className="home-section home-section--sports" aria-labelledby="home-sports-events">
            <BehanceBanner
                compact
                showBrand={false}
                headingId="home-sports-events"
                tag="Esportes ao Vivo"
                titleWhite="Eventos esportivos"
                titleLime="em destaque"
                body={t('home.liveFootballHint')}
                primaryCta={{ to: '/sports', label: t('home.sportsShowcase.cta') }}
                desktopImage="/images/banners/mascot-sports-desktop.avif"
                mobileImage="/images/banners/mascot-sports-mobile.avif"
                className="bbanner--spaced"
            />
            <CentralSportsWidget height={186} />
        </section>
    )
}

function TopProviders() {
    const statuses = useProviderStatuses()
    const all = statuses.data?.providers ?? []
    const rows = statuses.data ? new Map(statuses.data.providers.map((row) => [row.id, row])) : null
    const ordered = [...all].sort((a, b) => Number(Boolean(rows?.get(b.id)?.status.executable)) - Number(Boolean(rows?.get(a.id)?.status.executable)) || (a.order ?? 999) - (b.order ?? 999))
    return (
        <section className="home-section" aria-labelledby="home-providers">
            <BehanceBanner
                compact
                showBrand={false}
                headingId="home-providers"
                tag="Estúdios & Catálogo"
                titleWhite="Provedores"
                titleLime="selecionados"
                body={t('casino.topProvidersHint')}
                primaryCta={{ to: '/cassino/provedores', label: t('home.providersCta') }}
                desktopImage="/images/banners/mascot-roulette-desktop.avif"
                mobileImage="/images/banners/mascot-roulette-mobile.avif"
                className="bbanner--spaced"
            />
            <ProviderGrid providers={ordered.slice(0, TOP_PROVIDERS)} rows={rows} />
        </section>
    )
}

function TrustAndSupportStrip() {
    const cards = [
        {
            to: '/conta/seguranca',
            title: 'Segurança e privacidade',
            body: 'Consulte os controles de sessão e privacidade da sua conta.',
            cta: 'Central de segurança',
            Illustration: SecurityIllustration,
        },
        {
            to: '/ajuda',
            title: 'Central de ajuda',
            body: 'Dúvidas frequentes sobre conta, catálogo, esportes e funcionamento transparente.',
            cta: 'Abrir ajuda',
            Illustration: HelpIllustration,
        },
    ]

    return (
        <section className="home-section" aria-labelledby="home-trust">
            <div className="home-section__head">
                <div>
                    <h2 id="home-trust">{t('home.platform')}</h2>
                </div>
            </div>
            <div className="home-trust-grid">
                {cards.map(({ to, title, body, cta, Illustration }) => (
                    <Link key={to} to={to} className="home-trust-card">
                        <div className="home-trust-card__copy">
                            <h3>{title}</h3>
                            <p>{body}</p>
                            <span className="home-trust-card__cta">
                                <ShieldCheck size={14} aria-hidden="true" />
                                {cta}
                            </span>
                        </div>
                        <Illustration className="home-trust-card__art" />
                    </Link>
                ))}
            </div>
        </section>
    )
}

function Section({ id, title, hint, link, children }) {
    return (
        <section className="home-section" aria-labelledby={id}>
            <div className="home-section__head">
                <div>
                    <h2 id={id}>{title}</h2>
                    {hint && <p>{hint}</p>}
                </div>
                {link && <Link className="home-section__link" to={link.to}>{link.label}<ArrowRight size={14} aria-hidden="true" /></Link>}
            </div>
            {children}
        </section>
    )
}

export default function HomePage() {
    const favorites = useFavoriteGames()
    const recent = useRecentGames()

    const featuredRaw = useGameList({ ids: CURATED_FEATURED_IDS.join(',') })
    const featuredOrdered = useMemo(() => {
        const byId = new Map(featuredRaw.items.map((g) => [g.id, g]))
        return CURATED_FEATURED_IDS.map((id) => byId.get(id)).filter(Boolean)
    }, [featuredRaw.items])
    const featuredList = useMemo(() => ({ ...featuredRaw, items: featuredOrdered, total: featuredOrdered.length || null }), [featuredRaw, featuredOrdered])

    const seenInFeatured = useMemo(() => new Set(CURATED_FEATURED_IDS), [])

    const crashRaw = useGameList({ category: 'crash', sort: 'featured', limit: 16 })
    const crashList = useMemo(() => {
        const unique = crashRaw.items.filter((g) => !seenInFeatured.has(g.id))
        return { ...crashRaw, items: unique.slice(0, 12) }
    }, [crashRaw, seenInFeatured])

    const pragmaticRaw = useGameList({ provider: 'pragmatic-play', sort: 'featured', limit: 14 })
    const hacksawRaw = useGameList({ provider: 'hacksaw-gaming', sort: 'featured', limit: 10 })
    const studiosList = useMemo(() => {
        const merged = []
        const seen = new Set([...seenInFeatured, ...crashList.items.map((g) => g.id)])
        const maxLen = Math.max(pragmaticRaw.items.length, hacksawRaw.items.length)
        for (let i = 0; i < maxLen && merged.length < 12; i += 1) {
            const p = pragmaticRaw.items[i]
            if (p && !seen.has(p.id)) { seen.add(p.id); merged.push(p) }
            const h = hacksawRaw.items[i]
            if (h && !seen.has(h.id) && merged.length < 12) { seen.add(h.id); merged.push(h) }
        }
        return {
            ...pragmaticRaw,
            loading: pragmaticRaw.loading && hacksawRaw.loading,
            items: merged,
            total: (pragmaticRaw.total ?? 0) + (hacksawRaw.total ?? 0) || null,
        }
    }, [pragmaticRaw, hacksawRaw, seenInFeatured, crashList.items])

    const favoriteIds = favorites.ids.filter((id) => id.includes(':')).slice(0, 8)
    const recentIds = recent.items.map((item) => item.id).filter((id) => id.includes(':')).slice(0, 8)
    const favoriteCatalog = useGameList({ ids: favoriteIds.join(','), skip: favoriteIds.length === 0 })
    const recentCatalog = useGameList({ ids: recentIds.join(','), skip: recentIds.length === 0 })

    return (
        <div className="page home">
            <div className="page__inner">
                <HomeHero />

                <CategoryStrip />

                <GameCarouselRow
                    id="home-featured"
                    icon={Crown}
                    iconTone="gold"
                    title={t('home.rows.mostPlayed')}
                    list={featuredList}
                    seeAllTo="/cassino"
                />

                <section className="home-section" aria-label="Atalhos em destaque">
                    <BehanceDualBanners items={DUAL_BANNERS} />
                </section>

                <PromoHighlightsSection />

                <SportsHighlightsSection />

                <GameCarouselRow
                    id="home-crash-games"
                    icon={Zap}
                    iconTone="emerald"
                    title={t('home.rows.crash')}
                    hint={t('home.rows.crashHint')}
                    list={crashList}
                    seeAllTo="/cassino?categoria=crash"
                />

                <GameCarouselRow
                    id="home-studios"
                    icon={Sparkles}
                    iconTone="gold"
                    title={t('home.rows.pragmatic')}
                    hint={t('home.rows.pragmaticHint')}
                    list={studiosList}
                    seeAllTo="/cassino/provedores/pragmatic-play"
                />

                <TopProviders />

                {favoriteIds.length > 0 && (
                    <Section id="home-favorites" title={t('home.favorites')} link={{ to: '/favoritos', label: t('common.seeAll') }}>
                        <CatalogGrid list={{ ...favoriteCatalog, hasMore: false }} emptyText={t('home.favoritesEmpty')} />
                    </Section>
                )}

                {recentIds.length > 0 && (
                    <Section id="home-recent" title={t('home.recent')} link={{ to: '/recentes', label: t('common.seeAll') }}>
                        <CatalogGrid list={{ ...recentCatalog, hasMore: false }} emptyText={t('home.recentEmpty')} />
                    </Section>
                )}

                <TrustAndSupportStrip />
            </div>
            <SiteFooter />
        </div>
    )
}
