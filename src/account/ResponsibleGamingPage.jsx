import { Link } from 'react-router-dom'
import { Clock, ExternalLink, PauseCircle, ShieldAlert, ShieldCheck } from 'lucide-react'
import { useAuth } from './AuthContext'
import { accountApi, errorMessage } from './api'
import Page, { useConfirm } from '../components/Page'
import { Alert, FeatureBanner } from '../components/ui/Primitives'
import { useWallet } from '../context/WalletContext'
import { ResponsibleGamingIllustration } from '../illustrations/BrandIllustrations'
import { formatDateTime } from '../i18n/format'
import { useResponsibleGaming } from '../lib/responsibleGaming'

const REMINDER_OPTIONS = [0, 15, 30, 60, 120]
const DAILY_OPTIONS = [0, 30, 60, 120, 180]
const PAUSE_DURATIONS = [
    { hours: 24, label: 'Pausa de 24 horas' },
    { hours: 24 * 7, label: 'Pausa de 7 dias' },
    { hours: 24 * 30, label: 'Pausa de 30 dias' },
]

export default function ResponsibleGamingPage() {
    const { isAuthenticated, me, updateMe } = useAuth()
    const { showToast } = useWallet()
    const confirm = useConfirm()
    const { controls, elapsedMinutes, paused, updateControls } = useResponsibleGaming()

    const currentReminder = me?.settings?.sessionReminderMinutes ?? controls.sessionReminderMinutes

    const setReminder = async (minutes) => {
        updateControls({ sessionReminderMinutes: minutes })
        if (isAuthenticated) {
            try {
                const summary = await accountApi.updateSettings({ sessionReminderMinutes: minutes })
                updateMe({ settings: summary.settings })
            } catch (error) {
                showToast('error', errorMessage(error))
                return
            }
        }
        showToast('win', 'Lembrete atualizado', minutes ? `Aviso a cada ${minutes} minutos.` : 'Lembrete desativado.')
    }

    const startPause = (hours, label) => confirm({
        title: label,
        content: 'Durante este período, a abertura de jogos ficará bloqueada neste navegador. Você poderá continuar acessando sua conta, extratos e a central de ajuda.',
        okText: 'Confirmar pausa',
        onOk: () => {
            const until = new Date(Date.now() + hours * 3600 * 1000).toISOString()
            updateControls({ pauseUntil: until })
            showToast('bet', 'Pausa ativada', label)
        },
    })

    const clearPause = () => {
        updateControls({ pauseUntil: null })
        showToast('bet', 'Pausa encerrada')
    }

    const toggleSelfExclusion = () => confirm({
        title: controls.selfExcluded ? 'Remover autoexclusão local' : 'Ativar autoexclusão voluntária',
        content: controls.selfExcluded
            ? 'Deseja reabilitar o acesso aos jogos neste navegador?'
            : 'Ao ativar a autoexclusão, nenhum jogo poderá ser aberto neste navegador até que você decida rever esta configuração.',
        okText: controls.selfExcluded ? 'Reabilitar' : 'Ativar autoexclusão',
        onOk: () => {
            updateControls({ selfExcluded: !controls.selfExcluded })
            showToast(controls.selfExcluded ? 'bet' : 'win', controls.selfExcluded ? 'Autoexclusão encerrada' : 'Autoexclusão ativada')
        },
    })

    return (
        <Page
            title="Jogo responsável"
            subtitle="Ferramentas de proteção, controle de tempo, pausas temporárias e canais gratuitos de apoio."
            narrow
        >
            <FeatureBanner
                badge="Proteção ao usuário"
                title="Você sempre no controle"
                description="Este é um ambiente privado de demonstração sem apostas ou dinheiro real. Ainda assim, disponibilizamos controles transparentes de tempo, pausa e autoexclusão."
                illustration={ResponsibleGamingIllustration}
            />

            {paused && (
                <div style={{ marginTop: 16 }}>
                    <Alert tone="warning" title={controls.selfExcluded ? 'Autoexclusão ativa' : 'Pausa temporária ativa'}>
                        {controls.selfExcluded
                            ? 'A abertura de jogos está bloqueada por autoexclusão voluntária.'
                            : `A abertura de jogos está pausada até ${formatDateTime(controls.pauseUntil)}.`}
                    </Alert>
                </div>
            )}

            <section className="panel" style={{ marginTop: 16 }} aria-labelledby="rg-session">
                <h2 id="rg-session"><Clock size={18} aria-hidden="true" style={{ marginRight: 8, verticalAlign: '-3px' }} />Lembretes e meta de tempo</h2>
                <p>Tempo ativo nesta sessão: <strong>{elapsedMinutes} min</strong>.</p>
                <div className="account-filters" style={{ marginTop: 12 }}>
                    <label className="field">
                        Lembrete periódico de sessão
                        <select value={currentReminder} onChange={(e) => setReminder(Number(e.target.value))}>
                            {REMINDER_OPTIONS.map((m) => (
                                <option key={m} value={m}>{m === 0 ? 'Desativado' : `A cada ${m} minutos`}</option>
                            ))}
                        </select>
                    </label>
                    <label className="field">
                        Meta diária de referência
                        <select
                            value={controls.dailyMinutesLimit}
                            onChange={(e) => {
                                updateControls({ dailyMinutesLimit: Number(e.target.value) })
                                showToast('win', 'Meta atualizada')
                            }}
                        >
                            {DAILY_OPTIONS.map((m) => (
                                <option key={m} value={m}>{m === 0 ? 'Sem limite definido' : `${m} minutos por dia`}</option>
                            ))}
                        </select>
                    </label>
                </div>
            </section>

            <section className="panel" aria-labelledby="rg-pause">
                <h2 id="rg-pause"><PauseCircle size={18} aria-hidden="true" style={{ marginRight: 8, verticalAlign: '-3px' }} />Período de pausa</h2>
                <p>Se precisar se afastar por um tempo, ative uma pausa imediata na abertura de jogos.</p>
                <div className="chip-row" style={{ marginTop: 12 }}>
                    {PAUSE_DURATIONS.map(({ hours, label }) => (
                        <button key={hours} type="button" className="button button--ghost button--small" onClick={() => startPause(hours, label)}>
                            {label}
                        </button>
                    ))}
                    {controls.pauseUntil && Date.parse(controls.pauseUntil) > Date.now() && (
                        <button type="button" className="button button--small" onClick={clearPause}>
                            Encerrar pausa
                        </button>
                    )}
                </div>
            </section>

            <section className="panel account-danger" aria-labelledby="rg-exclusion">
                <h2 id="rg-exclusion"><ShieldAlert size={18} aria-hidden="true" style={{ marginRight: 8, verticalAlign: '-3px' }} />Autoexclusão voluntária</h2>
                <p>Bloqueie imediatamente a abertura de todos os jogos nesta interface. Controles de segurança e exclusão permanente da conta também ficam disponíveis em <Link to="/conta/seguranca">Segurança</Link>.</p>
                <button
                    type="button"
                    className={`button ${controls.selfExcluded ? 'button--ghost' : 'button--danger'}`}
                    style={{ marginTop: 10 }}
                    onClick={toggleSelfExclusion}
                >
                    {controls.selfExcluded ? 'Encerrar autoexclusão local' : 'Ativar autoexclusão'}
                </button>
            </section>

            <section className="panel" aria-labelledby="rg-support">
                <h2 id="rg-support"><ShieldCheck size={18} aria-hidden="true" style={{ marginRight: 8, verticalAlign: '-3px' }} />Riscos e canais de apoio gratuitos (+18)</h2>
                <p>Apostas envolvem risco financeiro e dependência emocional. Nunca utilize jogos como forma de renda e nunca permita o acesso de menores de 18 anos.</p>
                <ul className="plain-list" style={{ marginTop: 12 }}>
                    <li>
                        <span><strong>CVV — Centro de Valorização da Vida</strong> · Apoio emocional gratuito 24h</span>
                        <span>Ligue <strong>188</strong> · <a href="https://cvv.org.br" target="_blank" rel="noopener noreferrer">cvv.org.br <ExternalLink size={12} aria-hidden="true" /></a></span>
                    </li>
                    <li>
                        <span><strong>CAPS / SUS</strong> · Rede pública de saúde mental no Brasil</span>
                        <span>Procure a UBS ou CAPS mais próximo</span>
                    </li>
                    <li>
                        <span><strong>Jogadores Anônimos</strong> · Grupos de apoio mútuo</span>
                        <a href="https://jogadoresanonimos.com.br" target="_blank" rel="noopener noreferrer">jogadoresanonimos.com.br <ExternalLink size={12} aria-hidden="true" /></a>
                    </li>
                </ul>
            </section>
        </Page>
    )
}
