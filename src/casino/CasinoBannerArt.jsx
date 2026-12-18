import { useId } from 'react'

// Original banner artwork for the casino lobby: vector objects in perspective (roulette, clover chip,
// card) with selective grain, built only from brand tokens. Decorative: the parent hides it from
// assistive technology. Ids are prefixed per instance so two copies never collide.
const POCKETS = 12
const CENTER = { x: 365, y: 148 }

const onEllipse = (rx, ry, angle) => [CENTER.x + rx * Math.cos(angle), CENTER.y + ry * Math.sin(angle)]

function pocketPath(index) {
    const start = (index / POCKETS) * Math.PI * 2 - Math.PI / 2
    const end = ((index + 1) / POCKETS) * Math.PI * 2 - Math.PI / 2
    const [ox0, oy0] = onEllipse(110, 57, start)
    const [ox1, oy1] = onEllipse(110, 57, end)
    const [ix1, iy1] = onEllipse(68, 35, end)
    const [ix0, iy0] = onEllipse(68, 35, start)
    return `M${ox0.toFixed(1)} ${oy0.toFixed(1)} A110 57 0 0 1 ${ox1.toFixed(1)} ${oy1.toFixed(1)} L${ix1.toFixed(1)} ${iy1.toFixed(1)} A68 35 0 0 0 ${ix0.toFixed(1)} ${iy0.toFixed(1)} Z`
}

const WINNING_POCKET = 3
const SIDE_PATH = 'M227 148 v14 a138 72 0 0 0 276 0 v-14 Z'
const CHIP_SIDE_PATH = 'M90 146 v10 a58 26 0 0 0 116 0 v-10 Z'

export default function CasinoBannerArt() {
    const uid = useId().replace(/:/g, '')
    const id = (name) => `${uid}-${name}`
    const ref = (name) => `url(#${id(name)})`

    return (
        <svg className="section-banner__art" viewBox="0 0 540 240" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
            <defs>
                <radialGradient id={id('halo')} cx="50%" cy="50%" r="50%">
                    <stop offset="0" stopColor="#35E3A0" stopOpacity="0.2" />
                    <stop offset="1" stopColor="#35E3A0" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={id('rim')} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#25394A" />
                    <stop offset="1" stopColor="#101C26" />
                </linearGradient>
                <linearGradient id={id('side')} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#182A37" />
                    <stop offset="1" stopColor="#0B1117" />
                </linearGradient>
                <linearGradient id={id('gold')} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#F9D98E" />
                    <stop offset="1" stopColor="#C9953B" />
                </linearGradient>
                <linearGradient id={id('clover')} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#6DF2BE" />
                    <stop offset="1" stopColor="#35E3A0" />
                </linearGradient>
                <filter id={id('grain')}>
                    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" result="noise" />
                    <feColorMatrix in="noise" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.3 -0.1" result="speckle" />
                    <feComposite in="speckle" in2="SourceAlpha" operator="in" result="grain" />
                    <feMerge>
                        <feMergeNode in="SourceGraphic" />
                        <feMergeNode in="grain" />
                    </feMerge>
                </filter>
            </defs>

            <ellipse cx={CENTER.x} cy="140" rx="170" ry="100" fill={ref('halo')} />
            <ellipse cx={CENTER.x} cy="148" rx="172" ry="90" fill="none" stroke="#1F3342" strokeOpacity="0.6" />
            <ellipse cx={CENTER.x} cy="216" rx="124" ry="13" fill="#000" opacity="0.38" />
            <ellipse cx="148" cy="190" rx="52" ry="9" fill="#000" opacity="0.35" />

            <g filter={ref('grain')}>
            <path d={SIDE_PATH} fill={ref('side')} />
            <ellipse cx={CENTER.x} cy={CENTER.y} rx="138" ry="72" fill={ref('rim')} />
            <ellipse cx={CENTER.x} cy={CENTER.y} rx="121" ry="63" fill="#0F1A23" stroke={ref('gold')} strokeWidth="2.5" />
            {Array.from({ length: POCKETS }, (_, index) => (
                <path
                    key={index}
                    d={pocketPath(index)}
                    fill={index === WINNING_POCKET ? '#35E3A0' : index % 2 ? '#1D3242' : '#13222E'}
                    stroke="#0B1117"
                    strokeWidth="1"
                />
            ))}
            <ellipse cx={CENTER.x} cy={CENTER.y} rx="62" ry="32" fill="#14212B" stroke={ref('gold')} strokeWidth="1.5" />
            <path d={`M${CENTER.x - 52} ${CENTER.y} H${CENTER.x + 52} M${CENTER.x} ${CENTER.y - 26} V${CENTER.y + 26}`} stroke={ref('gold')} strokeWidth="2.5" strokeLinecap="round" />
            <path d={`M${CENTER.x - 8} ${CENTER.y + 2} v-16 a8 4 0 0 1 16 0 v16 Z`} fill="#C9953B" />
            <ellipse cx={CENTER.x} cy={CENTER.y - 14} rx="8" ry="4" fill={ref('gold')} />
            <circle cx="420" cy="150" r="4.5" fill="#F4F7FA" />

            <path d={CHIP_SIDE_PATH} fill="#1C2F3E" />
            <ellipse cx="148" cy="146" rx="58" ry="26" fill="#14212B" stroke="#2C455A" strokeWidth="1" />
            <ellipse cx="148" cy="146" rx="50" ry="22" fill="none" stroke={ref('gold')} strokeWidth="3" strokeDasharray="10 8" />
            <ellipse cx="148" cy="146" rx="36" ry="16" fill="#0F1A23" stroke="#35E3A0" strokeWidth="1.2" />
            <g transform="translate(148 146) scale(1.25 0.575)" fill={ref('clover')}>
                {[45, 135, 225, 315].map((angle) => (
                    <ellipse key={angle} cx="0" cy="-9" rx="6" ry="9" transform={`rotate(${angle})`} />
                ))}
            </g>
            </g>

            <g transform="translate(232 22) rotate(-12)">
                <rect x="4" y="5" width="64" height="88" rx="8" fill="#1C2F3E" />
                <rect width="64" height="88" rx="8" fill="#EEF4F8" />
                <path d="M32 30 L44 44 L32 58 L20 44 Z" fill="#35E3A0" />
                <path d="M32 30 L44 44 L32 44 Z" fill="#1FB87E" />
                <path d="M10 10 l5 5 l-5 5 l-5 -5 Z" fill="#C9953B" />
            </g>

            <path d="M318 44 l4 9 9 4 -9 4 -4 9 -4 -9 -9 -4 9 -4 Z" fill="#F4C568" />
            <path d="M206 58 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3 Z" fill="#35E3A0" />
            <path d="M486 62 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 Z" fill="#35E3A0" />
            <path d="M300 22 l12 -10 M326 30 l14 -4 M196 84 l-12 4" stroke="#F4C568" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
    )
}
