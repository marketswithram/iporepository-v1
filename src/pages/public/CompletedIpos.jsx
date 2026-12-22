import { useEffect, useState } from 'react'
import {
  Link,
  Navigate,
  useLocation,
  useParams,
  useSearchParams,
} from 'react-router-dom'
import {
  ARCHIVE_PAGE_SIZE,
  getCompletedIpos,
  getCompletedIpoYears,
} from '../../services/ipoService'
import { formatDate } from '../../utils/formatters'
import {
  changeClass,
  formatPrice,
  formatSignedPercent,
} from '../../utils/listingPerformance'

const segments = ['All', 'Mainboard', 'SME']
const outcomes = [
  { key: 'positive', label: 'Positive', color: 'bg-emerald-500' },
  { key: 'negative', label: 'Negative', color: 'bg-rose-500' },
  { key: 'flat', label: 'Flat', color: 'bg-slate-400' },
  { key: 'pending', label: 'Pending', color: 'bg-amber-400' },
]
const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
const fieldStyle =
  'rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 focus:ring-2 focus:ring-emerald-500'

function Performer({ label, name, gain }) {
  return (
    <div className="grid grid-cols-[3rem_1fr_auto] items-baseline gap-2 text-sm">
            <span className="text-slate-500">{label}</span>     {' '}
      <span className="font-medium text-slate-800 break-words min-w-0">
        {name ?? '—'}
      </span>
           {' '}
      <span className={changeClass(gain)}>{formatSignedPercent(gain)}</span> 
       {' '}
    </div>
  )
}

function YearCard({ stats, segmentQuery }) {
  const year = stats.listing_year
  return (
    <Link
      to={`/completed-ipos/${year ?? 'undated'}${segmentQuery}`}
      className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm hover:border-emerald-400 hover:shadow-md transition focus-visible:ring-2 focus-visible:ring-emerald-500 tabular-nums"
    >
           {' '}
      <div className="flex items-center justify-between gap-3">
               {' '}
        <h2 className="text-2xl font-bold text-slate-900">
          {year ?? 'Listing date missing'}
        </h2>
               {' '}
        <span className="text-sm text-slate-600">
          {stats.total} {stats.total === 1 ? 'IPO' : 'IPOs'}
        </span>
             {' '}
      </div>
           {' '}
      <div>
               {' '}
        <div
          className="flex h-2 overflow-hidden rounded-full"
          aria-hidden="true"
        >
                   {' '}
          {outcomes.map(({ key, color }) => (
            <div
              className={color}
              key={key}
              style={{ width: `${(100 * stats[key]) / stats.total}%` }}
            />
          ))}
                 {' '}
        </div>
               {' '}
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                   {' '}
          {outcomes.map(({ key, label, color }) => (
            <div key={key}>
                           {' '}
              <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                               {' '}
                <span className={`h-2 w-2 rounded-full ${color}`} />
                {label}             {' '}
              </dt>
                           {' '}
              <dd className="text-lg font-semibold text-slate-900 mt-1">
                {stats[key]}
              </dd>
                         {' '}
            </div>
          ))}
                 {' '}
        </dl>
             {' '}
      </div>
           {' '}
      <dl className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl text-xs text-slate-600">
               {' '}
        <div>
                    <dt>Success rate</dt>         {' '}
          <dd className="text-xl font-bold text-slate-900 mt-1">
                       {' '}
            {stats.success_rate == null ? '—' : `${stats.success_rate}%`}       
             {' '}
          </dd>
                 {' '}
        </div>
               {' '}
        <div>
                    <dt>Average listing gain</dt>         {' '}
          <dd
            className={`text-xl font-bold mt-1 ${changeClass(stats.average_gain)}`}
          >
                        {formatSignedPercent(stats.average_gain)}         {' '}
          </dd>
                 {' '}
        </div>
             {' '}
      </dl>
           {' '}
      <div className="space-y-2">
               {' '}
        <Performer label="Best" name={stats.best_name} gain={stats.best_gain} />
               {' '}
        <Performer
          label="Worst"
          name={stats.worst_name}
          gain={stats.worst_gain}
        />
             {' '}
      </div>
           {' '}
      <span className="mt-auto pt-4 border-t border-slate-100 text-sm font-semibold text-emerald-700">
                {year ? `View ${year} IPOs` : 'View undated IPOs'} →      {' '}
      </span>
         {' '}
    </Link>
  )
}

