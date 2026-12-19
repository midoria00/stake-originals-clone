import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../account/AuthContext'
import './sports.css'

const WIDGET_ORIGIN = 'https://api.gamescentral.online'
export const CENTRAL_SPORTS_WIDGET_URL = `${WIDGET_ORIGIN}/sportsbook-widget.html?api=${encodeURIComponent(WIDGET_ORIGIN)}`
const WIDGET_KEYS = ['all', 'live']
const WIDGET_URLS = {
    all: CENTRAL_SPORTS_WIDGET_URL,
    live: `${CENTRAL_SPORTS_WIDGET_URL}&live=1`,
}
const READY_SETTLE_MS = 900

const SportsWidgetContext = createContext(null)

function WidgetSkeleton() {
    return (
        <div className="sp-widget-skeleton" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
                <div key={i} className="sp-widget-skeleton__card">
                    <div className="sp-widget-skeleton__line sp-widget-skeleton__line--sm" />
                    <div className="sp-widget-skeleton__teams">
                        <span className="sp-widget-skeleton__dot" />
                        <span className="sp-widget-skeleton__score" />
                        <span className="sp-widget-skeleton__dot" />
                    </div>
                    <div className="sp-widget-skeleton__odds">
                        <span />
                        <span />
                        <span />
                    </div>
                </div>
            ))}
        </div>
    )
}

export function CentralSportsWidgetProvider({ children }) {
    const navigate = useNavigate()
    const { pathname } = useLocation()
    const { isAuthenticated, openAuth } = useAuth()
    const slotsRef = useRef({ all: null, live: null })
    const frameRefs = useRef({ all: null, live: null })
    const timersRef = useRef({ all: 0, live: 0 })
    const readyRef = useRef({ all: false, live: false })
    const [readyMap, setReadyMap] = useState({ all: false, live: false })

    const hideFrame = useCallback((key) => {
        const frame = frameRefs.current[key]
        if (!frame) return
        frame.style.visibility = 'hidden'
        frame.style.opacity = '0'
        frame.style.pointerEvents = 'none'
        frame.style.transform = 'translate3d(-9999px, -9999px, 0)'
        frame.style.clipPath = ''
    }, [])

    const syncFrame = useCallback((key) => {
        const frame = frameRefs.current[key]
        const slot = slotsRef.current[key]
        if (!frame) return
        if (!slot || !slot.isConnected) {
            hideFrame(key)
            return
        }
        const rect = slot.getBoundingClientRect()
        const main = document.getElementById('main')
        const mainRect = main ? main.getBoundingClientRect() : {
            top: 0,
            left: 0,
            right: window.innerWidth,
            bottom: window.innerHeight,
        }
        const clipTop = Math.max(0, mainRect.top - rect.top)
        const clipRight = Math.max(0, rect.right - mainRect.right)
        const clipBottom = Math.max(0, rect.bottom - mainRect.bottom)
        const clipLeft = Math.max(0, mainRect.left - rect.left)
        const visibleW = rect.width - clipLeft - clipRight
        const visibleH = rect.height - clipTop - clipBottom

        if (visibleW <= 1 || visibleH <= 1) {
            hideFrame(key)
            return
        }

        frame.style.width = `${Math.round(rect.width)}px`
        frame.style.height = `${Math.round(rect.height)}px`
        frame.style.transform = `translate3d(${Math.round(rect.left)}px, ${Math.round(rect.top)}px, 0)`
        frame.style.clipPath = (clipTop || clipRight || clipBottom || clipLeft)
            ? `inset(${Math.round(clipTop)}px ${Math.round(clipRight)}px ${Math.round(clipBottom)}px ${Math.round(clipLeft)}px)`
            : ''
        if (readyRef.current[key]) {
            frame.style.visibility = 'visible'
            frame.style.opacity = '1'
            frame.style.pointerEvents = 'auto'
        } else {
            frame.style.visibility = 'hidden'
            frame.style.opacity = '0'
            frame.style.pointerEvents = 'none'
        }
    }, [hideFrame])

    const syncAll = useCallback(() => {
        for (const key of WIDGET_KEYS) syncFrame(key)
    }, [syncFrame])

    const markLoaded = useCallback((key) => {
        if (readyRef.current[key]) {
            syncFrame(key)
            return
        }
        clearTimeout(timersRef.current[key])
        timersRef.current[key] = window.setTimeout(() => {
            readyRef.current[key] = true
            setReadyMap((current) => (current[key] ? current : { ...current, [key]: true }))
            syncFrame(key)
        }, READY_SETTLE_MS)
    }, [syncFrame])

    const registerSlot = useCallback((key, el) => {
        slotsRef.current[key] = el
        syncFrame(key)
    }, [syncFrame])

    const authStateRef = useRef({ pathname, isAuthenticated, openAuth })
    authStateRef.current = { pathname, isAuthenticated, openAuth }

    useEffect(() => {
        const onMessage = (event) => {
            if (event.origin !== WIDGET_ORIGIN) return
            if (event.data?.type !== 'knbet:open-sportsbook') return
            const current = authStateRef.current
            if (current.pathname === '/sports') {
                if (!current.isAuthenticated) current.openAuth('login')
                return
            }
            navigate('/sports')
        }
        window.addEventListener('message', onMessage)
        window.addEventListener('scroll', syncAll, { capture: true, passive: true })
        window.addEventListener('resize', syncAll, { passive: true })

        let raf = 0
        let ro
        const scheduleSync = () => {
            if (raf) return
            raf = requestAnimationFrame(() => {
                raf = 0
                syncAll()
            })
        }
        const main = document.getElementById('main')
        if (typeof ResizeObserver === 'function' && main) {
            ro = new ResizeObserver(scheduleSync)
            ro.observe(main)
        }
        window.addEventListener('transitionend', scheduleSync, true)

        return () => {
            window.removeEventListener('message', onMessage)
            window.removeEventListener('scroll', syncAll, { capture: true })
            window.removeEventListener('resize', syncAll)
            window.removeEventListener('transitionend', scheduleSync, true)
            if (raf) cancelAnimationFrame(raf)
            ro?.disconnect()
            for (const key of WIDGET_KEYS) clearTimeout(timersRef.current[key])
        }
    }, [navigate, syncAll])

    const value = { registerSlot, syncFrame, readyMap }

    return (
        <SportsWidgetContext.Provider value={value}>
            {children}
            <div className="sp-widget-layer" aria-hidden="false">
                {WIDGET_KEYS.map((key) => (
                    <iframe
                        key={key}
                        ref={(node) => { frameRefs.current[key] = node }}
                        src={WIDGET_URLS[key]}
                        title={key === 'live' ? 'Partidas ao vivo — Sorte no Play' : 'Jogos de esporte — Sorte no Play'}
                        className="sp-widget-frame sp-widget-layer__frame"
                        scrolling="no"
                        loading="eager"
                        referrerPolicy="no-referrer"
                        onLoad={() => markLoaded(key)}
                    />
                ))}
            </div>
        </SportsWidgetContext.Provider>
    )
}

