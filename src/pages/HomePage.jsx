import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight, Crown, Dices, Flame, Sparkles, Trophy, Zap } from 'lucide-react'
import { getProvider } from '../../server/casino/providers.js'
import { useGameList, useProviderStatuses } from '../casino/api'
import { CatalogGrid, GameArt, GameCarouselRow, gameHref, ProviderGrid, TotalsLine } from '../casino/components'
import SiteFooter from '../components/SiteFooter'
import { FootballIcon } from '../components/icons'
import { t } from '../i18n'
import { formatNumber } from '../i18n/format'
import { useFavoriteGames, useRecentGames } from '../lib/storage'
import { fetchMatches } from '../sports/api'
import { MatchRow } from '../sports/components'
import { brtDate } from '../sports/format'
import { usePolling } from '../sports/usePolling'
import '../sports/sports.css'
import '../styles/home.css'

const MAX_MATCHES = 6
const TOP_PROVIDERS = 12
const byKickoff = (a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff)

const CURATED_TOP_IDS = [
    'pg-soft:gc:fortune-tiger',
    'spribe:gc:aviator',
    'pg-soft:gc:fortune-rabbit',
    'pg-soft:gc:fortune-ox',
    'pg-soft:gc:fortune-dragon',
    'pragmatic-play:gc:vs20olympgate',
    'pragmatic-play:gc:vs20fruitsw',
    'pg-soft:gc:fortune-mouse',
    'spribe:gc:mines',
    'smartsoft-gaming:gc:jetx',
    'pragmatic-play:gc:vs20sugarrush',
    'pragmatic-play:gc:vs10bbbonanza',
    'pg-soft:gc:wild-bandito',
    'pg-soft:gc:ganesha-gold',
    'spribe:gc:plinko',
]

const HERO_SLIDES = [
    {
        id: 'main',
        image: '/images/banners/hero-main.jpg',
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
        id: 'fortune',
        image: '/images/banners/banner-fortune.jpg',
        eyebrowKey: 'home.carousel.slides.fortuneEyebrow',
        titleKey: 'home.carousel.slides.fortuneTitle',
        bodyKey: 'home.carousel.slides.fortuneBody',
        ctaKey: 'home.carousel.slides.fortuneCta',
        to: '/cassino/provedores/pg-soft',
        tone: 'gold',
    },
    {
        id: 'cashback',
        image: '/images/banners/banner-cashback.jpg',
        eyebrowKey: 'home.carousel.slides.cashbackEyebrow',
        titleKey: 'home.carousel.slides.cashbackTitle',
        bodyKey: 'home.carousel.slides.cashbackBody',
        ctaKey: 'home.carousel.slides.cashbackCta',
        to: '/conta/cupons',
        tone: 'gold',
    },
    {
        id: 'crash',
        image: '/images/banners/banner-originals.jpg',
        eyebrowKey: 'home.carousel.slides.crashEyebrow',
        titleKey: 'home.carousel.slides.crashTitle',
        bodyKey: 'home.carousel.slides.crashBody',
        ctaKey: 'home.carousel.slides.crashCta',
        to: '/cassino/jogos?categoria=crash',
        tone: 'emerald',
    },
    {
        id: 'sports',
        image: '/images/banners/banner-sports.jpg',
        eyebrowKey: 'home.carousel.slides.sportsEyebrow',
        titleKey: 'home.carousel.slides.sportsTitle',
        bodyKey: 'home.carousel.slides.sportsBody',
        ctaKey: 'home.carousel.slides.sportsCta',
        to: '/sports',
        tone: 'cyan',
    },
]

