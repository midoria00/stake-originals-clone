import { useId } from 'react'

// Exclusive 2.5D vector illustration system for Sorte no Play Premium Esmeralda.
// Built strictly from geometric forms, perspective planes, brand clover geometry,
// selective SourceAlpha-clipped grain, and zero characters. Decorative by default.
function useIllustrationIds() {
    const uid = useId().replace(/:/g, '')
    return {
        id: (name) => `${uid}-${name}`,
        ref: (name) => `url(#${uid}-${name})`,
    }
}

function SharedDefs({ id }) {
    return (
        <defs>
            <linearGradient id={id('emerald')} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#6DF2BE" />
                <stop offset="1" stopColor="#35E3A0" />
            </linearGradient>
            <linearGradient id={id('gold')} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#F9D98E" />
                <stop offset="1" stopColor="#C9953B" />
            </linearGradient>
            <linearGradient id={id('slate')} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#25394A" />
                <stop offset="1" stopColor="#13212D" />
            </linearGradient>
            <filter id={id('grain')}>
                <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" result="noise" />
                <feColorMatrix in="noise" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.28 -0.09" result="speckle" />
                <feComposite in="speckle" in2="SourceAlpha" operator="in" result="grain" />
                <feMerge>
                    <feMergeNode in="SourceGraphic" />
                    <feMergeNode in="grain" />
                </feMerge>
            </filter>
        </defs>
    )
}

function CloverSymbol({ cx = 0, cy = 0, scale = 1, fill = '#35E3A0' }) {
    return (
        <g transform={`translate(${cx} ${cy}) scale(${scale})`} fill={fill}>
            {[45, 135, 225, 315].map((angle) => (
                <ellipse key={angle} cx="0" cy="-8" rx="5.2" ry="7.8" transform={`rotate(${angle})`} />
            ))}
        </g>
    )
}

export function SportsIllustration({ className = '' }) {
    const { id, ref } = useIllustrationIds()
    return (
        <svg className={className} viewBox="0 0 160 120" fill="none" aria-hidden="true" focusable="false">
            <SharedDefs id={id} />
            <ellipse cx="80" cy="96" rx="46" ry="9" fill="#060A0F" opacity="0.45" />
            <path d="M24 84 A64 38 0 0 1 136 84" stroke="#243848" strokeWidth="2" strokeDasharray="5 5" />
            <g filter={ref('grain')}>
                <circle cx="76" cy="56" r="28" fill={ref('slate')} stroke="#324B5E" strokeWidth="1.5" />
                <polygon points="76,41 87,49 83,62 69,62 65,49" fill={ref('emerald')} />
                <path d="M76 28 V41 M87 49 L101 44 M83 62 L92 75 M69 62 L60 75 M65 49 L51 44" stroke="#35E3A0" strokeWidth="1.8" strokeOpacity="0.65" />
            </g>
            <g transform="translate(116 34) rotate(12)">
                <rect x="0" y="0" width="26" height="32" rx="6" fill="#1C2F3E" stroke={ref('gold')} strokeWidth="1.5" />
                <path d="M8 12 H18 M8 18 H15 M8 24 H17" stroke="#F4F7FA" strokeWidth="2" strokeLinecap="round" />
            </g>
            <path d="M36 32 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3 Z" fill="#F4C568" />
        </svg>
    )
}

export function CatalogIllustration({ className = '' }) {
    const { id, ref } = useIllustrationIds()
    return (
        <svg className={className} viewBox="0 0 160 120" fill="none" aria-hidden="true" focusable="false">
            <SharedDefs id={id} />
            <ellipse cx="80" cy="98" rx="44" ry="8" fill="#060A0F" opacity="0.45" />
            <g transform="translate(38 24) rotate(-14)">
                <rect x="4" y="4" width="44" height="62" rx="7" fill="#1A2A36" />
                <rect width="44" height="62" rx="7" fill="#EEF4F8" />
                <path d="M22 20 L31 31 L22 42 L13 31 Z" fill="#35E3A0" />
            </g>
            <g filter={ref('grain')}>
                <path d="M62 72 v10 a34 15 0 0 0 68 0 v-10 Z" fill="#182A37" />
                <ellipse cx="96" cy="72" rx="34" ry="15" fill={ref('slate')} stroke={ref('gold')} strokeWidth="2" />
                <ellipse cx="96" cy="72" rx="22" ry="10" fill="#0B1117" stroke="#35E3A0" strokeWidth="1.2" />
                <g transform="translate(96 72) scale(0.95 0.44)">
                    <CloverSymbol fill="#35E3A0" />
                </g>
            </g>
            <path d="M122 26 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3 Z" fill="#F4C568" />
        </svg>
    )
}

