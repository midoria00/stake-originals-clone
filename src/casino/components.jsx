import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Flame, Play, Plus, Star } from 'lucide-react'
import { getProvider } from '../../server/casino/providers.js'
import { t } from '../i18n'
import { formatNumber } from '../i18n/format'
import { useFavoriteGames } from '../lib/storage'
import { PAGE } from './api'
import '../components/GameCard.css'
import './casino.css'

// Provider cards show the name in 123bet's own type, never a provider logo: no provider grants
// third parties a licence for its brand assets (docs/casino-providers-research.md).
export function providerStatusText(row) {
    if (!row) return t('casino.status.loading')
    if (row.status.executable) return t('casino.status.executable', { count: row.executableGames })
    if (row.status.integrated) return t('casino.status.integrated')
    return t('casino.status.pending')
}

export function ProviderCard({ provider, row }) {
    return (
        <Link to={`/cassino/provedores/${provider.id}`} className="provider-card" style={{ '--provider-hue': providerHue(provider.id) }}>
            <span className="provider-card__monogram" aria-hidden="true">{initials(provider.name)}</span>
            <span className="provider-card__name">{provider.name}</span>
            <span className={`provider-card__status${row?.status.executable ? ' is-on' : ''}`}>{providerStatusText(row)}</span>
        </Link>
    )
}

// `rows` are server statuses keyed by id; until they arrive the cards still render from the registry.
export function ProviderGrid({ providers, rows }) {
    return (
        <div className="provider-grid-wrap">
            <ul className="provider-grid">
                {providers.map((provider) => (
                    <li key={provider.id}><ProviderCard provider={provider} row={rows?.get(provider.id)} /></li>
                ))}
            </ul>
        </div>
    )
}

const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => [...word][0]).join('').toUpperCase()

// Cards without an authorized cover get a tinted panel with the initials: clearly a placeholder,
// never a picture presented as the game's art. The tint only separates providers at a glance.
const PROVIDER_HUES = { 'pg-soft': 16, 'pragmatic-play': 38, 'hacksaw-gaming': 196, bgaming: 268, 'booming-games': 330, habanero: 148, 'tada-gaming': 52, '123bet': 210 }
const providerHue = (provider) => PROVIDER_HUES[provider] ?? [...provider].reduce((hue, char) => (hue * 31 + char.charCodeAt(0)) % 360, 7)

function ArtFallback({ game }) {
    return (
        <span className="catalog-art-fallback" style={{ '--art-hue': providerHue(game.provider) }} data-art="fallback" aria-hidden="true">
            <span className="catalog-art-fallback__initials">{initials(game.name)}</span>
        </span>
    )
}

// Authorized cover (AVIF/WebP when offered), lazy and with a fixed box so nothing shifts while it
// loads; a broken or missing file falls back to the placeholder.
export function GameArt({ game, eager = false }) {
    const [failed, setFailed] = useState(false)
    const image = game.image
    if (!image?.src || failed) return <ArtFallback game={game} />
    return (
        <picture data-art="cover">
            {image.avif && <source srcSet={image.avif} type="image/avif" />}
            {image.webp && <source srcSet={image.webp} type="image/webp" />}
            <img
                src={image.src}
                alt=""
                width={image.width ?? 320}
                height={image.height ?? 400}
                loading={eager ? 'eager' : 'lazy'}
                decoding="async"
                fetchpriority={eager ? 'high' : undefined}
                onError={() => setFailed(true)}
            />
        </picture>
    )
}

export function gameHref(game) {
    return game.internalPath ?? `/cassino/jogo/${encodeURIComponent(game.id)}`
}

// In-house favourites keep their short ids ("crash") so existing favourites still work.
export const favoriteId = (game) => (game.provider === '123bet' && game.demo.mode !== 'free-play' ? game.externalId : game.id)

