import { Link } from 'react-router-dom'
import { ADMIN_CARD } from '../../utils/adminUi'

export default function StatCard({
  label,
  value,
  sub,
  icon,
  tint,
  color = 'text-slate-900',
  to,
  children,
}) {
  const Card = to ? Link : 'div'
  return (
    <Card
      to={to}
      className={`${ADMIN_CARD} flex min-w-0 flex-col p-4 2xl:p-5 [container-type:inline-size] ${to ? 'group hover:border-emerald-300 hover:shadow-md transition focus-visible:outline-emerald-600' : ''}`}
    >
      <div className="flex h-8 items-center gap-1.5">
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-lg ${tint}`}
        >
          <svg
            viewBox="0 0 24 24"
            className="size-[18px]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d={icon} />
          </svg>
        </span>
        <p className="text-[clamp(0.75rem,6.5cqw,0.8125rem)] font-semibold leading-4 text-slate-600">
          {label}
        </p>
        {to && (
          <svg
            className="ml-auto size-4 shrink-0 text-slate-400 group-hover:text-emerald-600"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 18 18 6M7 6h11v11" />
          </svg>
        )}
        {children}
      </div>
      {/* Reserve the same line height for counts and amounts, shrinking only long values. */}
      <p
        className={`mt-3 whitespace-nowrap text-3xl font-bold leading-10 tracking-tight tabular-nums ${color}`}
        style={{ fontSize: `min(1.875rem, ${160 / String(value).length}cqw)` }}
      >
        {value}
      </p>
      <p className="mt-auto pt-1 text-xs font-medium leading-5 text-slate-500">
        {sub}
      </p>
    </Card>
  )
}
