import { useId } from 'react'

type ZenBoardLogoProps = {
  variant?: 'light' | 'dark'
  compact?: boolean
}

export function ZenBoardLogo({ variant = 'light', compact = false }: ZenBoardLogoProps) {
  const uid = useId().replace(/:/g, '')
  const badgeBgId = `zb-badge-${uid}`
  const barFlowId = `zb-flow-${uid}`
  const barCyanId = `zb-cyan-${uid}`
  const sparkleId = `zb-sparkle-${uid}`

  const isDark = variant === 'dark'

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-[13px] transition-transform duration-200 ${
          isDark
            ? 'bg-white/10 ring-1 ring-white/25 shadow-[0_8px_24px_rgba(2,132,199,0.28)] backdrop-blur-md'
            : 'bg-gradient-to-br from-[#064E3B] via-[#065F46] to-[#0E7490] ring-1 ring-emerald-500/25 shadow-[0_10px_24px_rgba(6,78,59,0.22)]'
        }`}
      >
        <svg
          width="34"
          height="34"
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={badgeBgId} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.22" />
            </linearGradient>
            <linearGradient id={barFlowId} x1="7" y1="9" x2="33" y2="31" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="50%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#0EA5E9" />
            </linearGradient>
            <linearGradient id={barCyanId} x1="25" y1="8" x2="33" y2="24" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0EA5E9" />
            </linearGradient>
            <linearGradient id={sparkleId} x1="27" y1="22" x2="36" y2="33" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A7F3D0" />
              <stop offset="100%" stopColor="#E0F2FE" />
            </linearGradient>
          </defs>

          <rect x="2" y="2" width="36" height="36" rx="10" fill={`url(#${badgeBgId})`} />

          {/* Staggered Kanban bar 1 (Backlog) */}
          <rect x="7.5" y="10" width="6.2" height="20" rx="3.1" fill="#10B981" />
          <rect x="9.1" y="12.2" width="3" height="2.4" rx="1.2" fill="#A7F3D0" fillOpacity="0.85" />

          {/* Staggered Kanban bar 2 (In Progress) */}
          <rect x="16.9" y="14.5" width="6.2" height="15.5" rx="3.1" fill={`url(#${barFlowId})`} />
          <rect x="18.5" y="16.6" width="3" height="2.4" rx="1.2" fill="#CCFBF1" fillOpacity="0.9" />

          {/* Staggered Kanban bar 3 (Completed card) */}
          <rect x="26.3" y="8.5" width="6.2" height="12.5" rx="3.1" fill={`url(#${barCyanId})`} />
          <rect x="27.9" y="10.6" width="3" height="2.2" rx="1.1" fill="#E0F2FE" fillOpacity="0.95" />

          {/* Upward checkmark symbolizing completed flow */}
          <path
            d="M25.2 26.8L28.1 29.7L34.3 23.2"
            stroke={`url(#${sparkleId})`}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Subtle completion sparkle accent */}
          <path
            d="M34.2 7.2L34.8 9L36.6 9.6L34.8 10.2L34.2 12L33.6 10.2L31.8 9.6L33.6 9L34.2 7.2Z"
            fill="#A7F3D0"
          />
        </svg>
      </div>

      {!compact && (
        <div className="flex flex-col leading-none">
          <span
            className={`text-[19px] font-bold tracking-tight ${
              isDark ? 'text-white' : 'text-[#0F172A]'
            }`}
          >
            Zen
            <span
              className={`bg-gradient-to-r bg-clip-text text-transparent ${
                isDark ? 'from-[#6EE7B7] to-[#7DD3FC]' : 'from-[#10B981] to-[#0EA5E9]'
              }`}
            >
              Board
            </span>
          </span>
        </div>
      )}
    </div>
  )
}