// Memoized poster 3:4 full-bleed card: artwork fills the frame cleanly, with a subtle bottom
// gradient for title/provider and a hover play CTA so nothing clutters the game cover.
export const CatalogGameCard = memo(function CatalogGameCard({ game, favorite, onToggleFavorite, meta, hot = false }) {
    const providerName = getProvider(game.provider)?.name ?? game.provider
    const unavailable = game.availability === 'unavailable'
    return (
        <article className={`catalog-card${unavailable ? ' is-unavailable' : ''}`}>
            <Link to={gameHref(game)} className="catalog-card__link">
                <span className="catalog-card__art">
                    <GameArt game={game} />
                    <span className="catalog-card__hover" aria-hidden="true">
                        <span className="catalog-card__play">
                            <Play size={14} fill="currentColor" />
                            <span>{t('casino.demoBadge')}</span>
                        </span>
                    </span>
                    <span className="catalog-card__footer">
                        <span className="catalog-card__name" title={game.name}>{game.name}</span>
                        <span className="catalog-card__meta">{meta ?? providerName}</span>
                    </span>
                </span>
            </Link>
            {hot && !unavailable && (
                <span className="catalog-card__hot" aria-hidden="true">
                    <Flame size={11} fill="currentColor" />
                    <span>{t('home.hotBadge')}</span>
                </span>
            )}
            {unavailable && <span className="catalog-card__badge is-muted">{t('casino.unavailableBadge')}</span>}
            <button
                type="button"
                className={`game-card__fav catalog-card__fav${favorite ? ' is-on' : ''}`}
                aria-pressed={favorite}
                aria-label={`${favorite ? t('common.unfavorite') : t('common.favorite')}: ${game.name}`}
                title={favorite ? t('common.unfavorite') : t('common.favorite')}
                onClick={() => onToggleFavorite(favoriteId(game))}
            >
                <Star size={14} aria-hidden="true" fill={favorite ? 'currentColor' : 'none'} />
            </button>
        </article>
    )
})

// Same structure and box as a poster card, so swapping skeletons for cards causes zero shift.
function CardSkeleton() {
    return (
        <span className="catalog-card catalog-card--skeleton" aria-hidden="true">
            <span className="catalog-card__link">
                <span className="catalog-card__art skeleton" />
            </span>
        </span>
    )
}

// Horizontal poster carousel row with native scroll-snap, prev/next arrows, count, and "see all".
export function GameCarouselRow({ id, icon: Icon, iconTone = 'emerald', title, hint, list, seeAllTo, totalOverride, hot = false }) {
    const favorites = useFavoriteGames()
    const favoriteIds = useMemo(() => new Set(favorites.ids), [favorites.ids])
    const trackRef = useRef(null)
    const prevRef = useRef(null)
    const nextRef = useRef(null)
    const [canPrev, setCanPrev] = useState(false)
    const [canNext, setCanNext] = useState(true)

    const syncButtons = useCallback(() => {
        const track = trackRef.current
        if (!track) return
        const prev = track.scrollLeft > 8
        const next = track.scrollLeft + track.clientWidth < track.scrollWidth - 8
        setCanPrev(prev)
        setCanNext(next)
        // Redirect focus to the opposite button if the currently focused arrow becomes disabled.
        if (!prev && document.activeElement === prevRef.current && next) nextRef.current?.focus()
        if (!next && document.activeElement === nextRef.current && prev) prevRef.current?.focus()
    }, [])

    useEffect(() => {
        const track = trackRef.current
        if (!track) return undefined
        syncButtons()
        let raf = 0
        const onScroll = () => {
            if (raf) return
            raf = requestAnimationFrame(() => {
                raf = 0
                syncButtons()
            })
        }
        track.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('resize', syncButtons, { passive: true })
        return () => {
            if (raf) cancelAnimationFrame(raf)
            track.removeEventListener('scroll', onScroll)
            window.removeEventListener('resize', syncButtons)
        }
    }, [syncButtons, list.items.length])

    const scrollByStep = (direction) => {
        const track = trackRef.current
        if (!track) return
        const step = Math.max(240, Math.round(track.clientWidth * 0.78))
        track.scrollBy({ left: direction * step })
    }

    if (!list.loading && !list.items.length) return null
    const count = totalOverride ?? list.total ?? (list.items.length || null)

    return (
        <section className="game-row" aria-labelledby={id}>
            <div className="game-row__head">
                <div className="game-row__title-wrap">
                    {Icon && (
                        <span className={`game-row__icon game-row__icon--${iconTone}`} aria-hidden="true">
                            <Icon size={17} />
                        </span>
                    )}
                    <div>
                        <h2 id={id}>{title}</h2>
                        {hint && <p>{hint}</p>}
                    </div>
                </div>
                <div className="game-row__controls">
                    {count !== null && <span className="game-row__count">{t('home.carousel.gamesCount', { count: formatNumber(count) })}</span>}
                    <button
                        ref={prevRef}
                        type="button"
                        className="game-row__arrow"
                        aria-label={`${t('home.carousel.scrollLeft')}: ${title}`}
                        disabled={!canPrev}
                        onClick={() => scrollByStep(-1)}
                    >
                        <ChevronLeft size={16} aria-hidden="true" />
                    </button>
                    <button
                        ref={nextRef}
                        type="button"
                        className="game-row__arrow"
                        aria-label={`${t('home.carousel.scrollRight')}: ${title}`}
                        disabled={!canNext}
                        onClick={() => scrollByStep(1)}
                    >
                        <ChevronRight size={16} aria-hidden="true" />
                    </button>
                    {seeAllTo && (
                        <Link to={seeAllTo} className="game-row__more" aria-label={`${t('common.seeAll')}: ${title}`} title={t('common.seeAll')}>
                            <Plus size={16} aria-hidden="true" />
                        </Link>
                    )}
                </div>
            </div>
            <div ref={trackRef} className="game-carousel__track" aria-busy={list.loading}>
                {list.items.map((game) => (
                    <div key={game.id} className="game-carousel__item">
                        <CatalogGameCard
                            game={game}
                            favorite={favoriteIds.has(favoriteId(game))}
                            onToggleFavorite={favorites.toggle}
                            hot={hot}
                        />
                    </div>
                ))}
                {list.loading && !list.items.length && Array.from({ length: 8 }, (_, index) => (
                    <div key={`s${index}`} className="game-carousel__item"><CardSkeleton /></div>
                ))}
            </div>
        </section>
    )
}

