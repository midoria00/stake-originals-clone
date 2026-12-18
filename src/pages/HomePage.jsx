import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
    ArrowRight, ChevronLeft, ChevronRight, Crown, Dices, Flame, LayoutGrid, Radio,
    ShieldCheck, Sparkles, Spade, Tv, Zap,
} from 'lucide-react'
import { useGameList, useProviderStatuses } from '../casino/api'
import { CatalogGrid, GameCarouselRow, ProviderGrid } from '../casino/components'
import SiteFooter from '../components/SiteFooter'
import { FootballIcon } from '../components/icons'
import {
    HelpIllustration,
    HeroStageIllustration,
    ResponsibleGamingIllustration,
    SecurityIllustration,
} from '../illustrations/BrandIllustrations'
import { t } from '../i18n'
import { useFavoriteGames, useRecentGames } from '../lib/storage'
import { fetchMatches } from '../sports/api'
import { brtDate, clockText, dayLabel, kickoffTime } from '../sports/format'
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
        id: 'main',
        variant: 'emerald',
        eyebrowKey: 'home.carousel.slides.mainEyebrow',
        titleKey: 'home.carousel.slides.mainTitle',
        bodyKey: 'home.carousel.slides.mainBody',
        ctaKey: 'home.carousel.slides.mainCta',
        to: '/cassino',
        secondaryKey: 'home.carousel.slides.mainSecondary',
        secondaryTo: '/sports',
        tone: 'emerald',
        primaryHeading: true,
    },
    {
        id: 'sports',
        variant: 'sports',
        eyebrowKey: 'home.carousel.slides.sportsEyebrow',
        titleKey: 'home.carousel.slides.sportsTitle',
        bodyKey: 'home.carousel.slides.sportsBody',
        ctaKey: 'home.carousel.slides.sportsCta',
        to: '/sports',
        tone: 'gold',
    },
]

