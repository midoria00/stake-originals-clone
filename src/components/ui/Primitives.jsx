import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react'

const ALERT_ICONS = {
    info: Info,
    warning: AlertTriangle,
    success: CheckCircle2,
    danger: ShieldAlert,
}

export function Alert({ tone = 'info', title, children, action, className = '' }) {
    const Icon = ALERT_ICONS[tone] ?? Info
    return (
        <div className={`ds-alert ds-alert--${tone} ${className}`.trim()} role={tone === 'danger' ? 'alert' : 'status'}>
            <Icon size={18} className="ds-alert__icon" aria-hidden="true" />
            <div className="ds-alert__body">
                {title && <strong>{title}</strong>}
                <div>{children}</div>
                {action && <div style={{ marginTop: 8 }}>{action}</div>}
            </div>
        </div>
    )
}

export function Badge({ tone = 'neutral', children, className = '' }) {
    return <span className={`ds-badge ds-badge--${tone} ${className}`.trim()}>{children}</span>
}

export function FeatureBanner({ title, description, badge, action, illustration: Illustration, className = '' }) {
    return (
        <section className={`ds-feature-banner ${className}`.trim()}>
            <div className="ds-feature-banner__copy">
                {badge && <Badge tone="emerald">{badge}</Badge>}
                <h2>{title}</h2>
                {description && <p>{description}</p>}
                {action}
            </div>
            {Illustration && <Illustration className="ds-feature-banner__art" />}
        </section>
    )
}