function Sentinel({ onVisible, active }) {
    const ref = useRef(null)
    useEffect(() => {
        if (!active || !ref.current || typeof IntersectionObserver === 'undefined') return undefined
        const observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && onVisible(), { rootMargin: '600px 0px' })
        observer.observe(ref.current)
        return () => observer.disconnect()
    }, [onVisible, active])
    return <div ref={ref} className="catalog-sentinel" aria-hidden="true" />
}

// While a page loads, reserve exactly the cards it will bring (the total is known after the first
// page), so the arriving cards replace skeletons one for one and nothing below them jumps.
const pendingCards = (list) => {
    if (!list.loading) return 0
    if (list.total === null || !list.items.length) return 8
    return Math.max(0, Math.min(PAGE, list.total - list.items.length))
}

// Paged grid: skeletons on the first page, then automatic loading near the end plus a manual button.
// `metaFor(game)` replaces the provider line (e.g. "opened at" on Recentes).
export function CatalogGrid({ list, emptyText, metaFor }) {
    const favorites = useFavoriteGames()
    const favoriteIds = useMemo(() => new Set(favorites.ids), [favorites.ids])
    if (list.error && !list.items.length) {
        return (
            <div className="state-panel state-panel--error" role="alert">
                <p>{list.error.message}</p>
                <button type="button" className="button button--primary" onClick={list.reload}>{t('common.retry')}</button>
            </div>
        )
    }
    if (!list.loading && !list.items.length) return <div className="empty-state"><p>{emptyText}</p></div>
    return (
        <>
            <div className="catalog-grid" aria-busy={list.loading}>
                {list.items.map((game) => (
                    <CatalogGameCard key={game.id} game={game} favorite={favoriteIds.has(favoriteId(game))} onToggleFavorite={favorites.toggle} meta={metaFor?.(game)} />
                ))}
                {Array.from({ length: pendingCards(list) }, (_, index) => <CardSkeleton key={`s${index}`} />)}
            </div>
            {/* Hidden while a page loads: the reserved skeletons take its place, so the button is not
                pushed down in view (a layout shift); it comes back after the cards. */}
            {list.hasMore && !list.loading && (
                <div className="catalog-more">
                    <Sentinel onVisible={list.loadMore} active />
                    <button type="button" className="button button--ghost" onClick={list.loadMore}>{t('casino.loadMore')}</button>
                </div>
            )}
            {list.loading && list.items.length > 0 && <p className="visually-hidden" role="status">{t('casino.loadingMore')}</p>}
            {list.error && list.items.length > 0 && <p className="form-error" role="alert">{list.error.message}</p>}
        </>
    )
}

// Honest counts from the server: registered, integrated and with an executable demo.
export function TotalsLine({ state }) {
    const { data, error } = state
    return (
        <p className="catalog-summary" aria-live="polite">
            {data ? t('casino.totals', data.totals) : error ? t('casino.totalsError') : t('casino.totalsLoading')}
        </p>
    )
}
