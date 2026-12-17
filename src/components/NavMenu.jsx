import { Link, NavLink, useLocation } from 'react-router-dom'
import {
    Building2,
    CircleHelp,
    Clock,
    Dices,
    Flame,
    Gift,
    Headphones,
    House,
    Info,
    LayoutGrid,
    Lock,
    Percent,
    Radio,
    Settings,
    Sparkles,
    Star,
    Ticket,
    Trophy,
    Wallet,
    Zap,
} from 'lucide-react'
import { FEATURED_LEAGUES } from '../../server/sports/leagues.js'
import { t } from '../i18n'
import { FootballIcon } from './icons'

const PROMO_CARDS = [
    { to: '/conta/cashback', titleKey: 'nav.promoCards.cashbackTitle', subKey: 'nav.promoCards.cashbackSub', Icon: Percent, tone: 'emerald' },
    { to: '/conta/cupons', titleKey: 'nav.promoCards.couponsTitle', subKey: 'nav.promoCards.couponsSub', Icon: Gift, tone: 'gold' },
    { to: '/sports?tab=live', titleKey: 'nav.promoCards.sportsTitle', subKey: 'nav.promoCards.sportsSub', Icon: Radio, tone: 'cyan' },
    { to: '/ajuda', titleKey: 'nav.promoCards.supportTitle', subKey: 'nav.promoCards.supportSub', Icon: Headphones, tone: 'slate' },
]

const TOP_GAMES = [
    { id: 'pg-soft:gc:fortune-tiger', name: 'Fortune Tiger', Icon: Flame },
    { id: 'spribe:gc:aviator', name: 'Aviator', Icon: Zap },
    { id: 'pg-soft:gc:fortune-rabbit', name: 'Fortune Rabbit', Icon: Sparkles },
    { id: 'pg-soft:gc:fortune-ox', name: 'Fortune Ox', Icon: Flame },
    { id: 'pg-soft:gc:fortune-dragon', name: 'Fortune Dragon', Icon: Sparkles },
    { id: 'pragmatic-play:gc:vs20olympgate', name: 'Gates of Olympus', Icon: Zap },
    { id: 'pragmatic-play:gc:vs20fruitsw', name: 'Sweet Bonanza', Icon: Sparkles },
    { id: 'spribe:gc:mines', name: 'Mines', Icon: Zap },
    { id: 'smartsoft-gaming:gc:jetx', name: 'JetX', Icon: Flame },
]

const SIDEBAR_PROVIDERS = [
    { id: 'pg-soft', name: 'PG Soft' },
    { id: 'pragmatic-play', name: 'Pragmatic' },
    { id: 'spribe', name: 'Spribe' },
    { id: 'hacksaw-gaming', name: 'Hacksaw' },
    { id: 'bgaming', name: 'BGaming' },
    { id: 'red-tiger', name: 'Red Tiger' },
    { id: 'evoplay', name: 'Evoplay' },
    { id: 'smartsoft-gaming', name: 'SmartSoft' },
]

const SECTIONS = [
    { id: 'main', items: [{ to: '/', key: 'nav.home', Icon: House, end: true }] },
    {
        id: 'casino',
        titleKey: 'nav.casino',
        items: [
            { to: '/cassino', key: 'nav.lobby', Icon: Dices, end: true },
            { to: '/cassino/jogos', key: 'nav.allGames', Icon: LayoutGrid },
            { to: '/cassino/provedores', key: 'nav.providers', Icon: Building2 },
            { to: '/favoritos', key: 'nav.favorites', Icon: Star },
            { to: '/recentes', key: 'nav.recent', Icon: Clock },
        ],
    },
    {
        id: 'sports',
        titleKey: 'nav.sports',
        items: [
            { to: '/sports', key: 'nav.football', Icon: FootballIcon, sportsRoot: true },
            ...FEATURED_LEAGUES.slice(0, 5).map((league) => ({ to: `/sports?league=${league.id}`, label: league.name, Icon: Trophy, leagueId: String(league.id) })),
        ],
    },
    {
        id: 'account',
        titleKey: 'nav.account',
        items: [
            { to: '/minhas-apostas', key: 'nav.myBets', Icon: Ticket },
            { to: '/carteira', key: 'nav.wallet', Icon: Wallet },
            { to: '/configuracoes', key: 'nav.settings', Icon: Settings },
        ],
    },
    {
        id: 'support',
        titleKey: 'nav.support',
        items: [
            { to: '/ajuda', key: 'nav.help', Icon: CircleHelp },
            { to: '/sobre', key: 'nav.about', Icon: Info },
            { to: '/privacidade', key: 'nav.privacy', Icon: Lock },
        ],
    },
]

