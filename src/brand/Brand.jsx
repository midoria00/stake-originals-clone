import { useId } from 'react'
import { t } from '../i18n'
import { formatBRL } from '../i18n/format'
import './brand.css'

export function BrandMark({ size = 30 }) {
    return <img className="brand-mark" src="/icons/logo-bird.avif?v=bird" width={size} height={size} alt="" />
}

export function Logo({ compact = false, size = 30 }) {
    return (
        <span className="brand-logo" role="img" aria-label={t('common.brand')}>
            <BrandMark size={size} />
            {!compact && (
                <span className="brand-logo__word" aria-hidden="true">{t('common.brand')}</span>
            )}
        </span>
    )
}

// Token icon used in the original game controls.
export function CoinIcon({ size = 16 }) {
    const gradient = useId()
    return (
        <svg className="coin-icon" width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <defs>
                <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="20" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stopColor="#ffd772" />
                    <stop offset="1" stopColor="#f2a516" />
                </linearGradient>
            </defs>
            <circle cx="10" cy="10" r="9.25" fill={`url(#${gradient})`} stroke="#b97808" strokeWidth="1" />
            <rect x="5.6" y="10.6" width="2.2" height="4" rx="0.8" fill="#3b2402" />
            <rect x="8.9" y="8.1" width="2.2" height="6.5" rx="0.8" fill="#3b2402" />
            <rect x="12.2" y="5.6" width="2.2" height="9" rx="0.8" fill="#3b2402" />
        </svg>
    )
}

export function Coins({ value, className = '' }) {
    return <span className={`coins ${className}`.trim()}>{formatBRL(value)}</span>
}