export function CentralSportsWidget({ title = 'Partidas ao vivo — Sorte no Play', height = 186, liveOnly = false, className = '' }) {
    const ctx = useContext(SportsWidgetContext)
    const slotRef = useRef(null)
    const key = liveOnly ? 'live' : 'all'
    const ready = ctx?.readyMap?.[key] ?? false

    useLayoutEffect(() => {
        if (!ctx) return undefined
        const el = slotRef.current
        ctx.registerSlot(key, el)
        let ro
        if (typeof ResizeObserver === 'function' && el) {
            ro = new ResizeObserver(() => ctx.syncFrame(key))
            ro.observe(el)
        }
        return () => {
            ro?.disconnect()
            ctx.registerSlot(key, null)
        }
    }, [ctx, key])

    if (!ctx) {
        return (
            <div className={`sp-widget-shell ${className}`.trim()}>
                <iframe
                    src={WIDGET_URLS[key]}
                    title={title}
                    className="sp-widget-frame"
                    style={{ width: '100%', height, border: 0, background: 'transparent' }}
                    scrolling="no"
                    loading="eager"
                    referrerPolicy="no-referrer"
                />
            </div>
        )
    }

    return (
        <div className={`sp-widget-shell ${className}`.trim()}>
            <div
                ref={slotRef}
                className="sp-widget-slot"
                style={{ width: '100%', height }}
                data-widget-ready={ready ? 'true' : 'false'}
            >
                {!ready && <WidgetSkeleton />}
            </div>
        </div>
    )
}