export default function NavMenu({ collapsed = false, onNavigate }) {
    const { pathname, search } = useLocation()
    const league = new URLSearchParams(search).get('league')

    return (
        <nav className={`nav-menu${collapsed ? ' is-collapsed' : ''}`} aria-label={t('nav.menu')}>
            {!collapsed && (
                <div className="nav-promo-grid">
                    {PROMO_CARDS.map((card) => (
                        <Link
                            key={card.to}
                            to={card.to}
                            className={`nav-promo-card nav-promo-card--${card.tone}`}
                            onClick={onNavigate}
                        >
                            <span className="nav-promo-card__icon" aria-hidden="true"><card.Icon size={16} /></span>
                            <span className="nav-promo-card__text">
                                <strong>{t(card.titleKey)}</strong>
                                <small>{t(card.subKey)}</small>
                            </span>
                        </Link>
                    ))}
                </div>
            )}

            {SECTIONS.slice(0, 2).map((section) => (
                <div key={section.id} className="nav-menu__section">
                    {section.titleKey && <h3 className="nav-menu__title">{t(section.titleKey)}</h3>}
                    {section.items.map((item) => {
                        const label = item.label ?? t(item.key)
                        const icon = <item.Icon size={18} aria-hidden="true" />
                        return (
                            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `nav-menu__item${isActive ? ' is-active' : ''}`} title={collapsed ? label : undefined} onClick={onNavigate}>
                                {icon}<span>{label}</span>
                            </NavLink>
                        )
                    })}
                </div>
            ))}

            {!collapsed && (
                <div className="nav-menu__section">
                    <h3 className="nav-menu__title">{t('nav.topGames')}</h3>
                    {TOP_GAMES.map((game) => {
                        const to = `/cassino/jogo/${encodeURIComponent(game.id)}`
                        const active = pathname === to
                        return (
                            <Link
                                key={game.id}
                                to={to}
                                className={`nav-menu__item nav-menu__item--game${active ? ' is-active' : ''}`}
                                aria-current={active ? 'page' : undefined}
                                onClick={onNavigate}
                            >
                                <game.Icon size={15} aria-hidden="true" />
                                <span>{game.name}</span>
                            </Link>
                        )
                    })}
                </div>
            )}

            {!collapsed && (
                <div className="nav-menu__section">
                    <div className="nav-menu__head-row">
                        <h3 className="nav-menu__title">{t('nav.topProviders')}</h3>
                        <Link to="/cassino/provedores" className="nav-menu__more" onClick={onNavigate}>{t('nav.seeAllProviders')}</Link>
                    </div>
                    <div className="nav-providers-grid">
                        {SIDEBAR_PROVIDERS.map((provider) => {
                            const to = `/cassino/provedores/${provider.id}`
                            const active = pathname === to
                            return (
                                <Link
                                    key={provider.id}
                                    to={to}
                                    className={`nav-provider-chip${active ? ' is-active' : ''}`}
                                    aria-current={active ? 'page' : undefined}
                                    onClick={onNavigate}
                                >
                                    {provider.name}
                                </Link>
                            )
                        })}
                    </div>
                </div>
            )}

            {SECTIONS.slice(2).map((section) => (
                <div key={section.id} className="nav-menu__section">
                    {section.titleKey && <h3 className="nav-menu__title">{t(section.titleKey)}</h3>}
                    {section.items.map((item) => {
                        const label = item.label ?? t(item.key)
                        const icon = <item.Icon size={18} aria-hidden="true" />
                        if (item.leagueId || item.sportsRoot) {
                            const active = pathname.startsWith('/sports') && (item.leagueId ? league === item.leagueId : !league)
                            return (
                                <Link key={item.to} to={item.to} className={`nav-menu__item${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined} title={collapsed ? label : undefined} onClick={onNavigate}>
                                    {icon}<span>{label}</span>
                                </Link>
                            )
                        }
                        return (
                            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `nav-menu__item${isActive ? ' is-active' : ''}`} title={collapsed ? label : undefined} onClick={onNavigate}>
                                {icon}<span>{label}</span>
                            </NavLink>
                        )
                    })}
                </div>
            ))}
        </nav>
    )
}
