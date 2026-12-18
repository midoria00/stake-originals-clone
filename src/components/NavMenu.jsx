import { Link, NavLink, useLocation } from 'react-router-dom'
import {
    Building2,
    Clock,
    Flame,
    Gift,
    Headphones,
    House,
    Info,
    LayoutGrid,
    Lock,
    Percent,
    Settings,
    Sparkles,
    Star,
    Ticket,
    Wallet,
    Zap,
} from 'lucide-react'
import { FootballIcon } from './icons'
import { t } from '../i18n'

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
    {
        id: 'main',
        items: [
            { to: '/', key: 'nav.home', Icon: House, end: true },
            { to: '/sports', key: 'nav.sports', Icon: FootballIcon },
            { to: '/minhas-apostas', key: 'nav.myBets', Icon: Ticket },
        ],
    },
    {
        id: 'casino',
        titleKey: 'nav.casino',
        items: [
            { to: '/cassino', key: 'nav.allGames', Icon: LayoutGrid, end: true },
            { to: '/cassino/provedores', key: 'nav.providers', Icon: Building2 },
            { to: '/favoritos', key: 'nav.favorites', Icon: Star },
            { to: '/recentes', key: 'nav.recent', Icon: Clock },
        ],
    },
    {
        id: 'account',
        titleKey: 'nav.account',
        items: [
            { to: '/conta/carteira', key: 'nav.wallet', Icon: Wallet },
            { to: '/conta/cupons', key: 'account.menu.coupons', Icon: Gift },
            { to: '/conta/cashback', key: 'account.menu.cashback', Icon: Percent },
            { to: '/configuracoes', key: 'nav.settings', Icon: Settings },
        ],
    },
    {
        id: 'support',
        titleKey: 'nav.support',
        items: [
            { to: '/ajuda', key: 'nav.help', Icon: Headphones },
            { to: '/sobre', key: 'nav.about', Icon: Info },
            { to: '/privacidade', key: 'nav.privacy', Icon: Lock },
        ],
    },
]

export default function NavMenu({ collapsed = false, onNavigate }) {
    const { pathname } = useLocation()

    return (
        <nav className={`nav-menu${collapsed ? ' is-collapsed' : ''}`} aria-label={t('nav.menu')}>
            {SECTIONS.map((section) => (
                <div key={section.id} className="nav-menu__section">
                    {section.titleKey && <h3 className="nav-menu__title">{t(section.titleKey)}</h3>}
                    {section.items.map((item) => {
                        const label = t(item.key)
                        return (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.end}
                                className={({ isActive }) => `nav-menu__item${isActive ? ' is-active' : ''}`}
                                title={collapsed ? label : undefined}
                                aria-label={label}
                                onClick={onNavigate}
                            >
                                <item.Icon size={18} aria-hidden="true" />
                                <span>{label}</span>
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
        </nav>
    )
}