function HeroCarousel() {
    const trackRef = useRef(null)
    const [activeIndex, setActiveIndex] = useState(0)
    const [statusText, setStatusText] = useState('')
    const pausedRef = useRef(false)
    const userInteractedRef = useRef(false)
    const total = HERO_SLIDES.length

    const scrollToSlide = useCallback((nextIndex, announce = true) => {
        const track = trackRef.current
        if (!track) return
        const target = ((nextIndex % total) + total) % total
        const slideEl = track.children[target]
        if (!slideEl) return
        const left = slideEl.offsetLeft - (track.clientWidth - slideEl.clientWidth) / 2
        track.scrollTo({ left: Math.max(0, left) })
        setActiveIndex(target)
        if (announce) {
            userInteractedRef.current = true
            setStatusText(t('home.carousel.slideOf', { index: target + 1, total }))
        }
    }, [total])

    useEffect(() => {
        const track = trackRef.current
        if (!track) return undefined
        const nearestSlide = () => {
            const center = track.scrollLeft + track.clientWidth / 2
            let bestIdx = 0
            let bestDist = Infinity
            for (let i = 0; i < track.children.length; i += 1) {
                const el = track.children[i]
                const dist = Math.abs((el.offsetLeft + el.clientWidth / 2) - center)
                if (dist < bestDist) {
                    bestDist = dist
                    bestIdx = i
                }
            }
            return bestIdx
        }

        let raf = 0
        const onScroll = () => {
            if (raf) return
            raf = requestAnimationFrame(() => {
                raf = 0
                setActiveIndex(nearestSlide())
            })
        }
        const onPointerDown = () => { userInteractedRef.current = true }
        track.addEventListener('scroll', onScroll, { passive: true })
        track.addEventListener('pointerdown', onPointerDown, { passive: true })
        return () => {
            if (raf) cancelAnimationFrame(raf)
            track.removeEventListener('scroll', onScroll)
            track.removeEventListener('pointerdown', onPointerDown)
        }
    }, [])

    return (
        <section
            className="hero-carousel"
            aria-roledescription="carousel"
            aria-label={t('home.carousel.label')}
            onMouseEnter={() => { pausedRef.current = true }}
            onMouseLeave={() => { pausedRef.current = false }}
            onFocusCapture={() => { pausedRef.current = true }}
            onBlurCapture={() => { pausedRef.current = false }}
        >
            <div className="hero-carousel__controls">
                <button
                    type="button"
                    className="hero-carousel__arrow"
                    aria-label={t('home.carousel.previous')}
                    onClick={() => scrollToSlide(activeIndex - 1)}
                >
                    <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                    type="button"
                    className="hero-carousel__arrow"
                    aria-label={t('home.carousel.next')}
                    onClick={() => scrollToSlide(activeIndex + 1)}
                >
                    <ChevronRight size={18} aria-hidden="true" />
                </button>
            </div>

            <div ref={trackRef} className="hero-carousel__track" tabIndex={0} role="region" aria-label={t('home.carousel.label')}>
                {HERO_SLIDES.map((slide, index) => (
                    <article
                        key={slide.id}
                        aria-label={t('home.carousel.slideOf', { index: index + 1, total })}
                        className={`home-hero home-hero--editorial hero-carousel__slide hero-carousel__slide--${slide.tone}`}
                        data-active={activeIndex === index ? 'true' : 'false'}
                    >
                        <div className="home-hero__content">
                            <p className={`home-hero__eyebrow home-hero__eyebrow--${slide.tone}`}>{t(slide.eyebrowKey)}</p>
                            {slide.primaryHeading
                                ? <h1 id="home-title">{t(slide.titleKey)}</h1>
                                : <h2 className="home-hero__title">{t(slide.titleKey)}</h2>}
                            <p className="home-hero__body">{t(slide.bodyKey)}</p>
                            <div className="home-hero__actions">
                                <Link className="button button--primary" to={slide.to}>
                                    {t(slide.ctaKey)}
                                    <ArrowRight size={15} aria-hidden="true" />
                                </Link>
                                {slide.secondaryTo && (
                                    <Link className="button button--ghost" to={slide.secondaryTo}>
                                        <FootballIcon size={16} />
                                        {t(slide.secondaryKey)}
                                    </Link>
                                )}
                            </div>
                        </div>
                        <div className="home-hero__visual" aria-hidden="true">
                            <HeroStageIllustration variant={slide.variant} className="home-hero__svg" />
                        </div>
                    </article>
                ))}
            </div>

            <p className="visually-hidden" role="status" aria-live="polite">{statusText}</p>

            <nav className="hero-carousel__markers" aria-label={t('home.carousel.choose')}>
                {HERO_SLIDES.map((slide, index) => (
                    <button
                        key={slide.id}
                        type="button"
                        className="hero-carousel__dot"
                        aria-label={t('home.carousel.goToSlide', { index: index + 1 })}
                        aria-current={activeIndex === index ? 'true' : undefined}
                        onClick={() => scrollToSlide(index)}
                    />
                ))}
            </nav>
        </section>
    )
}

