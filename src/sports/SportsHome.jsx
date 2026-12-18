import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Calendar, ChevronLeft, ChevronRight, LoaderCircle, Radio, Search, Star, TriangleAlert, X } from 'lucide-react'
import SiteFooter from '../components/SiteFooter'
import { Badge, FeatureBanner } from '../components/ui/Primitives'
import '../styles/pages.css'
import { SportsIllustration } from '../illustrations/BrandIllustrations'
import { t } from '../i18n'
import { useFavoriteLeagues } from '../lib/storage'
import { fetchMatch, fetchMatches } from './api'
import { brtDate, clockText, dayLabel, kickoffTime, marketLabel, oddText, selectionLabel, shiftDate, statLabel, statusLabel } from './format'

const TABS = [
    { id: 'live', labelKey: 'sports.tabs.live' },
    { id: 'upcoming', labelKey: 'sports.tabs.upcoming' },
    { id: 'results', labelKey: 'sports.tabs.results' },
]

const SPORTS_MODALITIES = [
    { id: 'football', label: 'Futebol', active: true },
    { id: 'basketball', label: 'Basquete (em breve)', active: false },
    { id: 'tennis', label: 'Tênis (em breve)', active: false },
    { id: 'volleyball', label: 'Vôlei (em breve)', active: false },
]

const fold = (text) => String(text).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

