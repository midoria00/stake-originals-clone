import { Link, NavLink, useLocation } from 'react-router-dom'
import {
    Building2,
    ChevronRight,
    Clock,
    Dices,
    Headphones,
    History,
    House,
    Info,
    Lock,
    Radio,
    ShieldCheck,
    Star,
    Wallet,
} from 'lucide-react'
import { FootballIcon } from './icons'
import { t } from '../i18n'
import { hasCatalogFavorites, useFavoriteGames } from '../lib/storage'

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
        titleKey: 'nav.explore',
        items: [
            { to: '/', key: 'nav.home', Icon: House, end: true },
            { to: '/ao-vivo', key: 'nav.live', Icon: Radio },
            { to: '/cassino', key: 'nav.casino', Icon: Dices, end: true },
            { to: '/sports', key: 'nav.sports', Icon: FootballIcon },
        ],
    },
    {
        id: 'casino',
        titleKey: 'nav.collection',
        items: [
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
            { to: '/conta/historico', key: 'nav.history', Icon: History },
            { to: '/conta/seguranca', key: 'account.menu.security', Icon: ShieldCheck },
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
    const favorites = useFavoriteGames()
    const showFavorites = hasCatalogFavorites(favorites.ids)

    return (
        <nav className={`nav-menu${collapsed ? ' is-collapsed' : ''}`} aria-label={t('nav.menu')}>
            {SECTIONS.map((section) => (
                <div key={section.id} className="nav-menu__section">
                    {section.titleKey && <h3 className="nav-menu__title">{t(section.titleKey)}</h3>}
                    {section.items
                        .filter((item) => item.to !== '/favoritos' || showFavorites)
                        .map((item) => {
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
                    <div className="nav-menu__head-row">
                        <h3 id="nav-providers-heading" className="nav-menu__title">{t('nav.topProviders')}</h3>
                        <Link to="/cassino/provedores" className="nav-menu__more" onClick={onNavigate}>
                            <span>{t('nav.seeAllProviders')}</span>
                            <ChevronRight size={13} aria-hidden="true" />
                        </Link>
                    </div>
                    <ul className="nav-providers-grid" aria-labelledby="nav-providers-heading">
                        {SIDEBAR_PROVIDERS.map((provider) => {
                            const to = `/cassino/provedores/${provider.id}`
                            const active = pathname === to
                            return (
                                <li key={provider.id}>
                                    <Link
                                        to={to}
                                        className={`nav-provider-chip${active ? ' is-active' : ''}`}
                                        aria-current={active ? 'page' : undefined}
                                        onClick={onNavigate}
                                    >
                                        <span className="nav-provider-chip__dot" aria-hidden="true" />
                                        <span className="nav-provider-chip__name">{provider.name}</span>
                                    </Link>
                                </li>
                            )
                        })}
                    </ul>
                </div>
            )}
        </nav>
    )
}