function CategoryStrip() {
    return (
        <section className="home-section" aria-labelledby="home-categories">
            <div className="home-section__head">
                <div>
                    <h2 id="home-categories">{t('home.categoriesTitle')}</h2>
                    <p>{t('home.categoriesHint')}</p>
                </div>
            </div>
            <ul className="home-categories-grid">
                {CATEGORIES_GRID.map(({ id, labelKey, to, Icon }) => (
                    <li key={id}>
                        <Link to={to} className="home-category-card">
                            <span className="home-category-card__icon" aria-hidden="true">
                                <Icon size={18} />
                            </span>
                            <span className="home-category-card__label">{t(labelKey)}</span>
                            <ArrowRight size={14} className="home-category-card__arrow" aria-hidden="true" />
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    )
}

function SportsHighlightsSection() {
    const [state, setState] = useState({ loading: true, matches: [], simulated: true })

    useEffect(() => {
        const controller = new AbortController()
        ;(async () => {
            try {
                const live = await fetchMatches({ view: 'live' }, controller.signal)
                let list = live.matches ?? []
                let simulated = Boolean(live.meta?.simulated)
                if (list.length < 4) {
                    const today = await fetchMatches({ view: 'date', date: brtDate() }, controller.signal)
                    const seen = new Set(list.map((m) => m.id))
                    for (const match of today.matches ?? []) {
                        if (!seen.has(match.id)) list.push(match)
                    }
                    simulated = simulated || Boolean(today.meta?.simulated)
                }
                if (!controller.signal.aborted) {
                    setState({ loading: false, matches: list.slice(0, 4), simulated })
                }
            } catch {
                if (!controller.signal.aborted) setState({ loading: false, matches: [], simulated: true })
            }
        })()
        return () => controller.abort()
    }, [])

    return (
        <section className="home-section" aria-labelledby="home-sports-events">
            <div className="home-section__head">
                <div>
                    <div className="home-sports-head-title">
                        <h2 id="home-sports-events">{t('home.liveFootball')}</h2>
                        {state.simulated && <span className="ds-badge ds-badge--gold">Modo demonstrativo</span>}
                    </div>
                    <p>{t('home.liveFootballHint')}</p>
                </div>
                <Link className="home-section__link" to="/sports">
                    {t('home.sportsShowcase.cta')}
                    <ArrowRight size={14} aria-hidden="true" />
                </Link>
            </div>

            {state.loading ? (
                <div className="home-sports-grid">
                    {Array.from({ length: 4 }, (_, idx) => (
                        <div key={idx} className="home-match-card skeleton" style={{ minHeight: 112 }} aria-hidden="true" />
                    ))}
                </div>
            ) : state.matches.length === 0 ? (
                <p className="home-empty">{t('home.liveEmpty')}</p>
            ) : (
                <div className="home-sports-grid">
                    {state.matches.map((match) => {
                        const isLive = match.status?.phase === 'live'
                        const hasScore = match.score?.home !== null && match.score?.away !== null
                        return (
                            <Link key={match.id} to={`/sports?partida=${encodeURIComponent(match.id)}`} className="home-match-card">
                                <div className="home-match-card__meta">
                                    <span className="home-match-card__league">{match.league?.name}</span>
                                    <span className={`home-match-card__status${isLive ? ' is-live' : ''}`}>
                                        {isLive && <Radio size={11} aria-hidden="true" />}
                                        {isLive ? clockText(match.status) : `${dayLabel(match.kickoff.slice(0, 10))} · ${kickoffTime(match.kickoff)}`}
                                    </span>
                                </div>
                                <div className="home-match-card__teams">
                                    <div className="home-match-card__team">
                                        <span>{match.home?.name}</span>
                                        <strong className="tabular-nums">{hasScore ? match.score.home : '—'}</strong>
                                    </div>
                                    <div className="home-match-card__team">
                                        <span>{match.away?.name}</span>
                                        <strong className="tabular-nums">{hasScore ? match.score.away : '—'}</strong>
                                    </div>
                                </div>
                            </Link>
                        )
                    })}
                </div>
            )}
        </section>
    )
}

function TopProviders() {
    const statuses = useProviderStatuses()
    const all = statuses.data?.providers ?? []
    const rows = statuses.data ? new Map(statuses.data.providers.map((row) => [row.id, row])) : null
    const ordered = [...all].sort((a, b) => Number(Boolean(rows?.get(b.id)?.status.executable)) - Number(Boolean(rows?.get(a.id)?.status.executable)) || (a.order ?? 999) - (b.order ?? 999))
    return (
        <Section id="home-providers" title={t('casino.topProviders')} hint={t('casino.topProvidersHint')} link={{ to: '/cassino/provedores', label: t('casino.seeAllProviders') }}>
            <ProviderGrid providers={ordered.slice(0, TOP_PROVIDERS)} rows={rows} />
        </Section>
    )
}

function TrustAndSupportStrip() {
    const cards = [
        {
            to: '/conta/jogo-responsavel',
            title: 'Jogo responsável',
            body: 'Defina lembretes de sessão, períodos de pausa ou autoexclusão a qualquer momento.',
            cta: 'Gerenciar limites',
            Illustration: ResponsibleGamingIllustration,
        },
        {
            to: '/conta/seguranca',
            title: 'Segurança e privacidade',
            body: 'Sessões protegidas no servidor, zero rastreadores e controle completo dos seus dados (LGPD).',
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
                <HeroCarousel />

                <CategoryStrip />

                <GameCarouselRow
                    id="home-featured"
                    icon={Crown}
                    iconTone="gold"
                    title={t('home.rows.mostPlayed')}
                    hint={t('home.rows.mostPlayedHint')}
                    list={featuredList}
                    seeAllTo="/cassino"
                />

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

                <SportsHighlightsSection />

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
