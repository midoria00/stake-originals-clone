import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { t } from '../i18n'
import './PromoBanners.css'

export function BannerBrand({ showAge = true }) {
    return (
        <span className="bbanner-brand">
            <img className="bbanner-brand__mark" src="/icons/logo-bird.avif?v=bird" width={22} height={22} alt="" />
            <span>{t('common.brand')}</span>
            {showAge && <span className="bbanner-age">+18</span>}
        </span>
    )
}

export function PairedBannerCta({ to, onClick, label }) {
    const content = (
        <>
            <span className="bbanner-cta__pill">{label}</span>
            <span className="bbanner-cta__circle" aria-hidden="true">
                <ArrowUpRight size={19} strokeWidth={2.5} />
            </span>
        </>
    )
    if (onClick && !to) {
        return (
            <button type="button" className="bbanner-cta" onClick={onClick}>
                {content}
            </button>
        )
    }
    return (
        <Link className="bbanner-cta" to={to}>
            {content}
        </Link>
    )
}

export function BehanceBanner({
    as = 'section',
    headingLevel = 'h2',
    headingId,
    compact = false,
    showBrand = true,
    showAge = true,
    showComplianceBar = false,
    accentTone = 'lime',
    tag,
    titleWhite,
    titleLime,
    body,
    primaryCta,
    secondaryCta,
    desktopImage,
    mobileImage,
    imageWidth = 3840,
    imageHeight = 2160,
    eager = false,
    className = '',
    ariaLabel,
}) {
    const Root = as
    const Heading = headingLevel
    const accentClass = accentTone === 'gold' ? 'bbanner__title-gold' : 'bbanner__title-lime'
    return (
        <Root
            className={`bbanner${compact ? ' bbanner--compact' : ''}${showComplianceBar ? ' bbanner--with-bar' : ''} ${className}`.trim()}
            aria-labelledby={headingId}
            aria-label={headingId ? undefined : ariaLabel}
        >
            <div className="bbanner__media" aria-hidden="true">
                <picture className="bbanner__picture">
                    {mobileImage && <source media="(max-width: 768px)" srcSet={mobileImage} width={1440} height={1168} />}
                    <img
                        className="bbanner__img"
                        src={desktopImage}
                        alt=""
                        width={imageWidth}
                        height={imageHeight}
                        loading={eager ? 'eager' : 'lazy'}
                        decoding="async"
                        fetchpriority={eager ? 'high' : undefined}
                    />
                </picture>
            </div>
            <div className="bbanner__content">
                {(showBrand || tag) && (
                    <div className="bbanner__eyebrow">
                        {showBrand && <BannerBrand showAge={showAge} />}
                        {tag && <span className="bbanner-pill-tag">{tag}</span>}
                    </div>
                )}
                <Heading id={headingId} className="bbanner__title">
                    {titleWhite && <span className="bbanner__title-white">{titleWhite}</span>}
                    {titleLime && <span className={accentClass}>{titleLime}</span>}
                </Heading>
                {body && <p className="bbanner__body">{body}</p>}
                {(primaryCta || secondaryCta) && (
                    <div className="bbanner-actions">
                        {primaryCta && (
                            <PairedBannerCta
                                to={primaryCta.to}
                                onClick={primaryCta.onClick}
                                label={primaryCta.label}
                            />
                        )}
                        {secondaryCta && (
                            secondaryCta.to ? (
                                <Link className="bbanner-secondary" to={secondaryCta.to}>
                                    {secondaryCta.icon}
                                    <span>{secondaryCta.label}</span>
                                </Link>
                            ) : (
                                <button type="button" className="bbanner-secondary" onClick={secondaryCta.onClick}>
                                    {secondaryCta.icon}
                                    <span>{secondaryCta.label}</span>
                                </button>
                            )
                        )}
                    </div>
                )}
            </div>
            {showComplianceBar && (
                <div className="bbanner__bar" aria-hidden="true">
                    <span className="bbanner__bar-age">+18</span>
                    <span className="bbanner__bar-sep">|</span>
                    <span>Entretenimento consciente</span>
                    <span className="bbanner__bar-sep">|</span>
                    <span>Proibido para menores de 18 anos</span>
                </div>
            )}
        </Root>
    )
}

