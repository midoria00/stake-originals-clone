import { useCallback, useEffect, useRef, useState } from 'react'
import { reportUnauthenticated } from '../account/api'
import { t } from '../i18n'

// Browser side of the casino catalog: only our own /api/casino endpoints; no provider is called directly.
async function requestJson(url, signal, method = 'GET') {
    const response = await fetch(url, { method, signal, headers: { accept: 'application/json' } })
    const body = await response.json().catch(() => null)
    if (!response.ok || !body) {
        const error = new Error(body?.error ?? t('casino.loadError'))
        error.status = response.status
        throw error
    }
    return body
}

const query = (params) => new URLSearchParams(Object.entries(params).filter(([, value]) => value !== null && value !== undefined && value !== ''))

export async function fetchProviders(signal) {
    const data = await requestJson('/api/casino/providers', signal)
    if (!Array.isArray(data.providers) || data.providers.some((row) => !row?.id || !row.status)) {
        throw new Error(t('casino.totalsError'))
    }
    return data
}

export async function fetchGames(params, signal) {
    const data = await requestJson(`/api/casino/games?${query(params)}`, signal)
    if (!Array.isArray(data.items)) throw new Error(t('casino.loadError'))
    return data
}
async function requestLaunch(url, signal) {
    const launch = await requestJson(url, signal)
    // Launch endpoints report an expired session in a successful JSON response.
    if (!signal?.aborted && launch.reason === 'sign_in_required') reportUnauthenticated()
    return launch
}

export const fetchLaunch = (id, signal) => requestLaunch(`/api/casino/launch?${query({ game: id })}`, signal)
export const fetchSportsbookLaunch = (signal) => requestLaunch('/api/casino/sportsbook', signal)
export const fetchDemos = (signal) => requestJson('/api/casino/demos', signal)
export const openProviderDemoSession = (provider, game, signal) => requestJson(`/api/casino/demo-session?${query({ provider, game })}`, signal, 'POST')
export const playDemoRound = (id, signal) => requestJson(`/api/casino/round?${query({ game: id })}`, signal, 'POST')

// Provider statuses: one request per page load (the CDN shares it); callers render the static registry meanwhile.
let providersCache = null
let providersRequest = null

export function useProviderStatuses() {
    const [state, setState] = useState({ data: providersCache, error: null })
    useEffect(() => {
        if (providersCache) return undefined
        let active = true
        providersRequest ??= fetchProviders().then((data) => (providersCache = data)).finally(() => { providersRequest = null })
        providersRequest.then((data) => active && setState({ data, error: null }), (error) => active && setState({ data: null, error }))
        return () => { active = false }
    }, [])
    return state
}

export const PAGE = 24

// Paged catalog list; `params` changes reset it, `loadMore` appends the next server page.
// `skip` keeps the hook idle (hooks cannot be called conditionally).
export function useGameList({ skip = false, ...params }) {
    const key = skip ? null : JSON.stringify(params)
    const [state, setState] = useState({ items: [], total: null, nextCursor: 0, loading: true, error: null })
    const controllerRef = useRef(null)
    // Page being fetched for the current list: a second trigger before React re-renders (the
    // scroll sentinel and the button, or two observer callbacks) must not abort and refetch it.
    const pendingRef = useRef(null)

    const load = useCallback(async (cursor, reset) => {
        if (!reset && pendingRef.current === cursor) return
        controllerRef.current?.abort()
        if (key === null) {
            pendingRef.current = null
            return setState({ items: [], total: 0, nextCursor: null, loading: false, error: null })
        }
        const controller = new AbortController()
        controllerRef.current = controller
        pendingRef.current = cursor
        setState((previous) => ({ ...(reset ? { items: [], total: null } : previous), nextCursor: cursor, loading: true, error: null }))
        try {
            const data = await fetchGames({ cursor, limit: PAGE, ...JSON.parse(key) }, controller.signal)
            setState((previous) => ({
                items: reset ? data.items : [...previous.items, ...data.items],
                total: data.total,
                nextCursor: data.nextCursor,
                loading: false,
                error: null,
            }))
        } catch (error) {
            if (error.name !== 'AbortError') setState((previous) => ({ ...previous, loading: false, error }))
        } finally {
            if (controllerRef.current === controller) pendingRef.current = null
        }
    }, [key])

    useEffect(() => {
        load(0, true)
        return () => {
            controllerRef.current?.abort()
            pendingRef.current = null
        }
    }, [load])

    const { nextCursor, loading } = state
    const loadMore = useCallback(() => {
        if (!loading && nextCursor !== null) load(nextCursor, false)
    }, [load, loading, nextCursor])

    return { ...state, hasMore: nextCursor !== null, loadMore, reload: () => load(0, true) }
}
