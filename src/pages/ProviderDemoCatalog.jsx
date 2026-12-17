import { useEffect, useState } from 'react'
import { Modal } from 'antd'
import { openProviderDemoSession } from '../casino/api'
import { t } from '../i18n'

function DemoSessionDialog({ game, onClose }) {
    const [result, setResult] = useState(null)
    const [error, setError] = useState(null)

    useEffect(() => {
        const controller = new AbortController()
        openProviderDemoSession(game.provider, game.code, controller.signal).then((session) => {
            if (!controller.signal.aborted) setResult(session)
        }, (failure) => {
            if (!controller.signal.aborted) setError(failure.message)
        })
        return () => controller.abort()
    }, [game.provider, game.code])

    const launchUrl = result?.launchUrl
    return (
        <Modal
            open
            width={launchUrl ? 960 : 520}
            title={launchUrl ? `${result.game.title} · ${result.provider}` : t('casino.demos.providers.sessionTitle')}
            onCancel={onClose}
            footer={
                <>
                    {launchUrl && (
                        <a className="button button--ghost" href={launchUrl} target="_blank" rel="noopener noreferrer">
                            {t('casino.demos.providers.openNewTab')}
                        </a>
                    )}
                    <button type="button" className="button button--ghost" onClick={onClose}>{t('common.close')}</button>
                </>
            }
        >
            {!launchUrl && <p>{t('casino.demos.providers.sessionScope')}</p>}
            {!result && !error && <p role="status">{t('common.loading')}</p>}
            {error && <p role="alert">{error}</p>}
            {launchUrl && (
                <>
                    <div className="demo-session__stage">
                        <iframe
                            src={launchUrl}
                            title={t('casino.demos.providers.frameTitle', { title: result.game.title, provider: result.provider })}
                            allow="fullscreen; autoplay"
                            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                            referrerPolicy="no-referrer"
                        />
                    </div>
                    <p className="muted">{t('casino.demos.providers.demoNotice')}</p>
                </>
            )}
            {result && !launchUrl && (
                <>
                    <p role="status">{t('casino.demos.providers.sessionReady')}</p>
                    <dl className="demo-session__facts">
                        <div><dt>{t('casino.provider')}</dt><dd>{result.provider}</dd></div>
                        <div><dt>{t('casino.demos.providers.title')}</dt><dd>{result.game.title}</dd></div>
                        <div><dt>{t('casino.category')}</dt><dd>{t(`casino.categories.${result.game.category}`)}</dd></div>
                        <div><dt>{t('casino.demos.providers.sessionId')}</dt><dd><code>{result.sessionId}</code></dd></div>
                    </dl>
                </>
            )}
        </Modal>
    )
}

export default function ProviderDemoCatalog({ catalog }) {
    const [selected, setSelected] = useState(null)
    if (!catalog) return null
    if (catalog.unavailable) return <p className="muted" role="status">{t('casino.demos.providers.unavailable')}</p>

    return (
        <>
            {catalog.providers.map((provider) => (
                <details className="demo-provider" key={provider.name}>
                    <summary>{t('casino.demos.providers.heading', { name: provider.name, count: provider.games.length })}</summary>
                    <ul className="demo-provider__games">
                        {provider.games.map(({ code, title, category }) => (
                            <li key={code}>
                                <span className="demo-provider__title">
                                    <span>{title}</span><small>{t(`casino.categories.${category}`)}</small>
                                </span>
                                <button
                                    type="button"
                                    className="button button--ghost button--small"
                                    aria-label={t('casino.demos.providers.testTitle', { title })}
                                    onClick={() => setSelected({ provider: provider.name, code })}
                                >{t('casino.demos.providers.test')}</button>
                            </li>
                        ))}
                    </ul>
                </details>
            ))}
            {selected && <DemoSessionDialog game={selected} onClose={() => setSelected(null)} />}
        </>
    )
}
