// The king and pawn logo, drawn in the active theme's colors.
export default function Logo({ className }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
            <rect width="100" height="100" rx="22" fill="var(--logo-bg)" />
            <rect
                x="1.5"
                y="1.5"
                width="97"
                height="97"
                rx="20.5"
                fill="none"
                stroke="var(--logo-ring)"
                strokeWidth="3"
            />
            <g fill="var(--logo-mark)" transform="translate(42 86) scale(0.84) translate(-50 -91)">
                <rect x="47" y="6" width="6" height="18" rx="1" />
                <rect x="41" y="11" width="18" height="6" rx="1" />
                <rect x="34" y="25" width="32" height="5" rx="2.5" />
                <path d="M35.5 30H64.5L59 44H41Z" />
                <rect x="37" y="44" width="26" height="5" rx="2.5" />
                <rect x="40.5" y="49" width="19" height="3" rx="1.5" />
                <path d="M41.5 52C41.5 66 36.5 74 33 80H67C63.5 74 58.5 66 58.5 52Z" />
                <rect x="28" y="80" width="44" height="5" rx="2.5" />
                <rect x="25" y="85" width="50" height="6" rx="3" />
            </g>
            <g
                fill="var(--logo-mark)"
                stroke="var(--logo-bg)"
                strokeWidth="6"
                strokeLinejoin="round"
                paintOrder="stroke"
                transform="translate(65 88) scale(0.84) translate(-50 -91)"
            >
                <circle cx="50" cy="52" r="11" />
                <rect x="38" y="62" width="24" height="5" rx="2.5" />
                <path d="M42.5 67C42.5 76 38.5 81 36 84H64C61.5 81 57.5 76 57.5 67Z" />
                <rect x="31" y="84" width="38" height="7" rx="3" />
            </g>
        </svg>
    )
}