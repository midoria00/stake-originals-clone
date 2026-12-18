import { ArrowUp, Headphones, ShieldPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '../brand/Brand'
import { t } from '../i18n'

const FOOTER_PROVIDERS = [
    { id: 'pg-soft', name: 'PG Soft' },
    { id: 'pragmatic-play', name: 'Pragmatic Play' },
    { id: 'spribe', name: 'Spribe' },
    { id: 'hacksaw-gaming', name: 'Hacksaw' },
    { id: 'bgaming', name: 'BGaming' },
    { id: 'red-tiger', name: 'Red Tiger' },
    { id: 'evoplay', name: 'Evoplay' },
    { id: 'smartsoft-gaming', name: 'SmartSoft' },
    { id: 'inout-games', name: 'InOut Games' },
    { id: 'ka-gaming', name: 'KA Gaming' },
]

function scrollToTop(event) {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    const options = { top: 0, behavior }
    event.currentTarget.closest('.page')?.scrollTo(options)
    event.currentTarget.closest('.main-content')?.scrollTo(options)
    window.scrollTo(options)
}

export default function SiteFooter() {
    return (
        <footer className="site-footer">
            <div className="site-footer__inner">
                <div className="site-footer__grid">
                    <div className="site-footer__brand">
                        <Link to="/" className="site-footer__logo" aria-label={`${t('common.brand')}, ${t('nav.home')}`}>
                            <Logo />
                        </Link>
                        <p>{t('home.footer.tagline')}</p>
                    </div>

                    <div className="site-footer__col">
                        <h3>{t('home.footer.colPlatform')}</h3>
                        <ul>
                            <li><Link to="/sobre">{t('home.footer.links.about')}</Link></li>
                            <li><Link to="/como-funciona">{t('nav.howGamesWork')}</Link></li>
                            <li><Link to="/termos">{t('home.footer.links.terms')}</Link></li>
                            <li><Link to="/privacidade">{t('home.footer.links.privacy')}</Link></li>
                        </ul>
                    </div>

                    <div className="site-footer__col">
                        <h3>{t('home.footer.colGames')}</h3>
                        <ul>
                            <li><Link to="/cassino">{t('nav.allGames')}</Link></li>
                            <li><Link to="/cassino?categoria=crash">Crash &amp; Instantâneos</Link></li>
                            <li><Link to="/cassino/provedores">{t('nav.providers')}</Link></li>
                            <li><Link to="/sports">{t('nav.sports')}</Link></li>
                        </ul>
                    </div>

                    <div className="site-footer__col">
                        <h3>{t('home.footer.colAccount')}</h3>
                        <ul>
                            <li><Link to="/conta/carteira">{t('home.footer.links.wallet')}</Link></li>
                            <li><Link to="/conta/historico">{t('nav.history')}</Link></li>
                            <li><Link to="/conta/seguranca">{t('home.footer.links.security')}</Link></li>
                            <li>
                                <Link to="/conta/jogo-responsavel">
                                    <ShieldPlus size={13} aria-hidden="true" style={{ marginRight: 5, verticalAlign: '-2px' }} />
                                    {t('nav.responsibleGaming')}
                                </Link>
                            </li>
                        </ul>
                    </div>

                    <div className="site-footer__col">
                        <h3>{t('home.footer.colHelp')}</h3>
                        <Link to="/ajuda" className="button button--primary button--small site-footer__help-btn">
                            <Headphones size={15} aria-hidden="true" />
                            {t('home.footer.liveHelp')}
                        </Link>
                        <ul className="site-footer__sublist">
                            <li><Link to="/favoritos">{t('nav.favorites')}</Link></li>
                            <li><Link to="/recentes">{t('nav.recent')}</Link></li>
                        </ul>
                    </div>
                </div>

                <div className="site-footer__providers" aria-label={t('home.footer.providersBar')}>
                    {FOOTER_PROVIDERS.map((provider) => (
                        <Link key={provider.id} to={`/cassino/provedores/${provider.id}`} className="site-footer__provider">
                            {provider.name}
                        </Link>
                    ))}
                </div>

                <div className="site-footer__legal">
                    <strong>{t('home.footer.legalTitle')}</strong>
                    <p>{t('home.footer.legalBody')}</p>
                </div>

                <div className="site-footer__bottom">
                    <div className="site-footer__age">
                        <span className="site-footer__age-badge">{t('home.footer.ageBadge')}</span>
                        <span>{t('home.footer.responsibleTag')}</span>
                    </div>
                    <button type="button" className="site-footer__top-btn" onClick={scrollToTop}>
                        <span>{t('home.footer.backToTop')}</span>
                        <ArrowUp size={14} aria-hidden="true" />
                    </button>
                    <small>{t('home.footer.copyright')}</small>
                </div>
            </div>
        </footer>
    )
}
