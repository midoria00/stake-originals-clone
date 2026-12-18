import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../account/AuthContext'
import { Gift, X } from 'lucide-react'
import { Link, Outlet, matchPath, useLocation } from 'react-router-dom'
import { gameFromPath } from '../games'
import { t } from '../i18n'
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
    '/configuracoes': 'nav.settings',
    '/ajuda': 'nav.help',
    '/como-funciona': 'nav.howGamesWork',
    '/verificar': 'nav.verify',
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

const PROMO_BAR_KEY = '123bet_promo_bar_dismissed_v1'

function PromoTopBar() {
    const [dismissed, setDismissed] = useState(() => {
        try { return sessionStorage.getItem(PROMO_BAR_KEY) === '1' } catch { return false }
    })
    if (dismissed) return null
    return (
        <div className="promo-topbar" role="region" aria-label={t('nav.promoBarText')}>
            <div className="promo-topbar__inner">
                <Gift size={15} aria-hidden="true" className="promo-topbar__icon" />
                <span className="promo-topbar__text">{t('nav.promoBarText')}</span>
                <Link to="/conta/cupons" className="promo-topbar__cta">{t('nav.promoBarCta')}</Link>
            </div>
            <button
                type="button"
                className="promo-topbar__close"
                aria-label={t('nav.promoBarDismiss')}
                onClick={() => {
                    setDismissed(true)
                    try { sessionStorage.setItem(PROMO_BAR_KEY, '1') } catch {}
                }}
            >
                <X size={15} aria-hidden="true" />
            </button>
        </div>
    )
}

function Layout() {
    const { pathname } = useLocation()
    const standardSidebar = useStoredState('123bet_sidebar_collapsed_v1', false, isBoolean)
    const sportsSidebar = useStoredState('snp_sports_sidebar_collapsed_v1', true, isBoolean)
    const [highContrast, setHighContrast] = useStoredState('snp_sports_high_contrast_v1', true, isBoolean)
    const [menuOpen, setMenuOpen] = useState(null)
    const { isAuthenticated, refresh } = useAuth()
    const isSports = Boolean(matchPath('/sports', pathname))
    const isPlayer = isSports || Boolean(matchPath('/cassino/jogo/:id', pathname))
    const sportsView = isSports && isAuthenticated
    const [collapsed, setCollapsed] = sportsView ? sportsSidebar : standardSidebar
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
            <div
                className={`app-layout${collapsed ? ' is-sidebar-collapsed' : ''}${isPlayer ? ' is-player-route' : ''}`}
                data-sports-view={sportsView ? (highContrast ? 'contrast' : 'standard') : undefined}
            >
                <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />
                <div className="app-main-wrapper">
                    <Header
                        menuOpen={Boolean(menuOpen)}
                        menuButtonRef={menuButtonRef}
                        onMenuClick={() => setMenuOpen(true)}
                        sportsContrast={sportsView ? highContrast : undefined}
                        onContrastChange={setHighContrast}
                    />
                    {!isPlayer && <PromoTopBar />}
                    <SessionExpiredNotice />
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
