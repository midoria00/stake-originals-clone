import { useEffect, useRef, useState } from 'react'
import { Maximize, Minimize, RefreshCw, TriangleAlert } from 'lucide-react'
import { fetchSportsbookLaunch } from '../casino/api'
import SiteFooter from '../components/SiteFooter'
import { FootballIcon } from '../components/icons'
import { t } from '../i18n'

export default function SportsHome() {
    const [sbState, setSbState] = useState({ loading: true, url: null, error: null })
    const [reloadKey, setReloadKey] = useState(0)
    const [fullscreen, setFullscreen] = useState(false)
    const stageRef = useRef(null)

    useEffect(() => {
        const controller = new AbortController()
        setSbState({ loading: true, url: null, error: null })
        fetchSportsbookLaunch(controller.signal).then((res) => {
            if (controller.signal.aborted) return
            if (res.available && res.url) setSbState({ loading: false, url: res.url, error: null })
            else setSbState({ loading: false, url: null, error: t('sports.sportsbookUnavailable') })
        }, (err) => {
            if (!controller.signal.aborted) setSbState({ loading: false, url: null, error: err.message })
        })
        return () => controller.abort()
    }, [reloadKey])

    useEffect(() => {
        const onChange = () => setFullscreen(document.fullscreenElement === stageRef.current)
        document.addEventListener('fullscreenchange', onChange)
        return () => document.removeEventListener('fullscreenchange', onChange)
    }, [])

    const toggleFullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : stageRef.current?.requestFullscreen?.())

    return (
        <div className="page sp-live-page">
            <div className="sp-live-inner">
                <header className="sp-live-bar">
                    <div className="sp-live-bar__left">
                        <span className="sp-live-bar__icon" aria-hidden="true"><FootballIcon size={18} /></span>
                        <div>
                            <h1>{t('sports.liveHeading')}</h1>
                            <p>{t('sports.liveSubtitle')}</p>
                        </div>
                        <span className="sp-live-pill">
                            <span className="sp-live-dot" aria-hidden="true" />
                            {t('sports.liveBadge')}
                        </span>
                    </div>
                    <div className="sp-live-bar__actions">
                        <button
                            type="button"
                            className="button button--ghost button--small"
                            onClick={() => setReloadKey((k) => k + 1)}
                            disabled={sbState.loading}
                        >
                            <RefreshCw size={15} aria-hidden="true" />
                            <span>{t('sports.reloadSportsbook')}</span>
                        </button>
                        {sbState.url && (
                            <button type="button" className="button button--primary button--small" onClick={toggleFullscreen}>
                                {fullscreen ? <Minimize size={15} aria-hidden="true" /> : <Maximize size={15} aria-hidden="true" />}
                                <span>{t(fullscreen ? 'casino.game.exitFullscreen' : 'casino.game.fullscreen')}</span>
                            </button>
                        )}
                    </div>
                </header>

                <section className="sp-api-stage sp-api-stage--full" ref={stageRef} aria-label={t('sports.sportsbookFrameTitle')}>
                    {sbState.loading && (
                        <div className="sp-api-stage__state" role="status">
                            <span className="skeleton skeleton--hero" />
                            <p className="sp-muted">{t('sports.loadingSportsbook')}</p>
                        </div>
                    )}
                    {sbState.error && !sbState.loading && (
                        <div className="state-panel state-panel--error" role="alert">
                            <TriangleAlert size={28} aria-hidden="true" />
                            <p>{sbState.error}</p>
                            <button type="button" className="button button--primary" onClick={() => setReloadKey((k) => k + 1)}>
                                {t('common.retry')}
                            </button>
                        </div>
                    )}
                    {sbState.url && !sbState.loading && (
                        <iframe
                            key={reloadKey}
                            src={sbState.url}
                            title={t('sports.sportsbookFrameTitle')}
                            allow="fullscreen; autoplay"
                            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
                            referrerPolicy="no-referrer"
                        />
                    )}
                </section>
            </div>
            <SiteFooter />
        </div>
    )
}