export function BehanceHeroCarousel({ slides, label }) {
    const trackRef = useRef(null)
    const pendingRef = useRef(null)
    const settledIndexRef = useRef(0)
    const hasInteractedRef = useRef(false)
    const regionId = useId()
    const [activeIndex, setActiveIndex] = useState(0)
    const [statusText, setStatusText] = useState('')
    const count = slides.length

    const nearestIndex = useCallback(() => {
        const track = trackRef.current
        if (!track || track.children.length === 0) return 0
        const currentLeft = track.scrollLeft
        let best = 0
        let bestDist = Infinity
        for (let i = 0; i < track.children.length; i += 1) {
            const dist = Math.abs(track.children[i].offsetLeft - currentLeft)
            if (dist < bestDist) {
                bestDist = dist
                best = i
            }
        }
        return best
    }, [])

    const announceSlide = useCallback((idx) => {
        if (!hasInteractedRef.current) return
        setStatusText(t('home.carousel.slideOf', { index: idx + 1, total: count }))
    }, [count])

    const scrollToSlide = useCallback((idx) => {
        const track = trackRef.current
        if (!track) return
        const target = ((idx % count) + count) % count
        const targetSlide = track.children[target]
        if (!targetSlide) return
        hasInteractedRef.current = true
        pendingRef.current = target
        setActiveIndex(target)
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        track.scrollTo({
            left: targetSlide.offsetLeft,
            behavior: prefersReduced ? 'instant' : 'smooth',
        })
        if (prefersReduced) {
            pendingRef.current = null
            if (settledIndexRef.current !== target) {
                settledIndexRef.current = target
                announceSlide(target)
            }
        }
    }, [announceSlide, count])

    useEffect(() => {
        const track = trackRef.current
        if (!track) return undefined

        let raf = 0
        let settleTimer = 0
        const supportsScrollEnd = 'onscrollend' in window

        const onSettle = () => {
            const idx = nearestIndex()
            pendingRef.current = null
            setActiveIndex(idx)
            if (settledIndexRef.current !== idx) {
                settledIndexRef.current = idx
                announceSlide(idx)
            }
        }

        const onScroll = () => {
            if (pendingRef.current === null && !raf) {
                raf = requestAnimationFrame(() => {
                    raf = 0
                    const idx = nearestIndex()
                    setActiveIndex((current) => (current === idx ? current : idx))
                })
            }
            if (!supportsScrollEnd) {
                hasInteractedRef.current = true
                clearTimeout(settleTimer)
                settleTimer = setTimeout(onSettle, 140)
            }
        }

        const onScrollEnd = () => {
            hasInteractedRef.current = true
            onSettle()
        }

        track.addEventListener('scroll', onScroll, { passive: true })
        if (supportsScrollEnd) track.addEventListener('scrollend', onScrollEnd, { passive: true })
        return () => {
            if (raf) cancelAnimationFrame(raf)
            clearTimeout(settleTimer)
            track.removeEventListener('scroll', onScroll)
            if (supportsScrollEnd) track.removeEventListener('scrollend', onScrollEnd)
        }
    }, [announceSlide, nearestIndex])

    const handleStep = (delta) => {
        const base = pendingRef.current !== null ? pendingRef.current : nearestIndex()
        scrollToSlide(base + delta)
    }

    return (
        <section
            id={regionId}
            className="bhero-carousel"
            aria-roledescription="carousel"
            aria-label={label}
        >
            {count > 1 && (
                <div className="bhero-carousel__controls">
                    <button
                        type="button"
                        className="bhero-carousel__arrow"
                        aria-label={t('home.carousel.previous')}
                        onClick={() => handleStep(-1)}
                    >
                        <ChevronLeft size={20} aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        className="bhero-carousel__arrow"
                        aria-label={t('home.carousel.next')}
                        onClick={() => handleStep(1)}
                    >
                        <ChevronRight size={20} aria-hidden="true" />
                    </button>
                </div>
            )}

            <div
                ref={trackRef}
                className="bhero-carousel__track"
                tabIndex={0}
                role="group"
                aria-label={label}
            >
                {slides.map((slide, index) => (
                    <div
                        key={slide.id}
                        className="bhero-carousel__slide"
                        role="group"
                        aria-roledescription="slide"
                        aria-label={t('home.carousel.slideOf', { index: index + 1, total: count })}
                    >
                        <BehanceBanner
                            as="div"
                            headingLevel={index === 0 ? 'h1' : 'h2'}
                            headingId={index === 0 ? 'home-title' : undefined}
                            tag={slide.tag}
                            titleWhite={slide.titleWhite}
                            titleLime={slide.titleLime}
                            accentTone={slide.accentTone}
                            showComplianceBar={slide.showComplianceBar ?? true}
                            body={slide.body}
                            primaryCta={slide.primaryCta}
                            secondaryCta={slide.secondaryCta}
                            desktopImage={slide.desktopImage}
                            mobileImage={slide.mobileImage}
                            eager={index === 0}
                        />
                    </div>
                ))}
            </div>

            <p className="visually-hidden" role="status" aria-live="polite">
                {statusText}
            </p>

            {count > 1 && (
                <nav className="bhero-carousel__markers" aria-label={t('home.carousel.choose')}>
                    {slides.map((slide, index) => (
                        <button
                            key={slide.id}
                            type="button"
                            className="bhero-carousel__dot"
                            aria-label={t('home.carousel.goToSlide', { index: index + 1 })}
                            aria-current={activeIndex === index ? 'true' : undefined}
                            onClick={() => scrollToSlide(index)}
                        />
                    ))}
                </nav>
            )}
        </section>
    )
}

