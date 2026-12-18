import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Search, ShieldPlus } from 'lucide-react'
import Page from '../components/Page'
import { FeatureBanner } from '../components/ui/Primitives'
import { HelpIllustration } from '../illustrations/BrandIllustrations'
import { t, tRaw } from '../i18n'

const fold = (text) => String(text).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export default function HelpPage() {
    const [query, setQuery] = useState('')
    const faq = tRaw('pages.help.faq')
    const filtered = useMemo(() => {
        const q = fold(query.trim())
        if (!q) return faq
        return faq.filter((item) => fold(`${item.q} ${item.a}`).includes(q))
    }, [faq, query])

    return (
        <Page
            title={t('pages.help.title')}
            subtitle={t('pages.help.subtitle')}
            narrow
            actions={(
                <>
                    <Link className="button button--ghost button--small" to="/como-funciona"><BookOpen size={16} aria-hidden="true" />{t('nav.howGamesWork')}</Link>
                    <Link className="button button--ghost button--small" to="/conta/jogo-responsavel"><ShieldPlus size={16} aria-hidden="true" />{t('nav.responsibleGaming')}</Link>
                </>
            )}
        >
            <FeatureBanner
                badge="Suporte transparente"
                title="Encontre respostas rápidas"
                description="Consulte dúvidas sobre carteira simulada, segurança de conta, privacidade (LGPD) e ferramentas de proteção ao usuário."
                illustration={HelpIllustration}
            />

            <section aria-labelledby="faq-title" style={{ marginTop: 20 }}>
                <div className="page-section__head">
                    <h2 id="faq-title">{t('pages.help.faqTitle')}</h2>
                </div>

                <label className="field field--wide" style={{ marginBottom: 14 }}>
                    Filtrar perguntas
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <Search size={15} aria-hidden="true" style={{ position: 'absolute', left: 12, color: 'var(--text-muted)', pointerEvents: 'none' }} />
                        <input
                            type="search"
                            value={query}
                            placeholder="Ex.: carteira, dados, senha, esportes…"
                            style={{ paddingLeft: 36, width: '100%' }}
                            onChange={(e) => setQuery(e.target.value)}
                        />
                    </div>
                </label>

                {filtered.length === 0 ? (
                    <div className="empty-state">
                        <p>{t('common.noResults', { query })}</p>
                    </div>
                ) : (
                    <div className="faq">
                        {filtered.map((item) => (
                            <details key={item.q}>
                                <summary>{item.q}</summary>
                                <p>{item.a}</p>
                            </details>
                        ))}
                    </div>
                )}
            </section>

            <section className="panel" style={{ marginTop: 20 }} aria-labelledby="help-channels">
                <h2 id="help-channels">Canais e direitos do usuário</h2>
                <p>Para exportar seus dados ou excluir sua conta imediatamente, acesse <Link to="/conta/seguranca">Segurança e LGPD</Link>. Para pausas ou limites de tempo, acesse <Link to="/conta/jogo-responsavel">Jogo responsável</Link>.</p>
            </section>
        </Page>
    )
}
