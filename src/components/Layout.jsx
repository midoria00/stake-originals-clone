import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../account/AuthContext'
import { Link, Outlet, matchPath, useLocation } from 'react-router-dom'
import { gameFromPath } from '../games'
import { t } from '../i18n'
import { useResponsibleGaming } from '../lib/responsibleGaming'
import { recordRecentGame, useStoredState } from '../lib/storage'
import { PageSkeleton, RouteErrorBoundary, Toasts } from './AppFrame'
import { AuthModal, SessionExpiredNotice } from '../account/components'
import Header from './Header'
import MobileNavigation from './MobileNavigation'
import Sidebar from './Sidebar'
import '../styles/layout.css'

const PAGE_TITLES = {
    '/cassino/provedores': 'nav.providers',
    '/cassino/demos': 'casino.demos.title',
    '/cassino/demo': 'casino.demos.title',
    '/cassino/jogo': 'nav.casino',
    '/cassino': 'nav.casino',
    '/admin': 'account.admin.title',
    '/conta/carteira': 'account.menu.wallet',
    '/conta/adicionar-creditos': 'account.menu.addCredits',
    '/conta/historico': 'account.menu.history',
    '/conta/cupons': 'account.menu.coupons',
    '/conta/cashback': 'account.menu.cashback',
    '/conta/jogo-responsavel': 'nav.responsibleGaming',
    '/conta/seguranca': 'account.menu.security',
    '/conta/saques': 'account.withdrawals.title',
    '/conta': 'account.menu.account',
    '/entrar': 'account.signIn',
    '/criar-conta': 'account.signUp',
    '/recuperar-senha': 'account.recover.title',
    '/termos': 'account.legal.termsTitle',
    '/sports': 'nav.sports',
    '/favoritos': 'nav.favorites',
    '/recentes': 'nav.recent',
    '/minhas-apostas': 'nav.myBets',
    '/carteira': 'nav.wallet',
    '/ajuda': 'nav.help',
    '/como-funciona': 'nav.howGamesWork',
    '/sobre': 'nav.about',
    '/privacidade': 'nav.privacy',
}

const isBoolean = (value) => typeof value === 'boolean'

function useRouteEffects(pathname) {
    useEffect(() => {
        const game = gameFromPath(pathname)
        if (game) recordRecentGame(game.id)
        const key = Object.keys(PAGE_TITLES).find((path) => pathname.startsWith(path))
        const label = game?.navLabel ?? (key ? t(PAGE_TITLES[key]) : null)
        const brand = t('common.brand')
        document.title = label ? `${label} | ${brand}` : `${brand} | Cassino & Esportes`
    }, [pathname])
}

function SessionReminderNotice() {
    const { me } = useAuth()
    const { controls, elapsedMinutes } = useResponsibleGaming()
    const [dismissedAt, setDismissedAt] = useState(0)
    const interval = me?.settings?.sessionReminderMinutes ?? controls.sessionReminderMinutes
    if (!interval || elapsedMinutes < interval || elapsedMinutes - dismissedAt < interval) return null

    return (
        <div className="notice-bar" role="status">
            <p>Você está conectado há {elapsedMinutes} min. Faça uma pausa quando precisar.</p>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <Link className="button button--ghost button--small" to="/conta/jogo-responsavel">Limites e pausa</Link>
                <button type="button" className="button button--small" onClick={() => setDismissedAt(elapsedMinutes)}>Entendi</button>
            </div>
        </div>
    )
}

function Layout() {
    const { pathname } = useLocation()
    const [collapsed, setCollapsed] = useStoredState('123bet_sidebar_collapsed_v1', false, isBoolean)
    const [menuOpen, setMenuOpen] = useState(null)
    const { isAuthenticated, refresh } = useAuth()
    const isPlayer = Boolean(matchPath('/cassino/jogo/:id', pathname))
    const previousPlayer = useRef(null)
    const menuButtonRef = useRef(null)
    const closeMenu = useCallback(() => setMenuOpen((open) => open === null ? null : false), [])

    useEffect(() => {
        if (previousPlayer.current && previousPlayer.current !== pathname && isAuthenticated) refresh()
        previousPlayer.current = isPlayer ? pathname : null
    }, [isPlayer, isAuthenticated, pathname, refresh])
    useRouteEffects(pathname)

    return (
        <>
            <a className="skip-link" href="#main">{t('nav.skipToContent')}</a>
            <div className={`app-layout${collapsed ? ' is-sidebar-collapsed' : ''}${isPlayer ? ' is-player-route' : ''}`}>
                <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />
                <div className="app-main-wrapper">
                    <Header
                        menuOpen={Boolean(menuOpen)}
                        menuButtonRef={menuButtonRef}
                        onMenuClick={() => setMenuOpen(true)}
                    />
                    <SessionExpiredNotice />
                    <SessionReminderNotice />
                    <main id="main" className="main-content" tabIndex={-1}>
                        <RouteErrorBoundary key={pathname}>
                            <Suspense fallback={<PageSkeleton />}>
                                <Outlet />
                            </Suspense>
                        </RouteErrorBoundary>
                    </main>
                </div>
                <MobileNavigation drawerOpen={menuOpen} onClose={closeMenu} returnFocusRef={menuButtonRef} />
                <Toasts />
                <AuthModal />
            </div>
        </>
    )
}

export default Layout
