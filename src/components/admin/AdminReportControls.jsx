import { Link } from 'react-router-dom'
import { ReportControls, ReportError } from '../ReportControls'
import { formatCurrency } from '../../utils/formatters'

const field =
  'border border-slate-200 bg-white px-3 py-2 rounded-lg text-sm text-slate-800'

export function AdminReportControls({ model }) {
  const { view, missing, report } = model
  const dateLabel =
    view === 'user'
      ? 'History uses application dates. Earnings use listing dates, falling back to application dates.'
      : view === 'ipos'
        ? 'Only completed IPOs are filtered by listing date.'
        : 'By listing date'
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {missing ? (
          <button
            type="button"
            className={field}
            onClick={() => model.selectMissing(false)}
          >
            ← Back to period
          </button>
        ) : (
          <ReportControls
            model={{ ...model, report: model.years, dateLabel }}
          />
        )}
        {view !== 'user' && (
          <button
            type="button"
            aria-pressed={missing}
            onClick={() => model.selectMissing(!missing)}
            className={
              missing ? 'btn btn-sm btn-primary' : 'btn btn-sm btn-secondary'
            }
          >
            Date Missing {report && '(' + report.missing + ')'}
          </button>
        )}
        {['reports', 'performance'].includes(view) && (
          <>
            <select
              className={field}
              aria-label="Market segment"
              value={model.segment}
              onChange={(e) => model.selectSegment(e.target.value)}
            >
              <option value="All">All segments</option>
              <option>Mainboard</option>
              <option>SME</option>
            </select>
            <input
              type="search"
              aria-label="Search IPOs"
              placeholder="Search by name or code"
              className={field}
              value={model.search}
              onChange={(e) => model.selectSearch(e.target.value)}
            />
          </>
        )}
      </div>
      {missing && (
        <p className="text-sm text-amber-800">
          These IPOs have no listing date. They are included in All Time only.
        </p>
      )}
      {model.error && <ReportError model={model} />}
    </div>
  )
}

export function ScheduleLink({ ipo }) {
  return (
    <Link
      className="text-xs font-semibold text-amber-700 underline"
      to={'/admin/ipos/' + ipo.id}
    >
      Edit schedule
    </Link>
  )
}

export function SettlementTotals({ report }) {
  const s = report.summary
  const metrics = [
    ['Gross profit / loss', s.gross, s.grossCount],
    ['Selling charges', s.charges, s.grossCount],
    ['Tax reserve', s.tax, s.settled],
    ['Distributable profit', s.distributable, s.settled],
  ]
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
        <strong>{report.total} completed</strong>
        <span>{s.settled} settled</span>
        <span>No one applied ({s.empty})</span>
        {s.incomplete > 0 && (
          <span className="text-amber-700">
            {s.incomplete} missing or incomplete settlements
          </span>
        )}
      </div>
      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map(([title, amount, count]) => (
          <div key={title}>
            <dt className="text-xs font-semibold text-slate-500">{title}</dt>
            <dd
              className={
                'text-xl font-bold ' +
                (amount < 0 ? 'text-rose-700' : 'text-slate-900')
              }
            >
              {amount == null ? '—' : formatCurrency(amount)}
            </dd>
            <dd className="text-xs text-slate-500">
              {count} of {report.total} IPOs
            </dd>
          </div>
        ))}
      </dl>
      {s.settled > s.grossCount && (
        <p className="text-xs text-slate-600">
          Some reports contain only saved participant results. Gross profit and
          charges are unavailable for those IPOs.
        </p>
      )}
    </section>
  )
}
