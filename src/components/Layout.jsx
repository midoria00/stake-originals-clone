import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Drawer } from 'antd'
import { Gift, X } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { gameFromPath } from '../games'
import { t } from '../i18n'
import { recordRecentGame, useStoredState } from '../lib/storage'
import { BetSlipProvider } from '../sports/BetSlipContext'
import { MigrationNotice, PageSkeleton, RouteErrorBoundary, Toasts } from './AppFrame'
import { AuthModal, SessionExpiredNotice } from '../account/components'
import Header from './Header'
import MobileNavigation from './MobileNavigation'
import Sidebar from './Sidebar'
import '../styles/layout.css'

// The slip UI (and the sports stylesheet) loads only when the mobile slip is opened.
const BetSlip = lazy(() => import('../sports/BetSlip'))

const PAGE_TITLES = {
    '/cassino/jogos': 'nav.allGames',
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
        document.title = label ? `${label} | 123bet` : '123bet | Cassino & Esportes'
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
    const [collapsed, setCollapsed] = useStoredState('123bet_sidebar_collapsed_v1', false, isBoolean)
    const [menuOpen, setMenuOpen] = useState(false)
    const [slipOpen, setSlipOpen] = useState(false)
    const menuButtonRef = useRef(null)
    const closeMenu = useCallback(() => setMenuOpen(false), [])
    const outletContext = useMemo(() => ({ openSlip: () => setSlipOpen(true) }), [])
    useRouteEffects(pathname)

    return (
        <BetSlipProvider>
            <a className="skip-link" href="#main">{t('nav.skipToContent')}</a>
            <div className={`app-layout${collapsed ? ' is-sidebar-collapsed' : ''}`}>
                <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />
                <div className="app-main-wrapper">
                    <PromoTopBar />
                    <Header menuOpen={menuOpen} menuButtonRef={menuButtonRef} onMenuClick={() => setMenuOpen(true)} />
                    <MigrationNotice />
                    <SessionExpiredNotice />
                    <main id="main" className="main-content" tabIndex={-1}>
                        <RouteErrorBoundary key={pathname}>
                            <Suspense fallback={<PageSkeleton />}>
                                <Outlet context={outletContext} />
                            </Suspense>
                        </RouteErrorBoundary>
                    </main>
                </div>
                <MobileNavigation drawerOpen={menuOpen} onClose={closeMenu} returnFocusRef={menuButtonRef} onOpenSlip={() => setSlipOpen(true)} />
                <Drawer
                    title={t('nav.betSlip')}
                    placement="bottom"
                    size="85dvh"
                    open={slipOpen}
                    onClose={() => setSlipOpen(false)}
                    rootClassName="slip-drawer"
                    destroyOnHidden
                >
                    <Suspense fallback={<p className="route-loading" role="status">{t('common.loading')}</p>}>
                        <BetSlip />
                    </Suspense>
                </Drawer>
                <Toasts />
                <AuthModal />
            </div>
        </BetSlipProvider>
    )
}

export default Layout