function ArchiveTable({ rows }) {
  const { pathname, search } = useLocation()
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
           {' '}
      <table className="w-full text-sm text-right text-slate-700 whitespace-nowrap tabular-nums">
               {' '}
        <thead className="bg-slate-50 text-xs text-slate-600">
                   {' '}
          <tr>
                       {' '}
            {[
              'IPO',
              'Listing date',
              'Issue price',
              'List price',
              'Listing gain',
              'Day 3 GMP %',
              'Details',
            ].map((label) => (
              <th key={label} scope="col" className="px-4 py-4 first:text-left">
                {label}
              </th>
            ))}
                     {' '}
          </tr>
                 {' '}
        </thead>
               {' '}
        <tbody className="divide-y divide-slate-100">
                   {' '}
          {rows.map((row) => (
            <tr key={row.ipo_id} className="hover:bg-slate-50">
                           {' '}
              <th
                scope="row"
                className="px-4 py-3 text-left font-semibold text-slate-900 whitespace-normal min-w-52"
              >
                               {' '}
                <Link
                  to={`/ipos/${row.ipo_id}`}
                  state={{ archiveLink: pathname + search }}
                  className="hover:text-emerald-700 hover:underline"
                >
                                    {row.ipo_name}               {' '}
                </Link>
                               {' '}
                <div className="mt-1 text-xs font-normal text-slate-500">
                                    {row.ipo_code}
                  {row.segment && ` · ${row.segment}`}               {' '}
                </div>
                             {' '}
              </th>
                           {' '}
              <td className="px-4 py-3">{formatDate(row.listing_date)}</td>     
                     {' '}
              <td className="px-4 py-3">{formatPrice(row.issue_price)}</td>     
                     {' '}
              <td className="px-4 py-3">{formatPrice(row.list_price)}</td>     
                     {' '}
              <td
                className={`px-4 py-3 ${changeClass(row.listing_gain_percent)}`}
              >
                               {' '}
                {row.listing_gain_percent == null
                  ? 'Pending'
                  : formatSignedPercent(row.listing_gain_percent)}
                             {' '}
              </td>
                           {' '}
              <td
                className={`px-4 py-3 ${changeClass(row.day3_performance_percent)}`}
              >
                               {' '}
                {formatSignedPercent(row.day3_performance_percent)}           
                 {' '}
              </td>
                           {' '}
              <td className="px-4 py-3">
                               {' '}
                <Link
                  to={`/ipos/${row.ipo_id}`}
                  state={{ archiveLink: pathname + search }}
                  aria-label={`View details for ${row.ipo_name}`}
                  className="font-semibold text-emerald-700 hover:underline"
                >
                                    View →                {' '}
                </Link>
                             {' '}
              </td>
                         {' '}
            </tr>
          ))}
                 {' '}
        </tbody>
             {' '}
      </table>
         {' '}
    </div>
  )
}

