import { useId } from 'react'
import { formatCoins } from '../i18n/format'
import './brand.css'

// 123bet mark: emerald-rimmed obsidian crest with three glowing rising bars (1, 2, 3) and gold crown spark.
export function BrandMark({ size = 30 }) {
    const bgId = useId()
    const rimId = useId()
    const barId = useId()
    const goldId = useId()
    return (
        <svg className="brand-mark" width={size} height={size} viewBox="0 0 36 36" aria-hidden="true" focusable="false">
            <defs>
                <linearGradient id={bgId} x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stopColor="#16293a" />
                    <stop offset="1" stopColor="#071019" />
                </linearGradient>
                <linearGradient id={rimId} x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stopColor="#5ef0a4" />
                    <stop offset="0.55" stopColor="#1fd67a" />
                    <stop offset="1" stopColor="#ffb547" />
                </linearGradient>
                <linearGradient id={barId} x1="18" y1="8" x2="18" y2="29" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stopColor="#72f8b4" />
                    <stop offset="1" stopColor="#12b866" />
                </linearGradient>
                <linearGradient id={goldId} x1="23" y1="7" x2="29" y2="29" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stopColor="#ffe082" />
                    <stop offset="1" stopColor="#f2a516" />
                </linearGradient>
            </defs>
            <rect x="1" y="1" width="34" height="34" rx="10" fill={`url(#${bgId})`} stroke={`url(#${rimId})`} strokeWidth="2" />
            <path d="M5 10C11 6 25 6 31 10" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" strokeLinecap="round" fill="none" />
            <rect x="7.5" y="19" width="5" height="9.5" rx="2" fill={`url(#${barId})`} />
            <rect x="15.5" y="13.5" width="5" height="15" rx="2" fill={`url(#${barId})`} />
            <rect x="23.5" y="8" width="5" height="20.5" rx="2" fill={`url(#${goldId})`} />
        </svg>
    )
}

export function Logo({ compact = false, size = 30 }) {
    return (
        <span className="brand-logo" role="img" aria-label="123bet">
            <BrandMark size={size} />
            {!compact && (
                <span className="brand-logo__word" aria-hidden="true">
                    <span className="brand-logo__num">123</span>
                    <span className="brand-logo__bet">bet</span>
                </span>
            )}
        </span>
    )
}

// 123 Coins: fictional credits. Amber token with the brand bars, deliberately unlike any currency sign.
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

// Amount in 123 Coins, e.g. <Coins value={1234.5} /> → [coin] 1.234,50 (screen readers: "1.234,50 123 Coins").
export function Coins({ value, size = 16, className = '' }) {
    const text = formatCoins(value)
    return (
        <span className={`coins ${className}`.trim()} aria-label={`${text} 123 Coins`}>
            <CoinIcon size={size} />
            <span aria-hidden="true">{text}</span>
        </span>
    )
}