function MatchDetailPanel({ matchId, onClose }) {
    const [state, setState] = useState({ loading: true, match: null, meta: null, error: '' })

    useEffect(() => {
        if (!matchId) return undefined
        const controller = new AbortController()
        setState({ loading: true, match: null, meta: null, error: '' })
        fetchMatch(matchId, controller.signal).then(
            (data) => {
                if (!controller.signal.aborted) setState({ loading: false, match: data.match, meta: data.meta, error: '' })
            },
            (error) => {
                if (!controller.signal.aborted) setState({ loading: false, match: null, meta: null, error: error.message })
            }
        )
        return () => controller.abort()
    }, [matchId])

    if (!matchId) return null

    const m = state.match
    return (
        <aside className="sp-detail panel" aria-label={t('sports.match.sectionsLabel')}>
            <div className="sp-detail__head">
                <div>
                    {m && <p className="sp-detail__league">{m.league?.name}</p>}
                    <h2>{m ? `${m.home.name} × ${m.away.name}` : t('sports.loadingMatch')}</h2>
                </div>
                <button type="button" className="icon-button" aria-label={t('common.close')} onClick={onClose}>
                    <X size={18} aria-hidden="true" />
                </button>
            </div>

            {state.loading && (
                <div className="sp-state" role="status">
                    <LoaderCircle size={22} className="sp-spin" aria-hidden="true" />
                    <span>{t('sports.loadingMatch')}</span>
                </div>
            )}
            {state.error && <p className="form-error" role="alert">{state.error}</p>}

            {m && (
                <div className="sp-detail__body">
                    <div className="sp-detail__score">
                        <div>
                            <strong>{m.home.name}</strong>
                        </div>
                        <div className="sp-detail__score-box">
                            <span className="tabular-nums">
                                {m.score?.home !== null && m.score?.away !== null ? `${m.score.home} : ${m.score.away}` : kickoffTime(m.kickoff)}
                            </span>
                            <small>{clockText(m.status)}</small>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <strong>{m.away.name}</strong>
                        </div>
                    </div>

                    {m.markets?.length > 0 && (
                        <section className="sp-detail__section">
                            <h3>{t('sports.match.markets')}</h3>
                            <div className="sp-markets">
                                {m.markets.slice(0, 4).map((market) => (
                                    <div key={market.key} className="sp-market">
                                        <span className="sp-market__name">{marketLabel(market)}</span>
                                        <div className="sp-market__picks">
                                            {(market.selections ?? []).map((sel, idx) => (
                                                <div key={idx} className="sp-odd-chip">
                                                    <span>{selectionLabel(market.key, sel, m)}</span>
                                                    <strong className="tabular-nums">{sel.odd ? oddText(sel.odd) : '—'}</strong>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {m.statistics?.length > 0 && (
                        <section className="sp-detail__section">
                            <h3>{t('sports.match.stats')}</h3>
                            <ul className="sp-stats-list">
                                {m.statistics.map((stat) => (
                                    <li key={stat.key}>
                                        <span className="tabular-nums">{stat.home ?? '—'}</span>
                                        <span className="sp-stats-list__label">{statLabel(stat)}</span>
                                        <span className="tabular-nums">{stat.away ?? '—'}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    {m.events?.length > 0 && (
                        <section className="sp-detail__section">
                            <h3>{t('sports.match.events')}</h3>
                            <ul className="sp-events-list">
                                {m.events.map((ev, idx) => (
                                    <li key={idx}>
                                        <span className="tabular-nums sp-events-list__min">{ev.minute}&apos;</span>
                                        <span>{ev.team === 'home' ? m.home.name : m.away.name} · {ev.player || ev.type}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            )}
        </aside>
    )
}

export default function SportsHome() {
    const [params, setParams] = useSearchParams()
    const [tab, setTab] = useState('live')
    const [date, setDate] = useState(() => brtDate())
    const [leagueFilter, setLeagueFilter] = useState('all')
    const [query, setQuery] = useState('')
    const [selectedMatchId, setSelectedMatchId] = useState(() => params.get('partida') ?? '')
    const [state, setState] = useState({ loading: true, matches: [], meta: null, error: '' })
    const favoriteLeagues = useFavoriteLeagues()

    useEffect(() => {
        const fromUrl = params.get('partida')
        if (fromUrl) setSelectedMatchId(fromUrl)
    }, [params])

    useEffect(() => {
        const controller = new AbortController()
        setState((prev) => ({ ...prev, loading: true, error: '' }))
        const queryParams = tab === 'live' ? { view: 'live' } : { view: 'date', date }
        fetchMatches(queryParams, controller.signal).then(
            (data) => {
                if (controller.signal.aborted) return
                setState({ loading: false, matches: data.matches ?? [], meta: data.meta ?? null, error: '' })
            },
            (error) => {
                if (!controller.signal.aborted) setState({ loading: false, matches: [], meta: null, error: error.message })
            }
        )
        return () => controller.abort()
    }, [tab, date])

    const tabFiltered = useMemo(() => {
        if (tab === 'live') return state.matches
        if (tab === 'upcoming') return state.matches.filter((m) => m.status?.phase === 'scheduled' || m.status?.phase === 'live')
        return state.matches.filter((m) => m.status?.phase === 'finished' || m.status?.phase === 'cancelled')
    }, [state.matches, tab])

    const leagues = useMemo(() => {
        const map = new Map()
        for (const m of tabFiltered) {
            if (m.league && !map.has(m.league.id)) map.set(m.league.id, m.league)
        }
        return [...map.values()]
    }, [tabFiltered])

    const visibleMatches = useMemo(() => {
        const q = fold(query.trim())
        return tabFiltered.filter((m) => {
            if (leagueFilter === 'favorites' && !favoriteLeagues.has(m.league?.id)) return false
            if (leagueFilter !== 'all' && leagueFilter !== 'favorites' && String(m.league?.id) !== String(leagueFilter)) return false
            if (!q) return true
            return fold(`${m.home?.name} ${m.away?.name} ${m.league?.name}`).includes(q)
        })
    }, [tabFiltered, leagueFilter, query, favoriteLeagues])

    const groupedByLeague = useMemo(() => {
        const groups = new Map()
        for (const m of visibleMatches) {
            const key = m.league?.id ?? 'other'
            if (!groups.has(key)) groups.set(key, { league: m.league, items: [] })
            groups.get(key).items.push(m)
        }
        return [...groups.values()]
    }, [visibleMatches])

    const openMatch = (id) => {
        setSelectedMatchId(id)
        setParams({ partida: id }, { replace: true })
    }

    const closeMatch = () => {
        setSelectedMatchId('')
        setParams({}, { replace: true })
    }

    return (
        <div className="page sp-page">
            <div className="page__inner">
                <FeatureBanner
                    badge={state.meta?.simulated !== false ? 'Modo demonstrativo (MP nº 1.394/2026)' : t('sports.title')}
                    title={t('sports.title')}
                    description={state.meta?.simulated !== false
                        ? 'Placares, horários e cotações simulados para visualização. Nenhuma aposta ou operação financeira real é processada.'
                        : t('sports.bannerBody')}
                    illustration={SportsIllustration}
                />

                <div className="sp-modalities" role="list" aria-label="Modalidades esportivas">
                    {SPORTS_MODALITIES.map((mod) => (
                        <span key={mod.id} role="listitem" className={`sp-modality${mod.active ? ' is-active' : ''}`}>
                            {mod.label}
                        </span>
                    ))}
                </div>

                <div className="sp-toolbar">
                    <div className="chips" role="tablist" aria-label={t('sports.tabsLabel')}>
                        {TABS.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                role="tab"
                                aria-selected={tab === item.id}
                                className={`chip${tab === item.id ? ' is-active' : ''}`}
                                onClick={() => {
                                    setTab(item.id)
                                    setLeagueFilter('all')
                                }}
                            >
                                {t(item.labelKey)}
                            </button>
                        ))}
                    </div>

                    {tab !== 'live' && (
                        <div className="sp-date-nav">
                            <button type="button" className="icon-button" aria-label="Dia anterior" onClick={() => setDate((d) => shiftDate(d, -1))}>
                                <ChevronLeft size={16} aria-hidden="true" />
                            </button>
                            <span className="sp-date-label">
                                <Calendar size={14} aria-hidden="true" />
                                {dayLabel(date)}
                            </span>
                            <button type="button" className="icon-button" aria-label="Próximo dia" onClick={() => setDate((d) => shiftDate(d, 1))}>
                                <ChevronRight size={16} aria-hidden="true" />
                            </button>
                        </div>
                    )}

                    <label className="sp-search">
                        <Search size={15} aria-hidden="true" />
                        <input
                            type="search"
                            value={query}
                            placeholder="Buscar clube ou campeonato"
                            aria-label={t('sports.searchTeamLabel')}
                            onChange={(e) => setQuery(e.target.value.slice(0, 50))}
                        />
                    </label>
                </div>

                <div className="sp-leagues" aria-label={t('sports.leaguesLabel')}>
                    <button type="button" className={`chip${leagueFilter === 'all' ? ' is-active' : ''}`} onClick={() => setLeagueFilter('all')}>
                        {t('sports.allLeagues')}
                    </button>
                    <button type="button" className={`chip${leagueFilter === 'favorites' ? ' is-active' : ''}`} onClick={() => setLeagueFilter('favorites')}>
                        {t('sports.favoriteLeagues')}
                    </button>
                    {leagues.map((lg) => (
                        <button
                            key={lg.id}
                            type="button"
                            className={`chip${String(leagueFilter) === String(lg.id) ? ' is-active' : ''}`}
                            onClick={() => setLeagueFilter(lg.id)}
                        >
                            {lg.name}
                        </button>
                    ))}
                </div>

                <div className={`sp-layout${selectedMatchId ? ' has-detail' : ''}`}>
                    <div className="sp-list">
                        {state.loading ? (
                            <div className="sp-state" role="status">
                                <LoaderCircle size={24} className="sp-spin" aria-hidden="true" />
                                <span>{t('sports.loadingMatches')}</span>
                            </div>
                        ) : state.error ? (
                            <div className="state-panel state-panel--error" role="alert">
                                <TriangleAlert size={24} aria-hidden="true" />
                                <p>{state.error}</p>
                            </div>
                        ) : groupedByLeague.length === 0 ? (
                            <div className="empty-state">
                                <p>{query ? t('sports.noTeamResults', { query }) : t(`sports.empty.${tab}`)}</p>
                            </div>
                        ) : (
                            groupedByLeague.map(({ league, items }) => {
                                const fav = league ? favoriteLeagues.has(league.id) : false
                                return (
                                    <section key={league?.id ?? 'other'} className="sp-league-group">
                                        <header className="sp-league-group__head">
                                            <h2>{league?.name ?? t('sports.back')}</h2>
                                            {league && (
                                                <button
                                                    type="button"
                                                    className={`icon-button${fav ? ' is-on' : ''}`}
                                                    aria-pressed={fav}
                                                    aria-label={t(fav ? 'sports.unfavoriteLeague' : 'sports.favoriteLeague', { league: league.name })}
                                                    onClick={() => favoriteLeagues.toggle(league.id)}
                                                >
                                                    <Star size={15} aria-hidden="true" fill={fav ? 'currentColor' : 'none'} />
                                                </button>
                                            )}
                                        </header>

                                        <ul className="sp-match-list">
                                            {items.map((match) => {
                                                const isLive = match.status?.phase === 'live'
                                                const hasScore = match.score?.home !== null && match.score?.away !== null
                                                const mainMarket = match.markets?.find((mk) => mk.key === 'match_winner')
                                                const active = selectedMatchId === match.id
                                                return (
                                                    <li key={match.id}>
                                                        <button
                                                            type="button"
                                                            className={`sp-match-row${active ? ' is-active' : ''}`}
                                                            onClick={() => openMatch(match.id)}
                                                        >
                                                            <div className="sp-match-row__status">
                                                                {isLive ? (
                                                                    <Badge tone="emerald">
                                                                        <Radio size={11} aria-hidden="true" />
                                                                        {clockText(match.status)}
                                                                    </Badge>
                                                                ) : (
                                                                    <span className="sp-match-row__time">
                                                                        {kickoffTime(match.kickoff)} · {statusLabel(match.status)}
                                                                    </span>
                                                                )}
                                                            </div>

                                                            <div className="sp-match-row__teams">
                                                                <div className="sp-match-row__team">
                                                                    <span>{match.home.name}</span>
                                                                    <strong className="tabular-nums">{hasScore ? match.score.home : '—'}</strong>
                                                                </div>
                                                                <div className="sp-match-row__team">
                                                                    <span>{match.away.name}</span>
                                                                    <strong className="tabular-nums">{hasScore ? match.score.away : '—'}</strong>
                                                                </div>
                                                            </div>

                                                            {mainMarket?.selections?.length > 0 && (
                                                                <div className="sp-match-row__odds" aria-hidden="true">
                                                                    {mainMarket.selections.slice(0, 3).map((sel, i) => (
                                                                        <span key={i} className="sp-odd-pill tabular-nums">
                                                                            {sel.odd ? oddText(sel.odd) : '—'}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </button>
                                                    </li>
                                                )
                                            })}
                                        </ul>
                                    </section>
                                )
                            })
                        )}
                    </div>

                    <MatchDetailPanel matchId={selectedMatchId} onClose={closeMatch} />
                </div>
            </div>
            <SiteFooter />
        </div>
    )
}
