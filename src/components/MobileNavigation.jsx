import { lazy, Suspense, useEffect } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Dices, House, Star, UserRound, Wallet } from 'lucide-react'
import { useAuth } from '../account/AuthContext'
import { Logo } from '../brand/Brand'
import { gameFromPath } from '../games'
import { t } from '../i18n'
import { hasCatalogFavorites, useFavoriteGames } from '../lib/storage'
import { FootballIcon } from './icons'
import NavMenu from './NavMenu'
import SearchBox from './SearchBox'
import './MobileNavigation.css'

const Drawer = lazy(() => import('./Overlays').then(({ ThemedDrawer }) => ({ default: ThemedDrawer })))

const primaryRoutes = [
    { path: '/', key: 'nav.home', Icon: House, end: true },
    { path: '/cassino', key: 'nav.casino', Icon: Dices },
    { path: '/sports', key: 'nav.sports', Icon: FootballIcon },
    { path: '/favoritos', key: 'nav.favorites', Icon: Star },
]

function MobileNavigation({ drawerOpen, onClose, returnFocusRef }) {
    const location = useLocation()
    const { isAuthenticated } = useAuth()
    const favorites = useFavoriteGames()
    const showFavorites = hasCatalogFavorites(favorites.ids)
    const visibleRoutes = showFavorites ? primaryRoutes : primaryRoutes.filter((route) => route.path !== '/favoritos')
    const inCasino = Boolean(gameFromPath(location.pathname)) || location.pathname === '/recentes' || location.pathname.startsWith('/cassino')
    const inWallet = location.pathname === '/carteira' || location.pathname.startsWith('/conta')

    useEffect(() => onClose(), [location.pathname, location.search, onClose])

    useEffect(() => {
        if (!drawerOpen) return
        const desktop = window.matchMedia('(min-width: 1024px)')
        const closeOnDesktop = () => { if (desktop.matches) onClose() }
        closeOnDesktop()
        desktop.addEventListener('change', closeOnDesktop)
        return () => desktop.removeEventListener('change', closeOnDesktop)
    }, [drawerOpen, onClose])

    return (
        <>
            {drawerOpen !== null && (
                <Suspense fallback={null}>
                    <Drawer
                        title={<Logo />}
                        placement="left"
                        size="min(86vw, 340px)"
                        open={Boolean(drawerOpen)}
                        onClose={onClose}
                        focusable={{ focusTriggerAfterClose: false }}
                        afterOpenChange={(open) => {
                            if (!open) returnFocusRef.current?.focus({ preventScroll: true })
                        }}
                        destroyOnHidden
                        rootClassName="mobile-navigation-drawer"
                        closeIcon={<span aria-label={t('nav.closeMenu')}>✕</span>}
                    >
                        <SearchBox onDone={onClose} />
                        {!isAuthenticated && (
                            <p className="mobile-drawer__visitor">
                                <UserRound size={16} aria-hidden="true" />
                                {t('common.visitorHint')}
                            </p>
                        )}
                        <NavMenu onNavigate={onClose} />
                    </Drawer>
                </Suspense>
            )}

            <nav className="mobile-bottom-nav" aria-label={t('nav.primary')}>
                {visibleRoutes.map(({ path, key, Icon, end }) => (
                    <NavLink
                        key={path}
                        to={path}
                        end={end}
                        className={({ isActive }) => (isActive || (path === '/cassino' && inCasino) ? 'active' : '')}
                    >
                        <Icon size={20} aria-hidden="true" />
                        <span>{t(key)}</span>
                    </NavLink>
                ))}
                <Link to="/conta/carteira" className={inWallet ? 'active' : ''}>
                    <Wallet size={20} aria-hidden="true" />
                    <span>{t('nav.wallet')}</span>
                </Link>
            </nav>
        </>
    )
}

export default MobileNavigation