export function BehancePromoCard({ to, eyebrow, titleWhite, titleLime, body, cta, image, badge }) {
    return (
        <Link to={to} className="bpromo-link">
            <article className="bpromo-card">
                <img
                    className="bpromo-card__img"
                    src={image}
                    width={1624}
                    height={2160}
                    alt=""
                    loading="lazy"
                    decoding="async"
                />
                <div className="bpromo-card__top">
                    {badge ? (
                        <span className="bbanner-pill-tag">{badge}</span>
                    ) : eyebrow ? (
                        <p className="bpromo-card__eyebrow">{eyebrow}</p>
                    ) : null}
                    <h3 className="bpromo-card__title">
                        <span className="bpromo-card__title-white">{titleWhite}</span>
                        <span className="bpromo-card__title-lime">{titleLime}</span>
                    </h3>
                    {body && <p className="bpromo-card__body">{body}</p>}
                    {cta && (
                        <span className="bpromo-card__cta">
                            {cta}
                            <ArrowUpRight size={13} strokeWidth={2.8} aria-hidden="true" />
                        </span>
                    )}
                </div>
                <div className="bpromo-card__footer">
                    <BannerBrand showAge />
                </div>
            </article>
        </Link>
    )
}

export function BehancePromoGrid({ items }) {
    return (
        <div className="bpromo-grid">
            {items.map((item) => (
                <BehancePromoCard key={item.id} {...item} />
            ))}
        </div>
    )
}

export function BehanceDualBanners({ items }) {
    return (
        <div className="bdual-grid">
            {items.map((item) => (
                <Link key={item.id} to={item.to} className="bdual-card">
                    <img
                        className="bdual-card__img"
                        src={item.image}
                        width={3840}
                        height={2160}
                        alt=""
                        loading="lazy"
                        decoding="async"
                    />
                    <div className="bdual-card__copy">
                        {item.eyebrow && <span className="bdual-card__eyebrow">{item.eyebrow}</span>}
                        <h3 className="bdual-card__title">
                            <span className="bbanner__title-white">{item.titleWhite}</span>
                            <span className={item.accentTone === 'gold' ? 'bbanner__title-gold' : 'bbanner__title-lime'}>
                                {item.titleAccent}
                            </span>
                        </h3>
                        {item.cta && (
                            <span className="bdual-card__cta">
                                {item.cta}
                                <ArrowUpRight size={14} strokeWidth={2.6} aria-hidden="true" />
                            </span>
                        )}
                    </div>
                </Link>
            ))}
        </div>
    )
}
