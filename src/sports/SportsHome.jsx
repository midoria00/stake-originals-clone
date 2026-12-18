import { useEffect, useState } from 'react'
import { useAuth } from '../account/AuthContext'
import { TriangleAlert } from 'lucide-react'
import { fetchSportsbookLaunch } from '../casino/api'
import SiteFooter from '../components/SiteFooter'
import { FootballIcon } from '../components/icons'
import { t } from '../i18n'

export default function SportsHome() {
    const [sbState, setSbState] = useState({ loading: true, url: null, error: null })
    const [reloadKey, setReloadKey] = useState(0)
    const { status: authStatus, me, openAuth } = useAuth()
    const userId = me?.user?.id
    const signInRequired = authStatus === 'guest' || sbState.reason === 'sign_in_required'

    useEffect(() => {
        if (!userId) return
        const controller = new AbortController()
        setSbState({ loading: true, url: null, error: null })
        fetchSportsbookLaunch(controller.signal).then((res) => {
            if (controller.signal.aborted) return
            if (res.available && res.url) setSbState({ loading: false, url: res.url, error: null })
            else setSbState({
                loading: false, url: null, reason: res.reason,
                error: res.reason === 'account_unavailable' ? t('casino.game.reasons.account_unavailable') : t('sports.sportsbookUnavailable'),
            })
        }, (err) => {
            if (!controller.signal.aborted) setSbState({ loading: false, url: null, error: err.message })
        })
        return () => controller.abort()
    }, [reloadKey, userId])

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
                </header>

                <section className="sp-api-stage" aria-label={t('sports.sportsbookFrameTitle')}>
                    {(authStatus === 'loading' || (userId && sbState.loading)) && (
                        <div className="sp-api-stage__state" role="status">
                            <span className="skeleton skeleton--hero" />
                            <p className="sp-muted">{t('sports.loadingSportsbook')}</p>
                        </div>
                    )}
                    {signInRequired && (
                        <div className="state-panel">
                            <p>{t('sports.signInRequired')}</p>
                            <button type="button" className="button button--primary" onClick={() => openAuth('login')}>{t('account.signIn')}</button>
                        </div>
                    )}
                    {authStatus === 'disabled' && (
                        <div className="state-panel"><p>{t('casino.game.reasons.account_unavailable')}</p></div>
                    )}
                    {userId && sbState.error && !sbState.loading && !signInRequired && (
                        <div className="state-panel state-panel--error" role="alert">
                            <TriangleAlert size={28} aria-hidden="true" />
                            <p>{sbState.error}</p>
                            <button type="button" className="button button--primary" onClick={() => setReloadKey((k) => k + 1)}>
                                {t('common.retry')}
                            </button>
                        </div>
                    )}
                    {userId && sbState.url && !sbState.loading && (
                        <iframe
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
