import { ArrowUp, Gift, Headphones, ShieldCheck, Smartphone, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '../brand/Brand'
import { t } from '../i18n'

const TRUST_ITEMS = [
    { Icon: Zap, titleKey: 'home.trust.apiTitle', bodyKey: 'home.trust.apiBody', tone: 'emerald' },
    { Icon: ShieldCheck, titleKey: 'home.trust.securityTitle', bodyKey: 'home.trust.securityBody', tone: 'gold' },
    { Icon: Gift, titleKey: 'home.trust.rewardsTitle', bodyKey: 'home.trust.rewardsBody', tone: 'emerald' },
    { Icon: Smartphone, titleKey: 'home.trust.mobileTitle', bodyKey: 'home.trust.mobileBody', tone: 'cyan' },
]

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

function scrollToTop() {
    const scroller = document.querySelector('.page') ?? document.querySelector('.main-content') ?? window
    const prefersReduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const behavior = prefersReduced ? 'auto' : 'smooth'
    if (scroller === window) {
        window.scrollTo({ top: 0, behavior })
    } else {
        scroller.scrollTo({ top: 0, behavior })
        window.scrollTo({ top: 0, behavior })
    }
}

export default function SiteFooter() {
    return (
        <footer className="site-footer">
            <div className="site-footer__inner">
                <section className="trust-bar" aria-label={t('home.trust.label')}>
                    {TRUST_ITEMS.map((item) => (
                        <div key={item.titleKey} className="trust-bar__item">
                            <span className={`trust-bar__icon trust-bar__icon--${item.tone}`} aria-hidden="true">
                                <item.Icon size={18} />
                            </span>
                            <div>
                                <strong>{t(item.titleKey)}</strong>
                                <span>{t(item.bodyKey)}</span>
                            </div>
                        </div>
                    ))}
                </section>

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
                            <li><Link to="/termos">{t('home.footer.links.terms')}</Link></li>
                            <li><Link to="/privacidade">{t('home.footer.links.privacy')}</Link></li>
                            <li><Link to="/sobre">{t('home.footer.links.about')}</Link></li>
                            <li><Link to="/cassino/jogos">{t('nav.allGames')}</Link></li>
                        </ul>
                    </div>

                    <div className="site-footer__col">
                        <h3>{t('home.footer.colGames')}</h3>
                        <ul>
                            <li><Link to="/cassino/jogo/pg-soft%3Agc%3Afortune-tiger">Fortune Tiger</Link></li>
                            <li><Link to="/cassino/jogo/spribe%3Agc%3Aaviator">Aviator</Link></li>
                            <li><Link to="/cassino/jogo/pg-soft%3Agc%3Afortune-rabbit">Fortune Rabbit</Link></li>
                            <li><Link to="/cassino/jogo/pragmatic-play%3Agc%3Avs20olympgate">Gates of Olympus</Link></li>
                            <li><Link to="/sports">{t('nav.sports')}</Link></li>
                        </ul>
                    </div>

                    <div className="site-footer__col">
                        <h3>{t('home.footer.colAccount')}</h3>
                        <ul>
                            <li><Link to="/carteira">{t('home.footer.links.wallet')}</Link></li>
                            <li><Link to="/conta/cupons">{t('home.footer.links.coupons')}</Link></li>
                            <li><Link to="/conta/cashback">{t('home.footer.links.cashback')}</Link></li>
                            <li><Link to="/conta/seguranca">{t('home.footer.links.security')}</Link></li>
                        </ul>
                    </div>

                    <div className="site-footer__col">
                        <h3>{t('home.footer.colHelp')}</h3>
                        <Link to="/ajuda" className="button button--primary button--small site-footer__help-btn">
                            <Headphones size={15} aria-hidden="true" />
                            {t('home.footer.liveHelp')}
                        </Link>
                        <ul className="site-footer__sublist">
                            <li><Link to="/configuracoes">{t('home.footer.links.settings')}</Link></li>
                            <li><Link to="/cassino/provedores">{t('nav.providers')}</Link></li>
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
