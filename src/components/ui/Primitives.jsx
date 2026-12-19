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

export function FeatureBanner({
    title,
    description,
    badge,
    action,
    image,
    mobileImage,
    imageWidth = 960,
    imageHeight = 492,
    icon: Icon,
    tone = 'emerald',
    className = '',
}) {
    const hasMedia = Boolean(image)
    return (
        <section
            className={`ds-feature-banner ds-feature-banner--${tone}${hasMedia ? ' ds-feature-banner--with-media' : ''} ${className}`.trim()}
        >
            <div className="ds-feature-banner__copy">
                {badge && <Badge tone={tone === 'gold' ? 'gold' : 'emerald'}>{badge}</Badge>}
                <h2>{title}</h2>
                {description && <p>{description}</p>}
                {action}
            </div>
            {hasMedia ? (
                <div className="ds-feature-banner__media" aria-hidden="true">
                    <picture className="ds-feature-banner__picture">
                        {mobileImage && <source media="(max-width: 768px)" srcSet={mobileImage} width={640} height={360} />}
                        <img
                            src={image}
                            alt=""
                            width={imageWidth}
                            height={imageHeight}
                            loading="eager"
                            decoding="async"
                            className="ds-feature-banner__img"
                        />
                    </picture>
                </div>
            ) : Icon ? (
                <div className="ds-feature-banner__emblem" aria-hidden="true">
                    <Icon size={24} strokeWidth={1.75} />
                </div>
            ) : null}
        </section>
    )
}
