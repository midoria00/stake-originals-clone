import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CATEGORIES } from '../../server/casino/categories.js'
import { CENTRAL_PROVIDERS, PROVIDERS } from '../../server/casino/providers.js'
import { useGameList, useProviderStatuses } from '../casino/api'
import { CatalogGrid } from '../casino/components'
import Page from '../components/Page'
import { t } from '../i18n'

const SORTS = ['featured', 'az', 'recent']
const ALL_PROVIDERS = [...PROVIDERS, ...CENTRAL_PROVIDERS]
const PROVIDER_IDS = new Set(ALL_PROVIDERS.map((p) => p.id))

export default function AllGamesPage() {
    const [params, setParams] = useSearchParams()
    const statuses = useProviderStatuses()
    const providerOptions = statuses.data?.providers ?? []
    const provider = PROVIDER_IDS.has(params.get('provedor')) ? params.get('provedor') : ''
    const category = CATEGORIES.includes(params.get('categoria')) ? params.get('categoria') : ''
    const sort = SORTS.includes(params.get('ordem')) ? params.get('ordem') : 'featured'
    const playable = params.get('jogaveis') === '1' ? '1' : ''
    const q = (params.get('q') ?? '').slice(0, 60)
    const [text, setText] = useState(q)
    const list = useGameList({ q, provider, category, sort, ...(playable ? { playable } : {}) })

    // Functional update: a delayed search must not undo a filter chosen meanwhile.
    const update = useCallback((changes) => setParams((current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(changes)) {
            if (!value || (key === 'ordem' && value === 'featured')) next.delete(key)
            else next.set(key, value)
        }
        return next
    }, { replace: true }), [setParams])

    // The header search can change ?q= while this page is open; typing (with spaces) is kept.
    useEffect(() => {
        setText((current) => (current.trim() === q ? current : q))
    }, [q])

    // Search waits for a short pause in typing before asking the server.
    useEffect(() => {
        if (text.trim() === q) return undefined
        const timer = setTimeout(() => update({ q: text.trim() }), 300)
        return () => clearTimeout(timer)
    }, [text, q, update])

    return (
        <Page title={t('casino.allGamesTitle')} subtitle={t('casino.allGamesSubtitle')}>
            <div className="catalog-filters" role="search">
                <label className="field field--wide">
                    {t('casino.search')}
                    <input type="search" value={text} placeholder={t('casino.searchPlaceholder')} maxLength={60} onChange={(event) => setText(event.target.value)} />
                </label>
                <label className="field">
                    {t('casino.provider')}
                    <select value={provider} onChange={(event) => update({ provedor: event.target.value })}>
                        <option value="">{t('casino.allProviders')}</option>
                        {providerOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                </label>
                <label className="field">
                    {t('casino.category')}
                    <select value={category} onChange={(event) => update({ categoria: event.target.value })}>
                        <option value="">{t('casino.allCategories')}</option>
                        {CATEGORIES.map((id) => <option key={id} value={id}>{t(`casino.categories.${id}`)}</option>)}
                    </select>
                </label>
                <label className="field">
                    {t('casino.sort')}
                    <select value={sort} onChange={(event) => update({ ordem: event.target.value })}>
                        {SORTS.map((id) => <option key={id} value={id}>{t(`casino.sorts.${id}`)}</option>)}
                    </select>
                </label>
            </div>
            <p className="catalog-summary" aria-live="polite">{list.total !== null ? t('casino.results', { count: list.total }) : ' '}</p>
            <CatalogGrid list={list} emptyText={t('casino.noResults')} />
        </Page>
    )
}
