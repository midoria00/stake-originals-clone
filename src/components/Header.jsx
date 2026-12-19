import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Dices, Menu, Radio, Search, Star, X } from 'lucide-react'
import { Logo } from '../brand/Brand'
import { HeaderAccount } from '../account/components'
import { gameFromPath } from '../games'
import { t } from '../i18n'
import { hasCatalogFavorites, useFavoriteGames } from '../lib/storage'
import { FootballIcon } from './icons'
import SearchBox from './SearchBox'

const CASINO_PATHS = ['/cassino', '/favoritos', '/recentes']

function Header({ menuOpen, menuButtonRef, onMenuClick }) {
    const { pathname } = useLocation()
    const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
    const game = gameFromPath(pathname)
    const isPlayerRoute = pathname.startsWith('/cassino/jogo/')
    const favorites = useFavoriteGames()
    const showFavorites = hasCatalogFavorites(favorites.ids)
    const isFavorite = game ? favorites.has(game.id) : false
    const casinoActive = Boolean(game) || CASINO_PATHS.some((path) => pathname.startsWith(path))

    return (
        <>
            <header className="app-header">
                <button
                    ref={menuButtonRef}
                    type="button"
                    className="icon-button app-header__menu"
                    aria-label={t('nav.openMenu')}
                    aria-haspopup="dialog"
                    aria-expanded={menuOpen}
                    onClick={onMenuClick}
                >
                    <Menu size={20} aria-hidden="true" />
                </button>
                <Link to="/" className="app-header__logo" aria-label={`${t('common.brand')}, ${t('nav.home')}`}>
                    <Logo />
                </Link>
                <nav className="app-header__tabs" aria-label={t('nav.primary')}>
                    <NavLink to="/ao-vivo" className={({ isActive }) => (isActive ? 'is-active' : '')}>
                        <Radio size={15} aria-hidden="true" /><span>{t('nav.live')}</span>
                    </NavLink>
                    <Link to="/cassino" className={casinoActive ? 'is-active' : ''} aria-current={casinoActive ? 'page' : undefined}>
                        <Dices size={15} aria-hidden="true" /><span>{t('nav.casino')}</span>
                    </Link>
                    <NavLink to="/sports" className={({ isActive }) => (isActive ? 'is-active' : '')}>
                        <FootballIcon size={15} /><span>{t('nav.sports')}</span>
                    </NavLink>
                </nav>
                <div className="app-header__search">
                    <SearchBox />
                </div>
                <div className="app-header__actions">
                    <button
                        type="button"
                        className="icon-button app-header__mobile-search"
                        aria-label={mobileSearchOpen ? t('nav.searchMobileClose') : t('nav.searchMobileOpen')}
                        aria-expanded={mobileSearchOpen}
                        onClick={() => setMobileSearchOpen((v) => !v)}
                    >
                        {mobileSearchOpen ? <X size={18} aria-hidden="true" /> : <Search size={18} aria-hidden="true" />}
                    </button>
                    {game ? (
                        <button
                            type="button"
                            className={`icon-button${isFavorite ? ' is-on' : ''}`}
                            aria-pressed={isFavorite}
                            aria-label={`${isFavorite ? t('common.unfavorite') : t('common.favorite')}: ${game.navLabel}`}
                            title={isFavorite ? t('common.unfavorite') : t('common.favorite')}
                            onClick={() => favorites.toggle(game.id)}
                        >
                            <Star size={18} aria-hidden="true" fill={isFavorite ? 'currentColor' : 'none'} />
                        </button>
                    ) : !isPlayerRoute && showFavorites ? (
                        <Link to="/favoritos" className="icon-button app-header__desktop" aria-label={t('nav.favorites')} title={t('nav.favorites')}>
                            <Star size={18} aria-hidden="true" />
                        </Link>
                    ) : null}
                    <HeaderAccount />
                </div>
            </header>
            {mobileSearchOpen && (
                <div className="app-header__mobile-searchbar">
                    <SearchBox autoFocus onDone={() => setMobileSearchOpen(false)} />
                </div>
            )}
        </>
    )
}

export default Header