function HighlightsTicker({ games }) {
    if (!games.length) return null
    return (
        <section className="highlights-ticker" aria-label={t('home.ticker.label')}>
            <div className="highlights-ticker__badge">
                <Flame size={14} fill="currentColor" aria-hidden="true" />
                <span>{t('home.ticker.badge')}</span>
            </div>
            <div className="highlights-ticker__track">
                {games.slice(0, 10).map((game) => {
                    const providerName = getProvider(game.provider)?.name ?? game.provider
                    return (
                        <Link key={game.id} to={gameHref(game)} className="highlights-ticker__card">
                            <span className="highlights-ticker__thumb">
                                <GameArt game={game} eager />
                            </span>
                            <span className="highlights-ticker__info">
                                <strong>{game.name}</strong>
                                <small>{providerName}</small>
                            </span>
                        </Link>
                    )
                })}
            </div>
        </section>
    )
}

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
        let settleTimer = 0
        const onSettled = () => {
            const idx = nearestSlide()
            setActiveIndex((prev) => {
                if (prev !== idx && userInteractedRef.current) {
                    setStatusText(t('home.carousel.slideOf', { index: idx + 1, total }))
                }
                return idx
            })
        }
        const onScroll = () => {
            if (!raf) {
                raf = requestAnimationFrame(() => {
                    raf = 0
                    setActiveIndex(nearestSlide())
                })
            }
            if (!('onscrollend' in window)) {
                clearTimeout(settleTimer)
                settleTimer = setTimeout(onSettled, 140)
            }
        }
        const onPointerDown = () => { userInteractedRef.current = true }
        track.addEventListener('scroll', onScroll, { passive: true })
        track.addEventListener('pointerdown', onPointerDown, { passive: true })
        if ('onscrollend' in window) track.addEventListener('scrollend', onSettled)
        return () => {
            if (raf) cancelAnimationFrame(raf)
            clearTimeout(settleTimer)
            track.removeEventListener('scroll', onScroll)
            track.removeEventListener('pointerdown', onPointerDown)
            if ('onscrollend' in window) track.removeEventListener('scrollend', onSettled)
        }
    }, [total])

    useEffect(() => {
        const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        if (reduced) return undefined
        const timer = setInterval(() => {
            if (pausedRef.current || document.hidden) return
            setActiveIndex((current) => {
                const next = (current + 1) % total
                const track = trackRef.current
                const slideEl = track?.children[next]
                if (track && slideEl) {
                    const left = slideEl.offsetLeft - (track.clientWidth - slideEl.clientWidth) / 2
                    track.scrollTo({ left: Math.max(0, left) })
                }
                return next
            })
        }, 6500)
        return () => clearInterval(timer)
    }, [total])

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
                    <ChevronLeft size={20} aria-hidden="true" />
                </button>
                <button
                    type="button"
                    className="hero-carousel__arrow"
                    aria-label={t('home.carousel.next')}
                    onClick={() => scrollToSlide(activeIndex + 1)}
                >
                    <ChevronRight size={20} aria-hidden="true" />
                </button>
            </div>

            <div ref={trackRef} className="hero-carousel__track" tabIndex={0} role="group" aria-label={t('home.carousel.label')}>
                {HERO_SLIDES.map((slide, index) => (
                    <article
                        key={slide.id}
                        role="group"
                        aria-roledescription="slide"
                        aria-label={t('home.carousel.slideOf', { index: index + 1, total })}
                        className={`home-hero home-hero--visual hero-carousel__slide hero-carousel__slide--${slide.tone}`}
                        data-active={activeIndex === index ? 'true' : 'false'}
                    >
                        <img
                            className="home-hero__bg"
                            src={slide.image}
                            alt=""
                            decoding="async"
                            fetchpriority={index === 0 ? 'high' : undefined}
                            loading={index === 0 ? 'eager' : 'lazy'}
                        />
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

function TopProviders() {
    const statuses = useProviderStatuses()
    const all = statuses.data?.providers ?? []
    const rows = statuses.data ? new Map(statuses.data.providers.map((row) => [row.id, row])) : null
    const ordered = [...all].sort((a, b) => Number(Boolean(rows?.get(b.id)?.status.executable)) - Number(Boolean(rows?.get(a.id)?.status.executable)) || (a.order ?? 999) - (b.order ?? 999))
    return (
        <Section id="home-providers" title={t('casino.topProviders')} hint={t('casino.topProvidersHint')} link={{ to: '/cassino/provedores', label: t('casino.seeAllProviders') }}>
            <ProviderGrid providers={ordered.slice(0, TOP_PROVIDERS)} rows={rows} />
            <TotalsLine state={statuses} />
        </Section>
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

const Hint = ({ children }) => <p className="home-empty">{children}</p>

function MatchList({ matches, empty, query }) {
    if (query.error && !query.data) return <Hint>{t('home.sportsUnavailable')}</Hint>
    if (!query.data) return <div className="home-matches home-matches--loading" aria-busy="true"><span className="skeleton skeleton--line" /><span className="skeleton skeleton--line" /></div>
    if (!matches.length) return <Hint>{empty}</Hint>
    return (
        <div className="home-matches">
            {matches.slice(0, MAX_MATCHES).map((match) => <MatchRow key={match.id} match={match} />)}
        </div>
    )
}

function useHomeSports() {
    const today = brtDate()
    const live = usePolling((signal) => fetchMatches({ view: 'live' }, signal), 60_000, [])
    const day = usePolling((signal) => fetchMatches({ view: 'date', date: today }, signal), 120_000, [today])
    const matches = day.data?.matches ?? []
    const leagues = new Map()
    for (const match of matches) {
        const entry = leagues.get(match.league.id) ?? { league: match.league, count: 0 }
        entry.count += 1
        leagues.set(match.league.id, entry)
    }
    return {
        live,
        day,
        liveMatches: live.data?.matches ?? [],
        upcoming: matches.filter((m) => m.status.phase === 'scheduled').sort(byKickoff),
        results: matches.filter((m) => m.status.phase === 'finished').sort(byKickoff).reverse(),
        leagues: [...leagues.values()].sort((a, b) => (a.league.order ?? 1000) - (b.league.order ?? 1000) || b.count - a.count).slice(0, 10),
    }
}

export default function HomePage() {
    const favorites = useFavoriteGames()
    const recent = useRecentGames()
    const sports = useHomeSports()

    const topRaw = useGameList({ ids: CURATED_TOP_IDS.join(',') })
    const topOrdered = useMemo(() => {
        const byId = new Map(topRaw.items.map((g) => [g.id, g]))
        return CURATED_TOP_IDS.map((id) => byId.get(id)).filter(Boolean)
    }, [topRaw.items])
    const topList = useMemo(() => ({ ...topRaw, items: topOrdered, total: topOrdered.length || null }), [topRaw, topOrdered])

    const pgSoftGames = useGameList({ provider: 'pg-soft', sort: 'featured', limit: 16 })
    const crashRaw = useGameList({ category: 'crash', sort: 'featured', limit: 24 })
    const crashGames = useMemo(() => {
        const items = crashRaw.items
        if (!items.length) return crashRaw
        const primary = []
        const variants = []
        for (const game of items) {
            if (/^aviator\s+/i.test(game.name)) variants.push(game)
            else primary.push(game)
        }
        return { ...crashRaw, items: [...primary, ...variants].slice(0, 16) }
    }, [crashRaw])
    const pragmaticGames = useGameList({ provider: 'pragmatic-play', sort: 'featured', limit: 16 })
    const slotsGames = useGameList({ category: 'slots', sort: 'featured', limit: 16 })

    const favoriteIds = favorites.ids.filter((id) => id.includes(':')).slice(0, 8)
    const recentIds = recent.items.map((item) => item.id).filter((id) => id.includes(':')).slice(0, 8)
    const favoriteCatalog = useGameList({ ids: favoriteIds.join(','), skip: favoriteIds.length === 0 })
    const recentCatalog = useGameList({ ids: recentIds.join(','), skip: recentIds.length === 0 })

    return (
        <div className="page home">
            <div className="page__inner">
                <HighlightsTicker games={topOrdered} />

                <HeroCarousel />

                <GameCarouselRow
                    id="home-most-played"
                    icon={Flame}
                    iconTone="gold"
                    title={t('home.rows.mostPlayed')}
                    hint={t('home.rows.mostPlayedHint')}
                    list={topList}
                    seeAllTo="/cassino/jogos"
                    hot
                />

                <GameCarouselRow
                    id="home-pg-soft"
                    icon={Crown}
                    iconTone="emerald"
                    title={t('home.rows.pgSoft')}
                    hint={t('home.rows.pgSoftHint')}
                    list={pgSoftGames}
                    seeAllTo="/cassino/provedores/pg-soft"
                />

                <GameCarouselRow
                    id="home-crash-games"
                    icon={Zap}
                    iconTone="cyan"
                    title={t('home.rows.crash')}
                    hint={t('home.rows.crashHint')}
                    list={crashGames}
                    seeAllTo="/cassino/jogos?categoria=crash"
                />

                <GameCarouselRow
                    id="home-pragmatic"
                    icon={Sparkles}
                    iconTone="gold"
                    title={t('home.rows.pragmatic')}
                    hint={t('home.rows.pragmaticHint')}
                    list={pragmaticGames}
                    seeAllTo="/cassino/provedores/pragmatic-play"
                />

                <GameCarouselRow
                    id="home-slots"
                    icon={Dices}
                    iconTone="emerald"
                    title={t('home.rows.slots')}
                    hint={t('home.rows.slotsHint')}
                    list={slotsGames}
                    seeAllTo="/cassino/jogos?categoria=slots"
                />

                <TopProviders />

                <Section id="home-live" title={t('home.liveFootball')} link={{ to: '/sports?tab=live', label: t('common.seeAll') }}>
                    <MatchList query={sports.live} matches={sports.liveMatches} empty={t('home.liveEmpty')} />
                </Section>

                <Section id="home-upcoming" title={t('home.upcoming')} link={{ to: '/sports', label: t('common.seeAll') }}>
                    <MatchList query={sports.day} matches={sports.upcoming} empty={t('home.upcomingEmpty')} />
                </Section>

                <Section id="home-leagues" title={t('home.leagues')}>
                    {sports.day.error && !sports.day.data ? <Hint>{t('home.sportsUnavailable')}</Hint>
                        : !sports.day.data ? <Hint>{t('common.loading')}</Hint>
                            : sports.leagues.length === 0 ? <Hint>{t('home.leaguesEmpty')}</Hint> : (
                                <ul className="home-leagues">
                                    {sports.leagues.map(({ league, count }) => (
                                        <li key={league.id}>
                                            <Link to={`/sports?league=${encodeURIComponent(league.id)}`}>
                                                {league.logo ? <img src={league.logo} alt="" width="20" height="20" loading="lazy" /> : <Trophy size={18} aria-hidden="true" />}
                                                <span>{league.name}</span>
                                                <small>{formatNumber(count)}</small>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                </Section>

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

                <Section id="home-results" title={t('home.results')} link={{ to: '/sports?tab=results', label: t('common.seeAll') }}>
                    <MatchList query={sports.day} matches={sports.results} empty={t('home.resultsEmpty')} />
                </Section>
            </div>
            <SiteFooter />
        </div>
    )
}
