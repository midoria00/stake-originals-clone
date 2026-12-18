import { Link } from 'react-router-dom'
import { GameIcon } from '../components/icons'
import Page from '../components/Page'
import { FeatureBanner } from '../components/ui/Primitives'
import { GAMES } from '../games'
import { CatalogIllustration } from '../illustrations/BrandIllustrations'
import { t } from '../i18n'

export default function HowGamesPage() {
    return (
        <Page title={t('pages.howGames.title')} subtitle={t('pages.howGames.subtitle')}>
            <FeatureBanner
                badge="Transparência"
                title="Regras e retorno teórico"
                description="Conheça a mecânica e o retorno teórico de cada categoria de jogo antes de explorar o catálogo."
                illustration={CatalogIllustration}
            />
            <div className="rules-grid" style={{ marginTop: 20 }}>
                {GAMES.map((game) => (
                    <article key={game.id} className="rule-card">
                        <h3><GameIcon id={game.id} size={18} /><Link to={`/cassino?q=${encodeURIComponent(game.navLabel)}`}>{game.navLabel}</Link></h3>
                        <p>{t(`pages.howGames.games.${game.id}.rules`)}</p>
                        <p className="rule-card__rtp"><strong>{t('pages.howGames.returnLabel')}:</strong> {t(`pages.howGames.games.${game.id}.rtp`)}</p>
                    </article>
                ))}
            </div>
            <p className="muted" style={{ marginTop: 16 }}>{t('pages.howGames.note')}</p>
        </Page>
    )
}