export function WalletIllustration({ className = '' }) {
    const { id, ref } = useIllustrationIds()
    return (
        <svg className={className} viewBox="0 0 160 120" fill="none" aria-hidden="true" focusable="false">
            <SharedDefs id={id} />
            <ellipse cx="78" cy="96" rx="48" ry="8" fill="#060A0F" opacity="0.45" />
            <g filter={ref('grain')}>
                <rect x="30" y="34" width="84" height="54" rx="10" fill={ref('slate')} stroke="#354E63" strokeWidth="1.5" />
                <path d="M30 46 H114" stroke="#0B1117" strokeWidth="2" />
                <rect x="86" y="54" width="34" height="18" rx="6" fill="#1C2F3E" stroke={ref('gold')} strokeWidth="1.5" />
                <circle cx="96" cy="63" r="3.5" fill="#35E3A0" />
                <path d="M108 72 v8 a16 7 0 0 0 32 0 v-8 Z" fill="#B5832E" />
                <ellipse cx="124" cy="72" rx="16" ry="7" fill={ref('gold')} />
                <path d="M108 58 v8 a16 7 0 0 0 32 0 v-8 Z" fill="#1F9D6D" />
                <ellipse cx="124" cy="58" rx="16" ry="7" fill={ref('emerald')} />
            </g>
            <path d="M44 22 l2.5 5 5 2.5 -5 2.5 -2.5 5 -2.5 -5 -5 -2.5 5 -2.5 Z" fill="#35E3A0" />
        </svg>
    )
}

export function ControlsIllustration({ className = '' }) {
    const { id, ref } = useIllustrationIds()
    return (
        <svg className={className} viewBox="0 0 160 120" fill="none" aria-hidden="true" focusable="false">
            <SharedDefs id={id} />
            <g filter={ref('grain')}>
                <rect x="28" y="24" width="104" height="72" rx="12" fill={ref('slate')} stroke="#2D4456" strokeWidth="1.5" />
            </g>
            <line x1="44" y1="45" x2="116" y2="45" stroke="#2D4456" strokeWidth="4" strokeLinecap="round" />
            <line x1="44" y1="45" x2="88" y2="45" stroke="#35E3A0" strokeWidth="4" strokeLinecap="round" />
            <circle cx="90" cy="45" r="7" fill={ref('emerald')} stroke="#0B1117" strokeWidth="2" />
            <line x1="44" y1="68" x2="116" y2="68" stroke="#2D4456" strokeWidth="4" strokeLinecap="round" />
            <line x1="44" y1="68" x2="68" y2="68" stroke="#F4C568" strokeWidth="4" strokeLinecap="round" />
            <circle cx="68" cy="68" r="7" fill={ref('gold')} stroke="#0B1117" strokeWidth="2" />
        </svg>
    )
}

export function SecurityIllustration({ className = '' }) {
    const { id, ref } = useIllustrationIds()
    return (
        <svg className={className} viewBox="0 0 160 120" fill="none" aria-hidden="true" focusable="false">
            <SharedDefs id={id} />
            <ellipse cx="80" cy="100" rx="34" ry="7" fill="#060A0F" opacity="0.45" />
            <g filter={ref('grain')}>
                <path d="M80 18 L118 32 V58 C118 79 101 94 80 102 C59 94 42 79 42 58 V32 Z" fill={ref('slate')} stroke={ref('emerald')} strokeWidth="2" />
                <path d="M80 26 L110 37 V58 C110 74 96 86 80 93 V26 Z" fill="#182A37" />
            </g>
            <CloverSymbol cx={80} cy={58} scale={1.15} fill={ref('emerald')} />
            <circle cx="122" cy="28" r="4" fill="#F4C568" />
        </svg>
    )
}

