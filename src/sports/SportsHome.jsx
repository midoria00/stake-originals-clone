import { useCallback, useEffect, useRef, useState } from 'react'
import { LoaderCircle, Maximize, Minimize, RefreshCw, TriangleAlert } from 'lucide-react'
import { useAuth } from '../account/AuthContext'
import { fetchSportsbookLaunch } from '../casino/api'
import { t } from '../i18n'
import { CentralSportsWidget } from './CentralSportsWidget'
import '../styles/pages.css'

const REASON_MESSAGES = {
    integration_not_configured: 'Os esportes estão temporariamente indisponíveis.',
    account_unavailable: 'A carteira está indisponível no momento. Tente novamente em instantes.',
    sportsbook_unavailable: 'Não foi possível abrir o Sportsbook agora. Tente novamente em instantes.',
    demo_not_authorized: 'Não foi possível abrir o Sportsbook agora. Tente novamente em instantes.',
}

export default function SportsHome() {
    const { status: authStatus, me, openAuth } = useAuth()
    const userId = me?.user?.id
    const [state, setState] = useState({ status: 'idle', url: '', reason: '' })
    const [reloadKey, setReloadKey] = useState(0)
    const [fullscreen, setFullscreen] = useState(false)
    const stageRef = useRef(null)

    const loadSportsbook = useCallback((signal) => {
        if (authStatus === 'loading') return
        if (!userId) {
            const reason = authStatus === 'disabled' ? 'account_unavailable' : 'sign_in_required'
            setState({ status: 'blocked', url: '', reason })
            return
        }
        setState({ status: 'loading', url: '', reason: '' })
        fetchSportsbookLaunch(signal).then(
            (launch) => {
                if (signal?.aborted) return
                if (launch?.available && launch.kind === 'iframe' && launch.url) {
                    setState({ status: 'ready', url: launch.url, reason: '' })
                } else {
                    setState({ status: 'blocked', url: '', reason: launch?.reason ?? 'sportsbook_unavailable' })
                }
            },
            () => {
                if (!signal?.aborted) setState({ status: 'blocked', url: '', reason: 'sportsbook_unavailable' })
            },
        )
    }, [authStatus, userId])

    useEffect(() => {
        const controller = new AbortController()
        loadSportsbook(controller.signal)
        return () => controller.abort()
    }, [loadSportsbook, reloadKey])

    useEffect(() => {
        const onChange = () => setFullscreen(document.fullscreenElement === stageRef.current)
        document.addEventListener('fullscreenchange', onChange)
        return () => document.removeEventListener('fullscreenchange', onChange)
    }, [])

    const toggleFullscreen = () => (
        document.fullscreenElement ? document.exitFullscreen() : stageRef.current?.requestFullscreen?.()
    )

    const canPlay = state.status === 'ready' && Boolean(state.url)

    return (
        <div className={`page sp-page${canPlay ? ' sp-page--live' : ''}`}>
            <div className="page__inner sp-page__inner">
                <section className="sp-central-section" aria-label={t('sports.title')}>
                    <div className="sp-central-bar">
                        <div className="sp-central-bar__meta">
                            <h1 className="visually-hidden">{t('sports.title')}</h1>
                            {canPlay && (
                                <span className="sp-live-pill">
                                    <span className="sp-live-dot" aria-hidden="true" />
                                    {t('casino.game.liveBadge')}
                                </span>
                            )}
                        </div>
                        <div className="sp-central-bar__actions">
                            {userId && (
                                <button
                                    type="button"
                                    className="icon-button"
                                    aria-label={t('casino.game.reload')}
                                    title={t('casino.game.reload')}
                                    onClick={() => setReloadKey((k) => k + 1)}
                                >
                                    <RefreshCw size={16} aria-hidden="true" />
                                </button>
                            )}
                            {canPlay && (
                                <button
                                    type="button"
                                    className="button button--primary button--small"
                                    onClick={toggleFullscreen}
                                    aria-label={t(fullscreen ? 'casino.game.exitFullscreen' : 'casino.game.fullscreen')}
                                >
                                    {fullscreen ? <Minimize size={15} aria-hidden="true" /> : <Maximize size={15} aria-hidden="true" />}
                                    <span>{fullscreen ? t('casino.game.exitFullscreen') : t('casino.game.fullscreen')}</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {canPlay ? (
                        <div className="sp-sportsbook-stage" ref={stageRef}>
                            <iframe
                                key={reloadKey}
                                src={state.url}
                                title={t('sports.sportsbookFrameTitle')}
                                className="sp-sportsbook-frame"
                                allow="fullscreen; autoplay"
                                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
                                referrerPolicy="no-referrer"
                            />
                        </div>
                    ) : state.status === 'loading' || authStatus === 'loading' ? (
                        <div className="sp-state panel" role="status">
                            <LoaderCircle size={24} className="sp-spin" aria-hidden="true" />
                            <span>{t('sports.loadingSportsbook')}</span>
                        </div>
                    ) : (
                        <div className="sp-central-cta panel" role="status">
                            {state.reason === 'sign_in_required' ? (
                                <>
                                    <h3>{t('sports.welcomeTitle')}</h3>
                                    <p>{t('sports.signInRequired')}</p>
                                    <button type="button" className="button button--primary" onClick={() => openAuth('login')}>
                                        {t('account.signIn')}
                                    </button>
                                </>
                            ) : (
                                <>
                                    <TriangleAlert size={26} aria-hidden="true" />
                                    <h3>{t('sports.sportsbookUnavailable')}</h3>
                                    <p>{REASON_MESSAGES[state.reason] ?? REASON_MESSAGES.sportsbook_unavailable}</p>
                                    <button type="button" className="button button--primary" onClick={() => setReloadKey((k) => k + 1)}>
                                        {t('casino.game.reload')}
                                    </button>
                                </>
                            )}
                        </div>
                    )}
                </section>

                {!canPlay && (
                    <section className="sp-widget-section" aria-labelledby="sp-widget-title">
                        <div className="sp-widget-section__head">
                            <h2 id="sp-widget-title">Jogos ao vivo e próximos</h2>
                            <p>Atualização automática em tempo real.</p>
                        </div>
                        <CentralSportsWidget height={186} />
                    </section>
                )}
            </div>
        </div>
    )
}