export default function CompletedIpos() {
  const { year } = useParams()
  const [params, setParams] = useSearchParams()
  const segment = segments.includes(params.get('segment'))
    ? params.get('segment')
    : 'All'
  const segmentQuery = segment === 'All' ? '' : `?segment=${segment}`
  const requestedMonth = Number(params.get('month'))
  const month =
    year !== 'undated' && months[requestedMonth - 1] ? requestedMonth : null
  const outcome =
    outcomes.find((item) => item.label === params.get('outcome'))?.label ??
    'All'
  const search = params.get('q') || ''
  const page = /^[1-9]\d{0,5}$/.test(params.get('page'))
    ? Number(params.get('page'))
    : 1
  const validYear = !year || year === 'undated' || /^\d{4}$/.test(year)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [year, page])

  useEffect(() => {
    if (!validYear) return
    let active = true
    setResult(null)
    setError('')
    const request = year
      ? getCompletedIpos({
          year: year === 'undated' ? null : Number(year),
          segment,
          month,
          outcome,
          search,
          page,
        })
      : getCompletedIpoYears(segment)
    request
      .then((data) => {
        if (active) setResult(data)
      })
      .catch((err) => {
        if (!active) return
        console.error('Failed to load the IPO archive', err)
        setError('Could not load completed IPOs.')
      })
    return () => {
      active = false
    }
  }, [validYear, year, segment, month, outcome, search, page, retry])

  if (!validYear) return <Navigate to="/completed-ipos" replace />

  function updateFilter(key, value) {
    const next = new URLSearchParams(params)
    next.delete('page')
    if (!value || (key !== 'q' && value === 'All')) next.delete(key)
    else next.set(key, value)
    setParams(next)
  }

  const pageCount = Math.ceil((result?.total ?? 0) / ARCHIVE_PAGE_SIZE)
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
           {' '}
      {year && (
        <Link
          className="inline-block text-sm font-semibold text-emerald-700 hover:underline"
          to={`/completed-ipos${segmentQuery}`}
        >
                    ← All years        {' '}
        </Link>
      )}
           {' '}
      <div className="flex flex-wrap items-center justify-between gap-4">
               {' '}
        <div>
                   {' '}
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
                        Completed IPOs
            {year && ` · ${year === 'undated' ? 'Listing date missing' : year}`}
                     {' '}
          </h1>
                   {' '}
          {!year && (
            <p className="mt-2 text-sm text-slate-600">
              Listing performance by calendar year
            </p>
          )}
                 {' '}
        </div>
               {' '}
        <div
          role="group"
          aria-label="Market segment"
          className="inline-flex gap-1 p-1 bg-slate-100 rounded-xl"
        >
                   {' '}
          {segments.map((label) => (
            <button
              key={label}
              type="button"
              aria-pressed={segment === label}
              onClick={() => updateFilter('segment', label)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${segment === label ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:bg-white'}`}
            >
                            {label}           {' '}
            </button>
          ))}
                 {' '}
        </div>
             {' '}
      </div>
           {' '}
      {year && (
        <form
          className="flex flex-wrap gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            updateFilter('q', event.currentTarget.elements.query.value.trim())
          }}
        >
                   {' '}
          <input
            key={search}
            name="query"
            type="search"
            defaultValue={search}
            maxLength={120}
            placeholder="Search IPO, company or code"
            aria-label="Search IPO, company or code"
            className={`${fieldStyle} flex-1 min-w-56`}
          />
                   {' '}
          {year !== 'undated' && (
            <select
              aria-label="Listing month"
              className={fieldStyle}
              value={month ?? ''}
              onChange={(e) => updateFilter('month', e.target.value)}
            >
                            <option value="">All months</option>             {' '}
              {months.map((label, index) => (
                <option key={label} value={index + 1}>
                  {label}
                </option>
              ))}
                         {' '}
            </select>
          )}
                   {' '}
          <select
            aria-label="Listing gain"
            className={fieldStyle}
            value={outcome}
            onChange={(e) => updateFilter('outcome', e.target.value)}
          >
                        <option value="All">All results</option>           {' '}
            {outcomes.map(({ label }) => (
              <option key={label}>{label}</option>
            ))}
                     {' '}
          </select>
                   {' '}
          <button type="submit" className="btn btn-primary">
            Search
          </button>
                   {' '}
          {params.size > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setParams({})}
            >
              Reset
            </button>
          )}
                 {' '}
        </form>
      )}
           {' '}
      {error ? (
        <div className="alert-error" role="alert">
                    {error}{' '}
          <button className="underline" onClick={() => setRetry(retry + 1)}>
            Try again
          </button>
                 {' '}
        </div>
      ) : !result ? (
        <p role="status" className="py-12 text-center text-slate-500">
          Loading completed IPOs…
        </p>
      ) : !year && Array.isArray(result) ? (
        result.length ? (
          <>
                       {' '}
            <div className="grid gap-5 lg:grid-cols-2">
                           {' '}
              {result.map((stats) => (
                <YearCard
                  key={stats.listing_year ?? 'undated'}
                  stats={stats}
                  segmentQuery={segmentQuery}
                />
              ))}
                         {' '}
            </div>
                       {' '}
            <p className="text-xs text-slate-500">
                            Success rate is the percentage of IPOs with a
              positive listing gain. Pending results are excluded from the rate
              and average.            {' '}
            </p>
                     {' '}
          </>
        ) : (
          <p>No completed IPOs for this segment.</p>
        )
      ) : (
        year &&
        result.rows && (
          <>
                     {' '}
            {result.rows.length ? (
              <ArchiveTable rows={result.rows} />
            ) : page > 1 ? (
              <button
                className="btn btn-secondary"
                onClick={() => updateFilter('page', null)}
              >
                              Return to the first page            {' '}
              </button>
            ) : (
              <p className="text-slate-600">
                No completed IPOs match these filters.
              </p>
            )}
                     {' '}
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
                         {' '}
              {result.total != null && (
                <span>
                  {result.total} {result.total === 1 ? 'IPO' : 'IPOs'}
                </span>
              )}
                         {' '}
              {pageCount > 1 && page <= pageCount && (
                <div className="flex items-center gap-3">
                                 {' '}
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={page <= 1}
                    onClick={() => updateFilter('page', page - 1)}
                  >
                    Previous
                  </button>
                                  Page {page} of {pageCount}               {' '}
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={page >= pageCount}
                    onClick={() => updateFilter('page', page + 1)}
                  >
                    Next
                  </button>
                               {' '}
                </div>
              )}
                       {' '}
            </div>
                   {' '}
          </>
        )
      )}
         {' '}
    </div>
  )
}