export function VerificationIllustration({ className = '' }) {
    const { id, ref } = useIllustrationIds()
    return (
        <svg className={className} viewBox="0 0 160 120" fill="none" aria-hidden="true" focusable="false">
            <SharedDefs id={id} />
            <g filter={ref('grain')} transform="translate(26 28) rotate(-6)">
                <rect width="84" height="56" rx="9" fill={ref('slate')} stroke="#354E63" strokeWidth="1.5" />
                <rect x="10" y="12" width="22" height="26" rx="4" fill="#233747" />
                <circle cx="21" cy="21" r="5" fill="#35E3A0" />
                <path d="M13 34 C13 29 29 29 29 34" fill="#35E3A0" />
                <line x1="40" y1="18" x2="72" y2="18" stroke="#F4F7FA" strokeWidth="3" strokeLinecap="round" />
                <line x1="40" y1="28" x2="66" y2="28" stroke="#9DB1C2" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="40" y1="38" x2="58" y2="38" stroke="#9DB1C2" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            <polygon points="88,46 128,32 128,64" fill="#35E3A0" fillOpacity="0.18" />
            <circle cx="124" cy="48" r="14" fill="#14212B" stroke={ref('gold')} strokeWidth="2" />
            <path d="M118 48 l4 4 8 -9" stroke="#35E3A0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

export function HelpIllustration({ className = '' }) {
    const { id, ref } = useIllustrationIds()
    return (
        <svg className={className} viewBox="0 0 160 120" fill="none" aria-hidden="true" focusable="false">
            <SharedDefs id={id} />
            <ellipse cx="80" cy="98" rx="42" ry="8" fill="#060A0F" opacity="0.45" />
            <g filter={ref('grain')}>
                <circle cx="80" cy="56" r="34" fill={ref('slate')} stroke="#354E63" strokeWidth="2" />
                <circle cx="80" cy="56" r="26" fill="#0F1A23" stroke="#35E3A0" strokeWidth="1.2" strokeDasharray="4 4" />
                <polygon points="80,34 89,56 80,52 71,56" fill={ref('emerald')} />
                <polygon points="80,78 89,56 80,60 71,56" fill={ref('gold')} />
                <circle cx="80" cy="56" r="3.5" fill="#F4F7FA" />
            </g>
        </svg>
    )
}

export function EmptyStateIllustration({ className = '' }) {
    const { id, ref } = useIllustrationIds()
    return (
        <svg className={className} viewBox="0 0 160 120" fill="none" aria-hidden="true" focusable="false">
            <SharedDefs id={id} />
            <ellipse cx="80" cy="98" rx="42" ry="7" fill="#060A0F" opacity="0.4" />
            <g filter={ref('grain')} transform="translate(36 22) rotate(-7)">
                <rect width="60" height="72" rx="8" fill={ref('slate')} stroke="#324B5E" strokeWidth="1.5" />
                <line x1="12" y1="22" x2="46" y2="22" stroke="#2D4456" strokeWidth="3" strokeLinecap="round" />
                <line x1="12" y1="34" x2="40" y2="34" stroke="#2D4456" strokeWidth="3" strokeLinecap="round" />
                <line x1="12" y1="46" x2="32" y2="46" stroke="#2D4456" strokeWidth="3" strokeLinecap="round" />
            </g>
            <g transform="translate(88 46)">
                <circle cx="16" cy="16" r="16" fill="#0F1A23" stroke={ref('emerald')} strokeWidth="2.5" />
                <line x1="27" y1="27" x2="39" y2="39" stroke={ref('gold')} strokeWidth="4.5" strokeLinecap="round" />
            </g>
        </svg>
    )
}

export function StatusIllustration({ variant = 'success', className = '' }) {
    const { id, ref } = useIllustrationIds()
    const isError = variant === 'error'
    return (
        <svg className={className} viewBox="0 0 160 120" fill="none" aria-hidden="true" focusable="false">
            <SharedDefs id={id} />
            <ellipse cx="80" cy="98" rx="38" ry="7" fill="#060A0F" opacity="0.4" />
            <g filter={ref('grain')}>
                <circle cx="80" cy="56" r="32" fill={ref('slate')} stroke={isError ? '#FF7B8A' : '#35E3A0'} strokeWidth="2.2" />
            </g>
            {isError ? (
                <path d="M68 44 L92 68 M92 44 L68 68" stroke="#FF7B8A" strokeWidth="5" strokeLinecap="round" />
            ) : (
                <path d="M65 56 L75 66 L96 45" stroke="#35E3A0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            )}
            <path d="M122 30 l2.5 5 5 2.5 -5 2.5 -2.5 5 -2.5 -5 -5 -2.5 5 -2.5 Z" fill="#F4C568" />
        </svg>
    )
}

export function ResponsibleGamingIllustration({ className = '' }) {
    const { id, ref } = useIllustrationIds()
    return (
        <svg className={className} viewBox="0 0 160 120" fill="none" aria-hidden="true" focusable="false">
            <SharedDefs id={id} />
            <ellipse cx="80" cy="100" rx="40" ry="7" fill="#060A0F" opacity="0.45" />
            <g filter={ref('grain')}>
                <rect x="50" y="22" width="60" height="7" rx="3.5" fill={ref('gold')} />
                <rect x="50" y="88" width="60" height="7" rx="3.5" fill={ref('gold')} />
                <path d="M58 29 C58 49 74 53 80 58 C86 53 102 49 102 29 Z" fill={ref('slate')} stroke="#354E63" strokeWidth="1.5" />
                <path d="M58 88 C58 68 74 64 80 59 C86 64 102 68 102 88 Z" fill={ref('slate')} stroke="#354E63" strokeWidth="1.5" />
                <path d="M66 86 C68 76 75 74 80 71 C85 74 92 76 94 86 Z" fill={ref('emerald')} />
            </g>
            <circle cx="80" cy="44" r="5" fill="#F4C568" />
        </svg>
    )
}

// Wide editorial hero artwork for HomePage (replaces 500 KB JPEG hero slides).
export function HeroStageIllustration({ variant = 'emerald', className = '' }) {
    const { id, ref } = useIllustrationIds()
    const isSports = variant === 'sports'
    return (
        <svg className={className} viewBox="0 0 480 260" fill="none" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
            <SharedDefs id={id} />
            <ellipse cx="275" cy="132" rx="165" ry="102" fill="none" stroke="#1E3140" strokeOpacity="0.65" />
            <ellipse cx="275" cy="132" rx="124" ry="76" fill="none" stroke="#1E3140" strokeOpacity="0.8" />
            {isSports ? (
                <>
                    <g filter={ref('grain')}>
                        <path d="M170 198 H392 L416 74 H194 Z" fill="#13222E" stroke="#284154" strokeWidth="1.5" />
                        <line x1="293" y1="74" x2="270" y2="198" stroke="#35E3A0" strokeOpacity="0.4" strokeWidth="1.5" />
                        <ellipse cx="282" cy="136" rx="34" ry="20" stroke="#35E3A0" strokeOpacity="0.45" strokeWidth="1.5" />
                        <circle cx="290" cy="122" r="44" fill={ref('slate')} stroke={ref('emerald')} strokeWidth="2" />
                        <polygon points="290,101 307,113 301,133 279,133 273,113" fill={ref('emerald')} />
                    </g>
                    <g transform="translate(132 76) rotate(-10)">
                        <rect width="74" height="86" rx="10" fill="#1A2B38" stroke={ref('gold')} strokeWidth="1.5" />
                        <text x="16" y="34" fill="#F4C568" fontSize="11" fontWeight="800" fontFamily="sans-serif">AO VIVO</text>
                        <text x="16" y="64" fill="#F4F7FA" fontSize="22" fontWeight="800" fontFamily="sans-serif">2 : 1</text>
                    </g>
                    <path d="M368 48 l4 8 8 4 -8 4 -4 8 -4 -8 -8 -4 8 -4 Z" fill="#F4C568" />
                </>
            ) : (
                <>
                    <ellipse cx="290" cy="212" rx="126" ry="14" fill="#05090D" opacity="0.5" />
                    <g filter={ref('grain')}>
                        <path d="M168 148 v16 a122 58 0 0 0 244 0 v-16 Z" fill="#111E28" />
                        <ellipse cx="290" cy="148" rx="122" ry="58" fill={ref('slate')} stroke={ref('gold')} strokeWidth="2.5" />
                        <ellipse cx="290" cy="148" rx="88" ry="42" fill="#0C151D" stroke="#2D4557" strokeWidth="1.5" />
                        <g transform="translate(290 148) scale(2.1 1.0)">
                            <CloverSymbol fill={ref('emerald')} />
                        </g>
                    </g>
                    <g transform="translate(130 42) rotate(-14)">
                        <rect x="4" y="5" width="66" height="92" rx="9" fill="#1A2C3B" />
                        <rect width="66" height="92" rx="9" fill="#F4F7FA" />
                        <CloverSymbol cx={33} cy={46} scale={1.15} fill="#35E3A0" />
                    </g>
                    <g transform="translate(362 56)">
                        <path d="M0 24 v10 a34 15 0 0 0 68 0 v-10 Z" fill="#B5832E" />
                        <ellipse cx="34" cy="24" rx="34" ry="15" fill={ref('gold')} />
                        <ellipse cx="34" cy="24" rx="22" ry="10" fill="#14212B" />
                    </g>
                    <path d="M234 38 l4 8 8 4 -8 4 -4 8 -4 -8 -8 -4 8 -4 Z" fill="#F4C568" />
                    <path d="M424 108 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3 Z" fill="#35E3A0" />
                </>
            )}
        </svg>
    )
}
