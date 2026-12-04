/** Application brand: "IPO Tracer" with the tagline "Track • Analyze • Invest" and the chart-line icon. */

export const APP_NAME = 'IPO Tracer'
export const APP_TAGLINE = 'Track • Analyze • Invest'

/** The chart-line glyph (axes plus a rising line). Uses currentColor. */
export function ChartLineIcon({ className = 'w-5 h-5' }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d="M3 3v18h18"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
      />
      <path
        d="M7 15l4-4 3 3 6-7"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
      />
      <path
        d="M16.5 7H20v3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
      />
    </svg>
  )
}

/** Rounded gradient square holding the chart-line icon. `size` is a Tailwind size pair, e.g. "w-10 h-10". */
export function LogoMark({
  size = 'w-10 h-10',
  iconSize = 'w-5 h-5',
  className = '',
}) {
  return (
    <div
      className={`${size} rounded-xl bg-gradient-to-tr from-emerald-600 to-emerald-400 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 flex-shrink-0 ${className}`}
    >
      <ChartLineIcon className={iconSize} />
    </div>
  )
}

/**
 * Logo + name + tagline.
 *  tone "light" = for white backgrounds (dark name), "dark" = for dark backgrounds (white name).
 *  showTagline can be turned off for very tight spaces.
 */
export default function Brand({
  tone = 'light',
  size = 'w-10 h-10',
  iconSize = 'w-5 h-5',
  showTagline = true,
  className = '',
}) {
  return (
    <span className={`flex items-center gap-3 ${className}`}>
      <LogoMark size={size} iconSize={iconSize} />
      <span className="flex flex-col text-left">
        <span
          className={`text-xl font-extrabold tracking-tight leading-none uppercase ${tone === 'dark' ? 'text-white' : 'text-slate-900'}`}
        >
          IPO{' '}
          <span
            className={
              tone === 'dark' ? 'text-emerald-500' : 'text-emerald-600'
            }
          >
            Tracer
          </span>
        </span>
        {showTagline && (
          <span className="text-[10px] font-semibold text-slate-400 tracking-wider mt-1 uppercase">
            {APP_TAGLINE}
          </span>
        )}
      </span>
    </span>
  )
}
