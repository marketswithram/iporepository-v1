import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import StatCard from '../../components/admin/StatCard'
import DepositDialog from '../../components/admin/DepositDialog'
import DepositHistory from '../../components/admin/DepositHistory'
import { ReportPagination } from '../../components/ReportControls'
import { depositDashboard } from '../../services/depositService'
import {
  ADMIN_CARD,
  ADMIN_INPUT,
  ADMIN_BTN_SECONDARY,
} from '../../utils/adminUi'
import { formatCurrency } from '../../utils/formatters'
import { REPORT_PAGE_SIZE } from '../../utils/reportPeriod'

const metrics = [
  [
    'received',
    'Total deposit received',
    'All payments recorded',
    'bg-emerald-50 text-emerald-700',
    'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  ],
  [
    'pending',
    'Pending deposit',
    'Remaining to collect',
    'bg-amber-50 text-amber-700',
    'M12 8v4l3 2M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
  ],
  [
    'refunded',
    'Total refunds processed',
    'All refunds recorded',
    'bg-rose-50 text-rose-700',
    'M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4',
  ],
  [
    'balance',
    'Current deposit balance',
    'Received less refunds',
    'bg-sky-50 text-sky-700',
    'M4 7h16v13H4V7L17 3v4M20 12h-5v3h5',
  ],
  [
    'active',
    'Active deposit members',
    'With a positive balance',
    'bg-violet-50 text-violet-700',
    'M15 21v-2a6 6 0 0 0-12 0v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4a4 4 0 0 1 0 7m0 3q5 1 5 7',
  ],
]

function status(member) {
  return !member.balance ? 'Restricted' : member.pending ? 'Partial' : 'Paid'
}

function Members({ members, onAction, onHistory }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const matches = members.filter(
    (m) =>
      (!filter || status(m) === filter) &&
      (m.full_name + ' @' + m.username)
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  )
  const offset = (page - 1) * REPORT_PAGE_SIZE
  return (
    <>
           {' '}
      <div className="flex flex-wrap items-center gap-3 p-4">
               {' '}
        <input
          type="search"
          className={ADMIN_INPUT + ' sm:max-w-xs'}
          placeholder="Search members"
          aria-label="Search members"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
        />
               {' '}
        <select
          className={ADMIN_INPUT + ' sm:max-w-44'}
          aria-label="Deposit status"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value)
            setPage(1)
          }}
        >
                    <option value="">All statuses</option>         {' '}
          <option>Paid</option>
          <option>Partial</option>
          <option>Restricted</option>       {' '}
        </select>
               {' '}
        <p className="text-xs text-slate-500">
          Any positive balance allows investment.
        </p>
             {' '}
      </div>
           {' '}
      <div className="overflow-x-auto">
               {' '}
        <table className="w-full text-sm text-right whitespace-nowrap tabular-nums">
                   {' '}
          <thead className="text-xs bg-slate-50 text-slate-600">
                       {' '}
            <tr>
              {[
                'Member',
                'Required',
                'Received',
                'Refunded',
                'Balance',
                'Pending',
                'Status',
                'Actions',
              ].map((h) => (
                <th key={h} className="px-3 py-3 first:text-left">
                  {h}
                </th>
              ))}
            </tr>
                     {' '}
          </thead>
                   {' '}
          <tbody className="divide-y divide-slate-100">
                       {' '}
            {matches.slice(offset, offset + REPORT_PAGE_SIZE).map((m) => (
              <tr key={m.member_id} className="hover:bg-slate-50">
                               {' '}
                <td className="p-3 text-left">
                                   {' '}
                  <Link
                    to={'/admin/users/' + m.member_id}
                    className="font-semibold hover:underline"
                  >
                    {m.full_name}
                  </Link>
                                   {' '}
                  <p className="text-xs text-slate-500">@{m.username}</p>       
                         {' '}
                </td>
                               {' '}
                {[
                  'required_amount',
                  'received',
                  'refunded',
                  'balance',
                  'pending',
                ].map((field) => (
                  <td
                    key={field}
                    className={
                      'p-3 ' + (field === 'balance' ? 'font-bold' : '')
                    }
                  >
                    {formatCurrency(m[field])}
                  </td>
                ))}
                               {' '}
                <td className="p-3">
                                   {' '}
                  <span
                    className={
                      'rounded-full px-2 py-1 text-xs font-medium ' +
                      (!m.balance
                        ? 'bg-rose-50 text-rose-700'
                        : m.pending
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-emerald-50 text-emerald-700')
                    }
                  >
                                        {status(m)}                 {' '}
                  </span>
                                 {' '}
                </td>
                               {' '}
                <td className="p-3 text-xs font-semibold text-emerald-700">
                                   {' '}
                  <div className="flex justify-end gap-3">
                                       {' '}
                    <button
                      onClick={() => onAction({ member: m, kind: 'RECEIVE' })}
                    >
                      Receive
                    </button>
                                       {' '}
                    <button
                      className="disabled:text-slate-400"
                      disabled={!m.balance}
                      onClick={() => onAction({ member: m, kind: 'REFUND' })}
                    >
                      Refund
                    </button>
                                     {' '}
                  </div>
                                   {' '}
                  <div className="mt-2 flex justify-end gap-3 text-slate-600">
                                       {' '}
                    <button
                      onClick={() => onAction({ member: m, kind: 'REQUIRE' })}
                    >
                      Edit target
                    </button>
                                       {' '}
                    <button onClick={() => onHistory(m)}>History</button>       
                             {' '}
                  </div>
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
           {' '}
      {!matches.length && (
        <p className="p-8 text-center text-sm text-slate-500">
                 {' '}
          {members.length
            ? 'No matching members.'
            : 'No deposits required. Enable a refundable deposit in Users → Edit.'}
               {' '}
        </p>
      )}
           {' '}
      <ReportPagination model={{ total: matches.length, page, setPage }} /> 
       {' '}
    </>
  )
}

export default function SecurityDeposits() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [reload, setReload] = useState(0)
  const [history, setHistory] = useState(false)
  const [member, setMember] = useState(null)
  const [action, setAction] = useState(null)

  useEffect(() => {
    let active = true
    depositDashboard()
      .then((result) => {
        if (active) setData(result)
      })
      .catch((err) => {
        if (active) setError(err.message || 'Cannot load deposits.')
      })
    return () => {
      active = false
    }
  }, [reload])

  function refresh() {
    setError('')
    setData(null)
    setReload((n) => n + 1)
  }

  return (
    <div className="space-y-6 animate-fade-in min-w-0">
           {' '}
      <header className="flex flex-wrap items-center justify-between gap-3">
               {' '}
        <div>
                   {' '}
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Security Deposits
          </h1>
                   {' '}
          <p className="mt-1 text-sm text-slate-500">
            Manage refundable advances. Enable or exempt a member in Users →
            Edit.
          </p>
                 {' '}
        </div>
               {' '}
        <div className="flex gap-2">
                   {' '}
          <button
            className={ADMIN_BTN_SECONDARY}
            onClick={() => {
              setMessage('')
              refresh()
            }}
          >
            Refresh
          </button>
                   {' '}
          <Link to="/admin/users" className={ADMIN_BTN_SECONDARY}>
            Manage users
          </Link>
                 {' '}
        </div>
             {' '}
      </header>
           {' '}
      {message && (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          {message}
        </p>
      )}
           {' '}
      {error && (
        <p role="alert" className="alert-error">
          {error}
        </p>
      )}
            {!data && !error && <p role="status">Loading deposits…</p>}     {' '}
      {data && (
        <>
                   {' '}
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
                       {' '}
            {metrics.map(([field, label, sub, tint, icon]) => (
              <StatCard
                key={field}
                label={label}
                sub={sub}
                tint={tint}
                icon={icon}
                value={
                  field === 'active' ? data.active : formatCurrency(data[field])
                }
              />
            ))}
                     {' '}
          </div>
                   {' '}
          <section className={ADMIN_CARD + ' overflow-hidden'}>
                       {' '}
            <div className="flex border-b border-slate-100 text-sm font-semibold">
                           {' '}
              {['Members', 'Transaction history'].map((label, i) => (
                <button
                  key={label}
                  aria-pressed={history === !!i}
                  className="px-5 py-4 text-slate-500 border-b-2 border-transparent aria-pressed:border-emerald-600 aria-pressed:text-emerald-700"
                  onClick={() => {
                    setHistory(!!i)
                    setMember(null)
                    setMessage('')
                  }}
                >
                  {label}
                </button>
              ))}
                         {' '}
            </div>
                       {' '}
            {history ? (
              <DepositHistory
                report={data}
                member={member}
                clearMember={() => setMember(null)}
              />
            ) : (
              <Members
                members={data.members}
                onAction={setAction}
                onHistory={(m) => {
                  setMember(m)
                  setHistory(true)
                  setMessage('')
                }}
              />
            )}
                     {' '}
          </section>
                   {' '}
          {action && (
            <DepositDialog
              {...action}
              onClose={() => setAction(null)}
              onSaved={() => {
                setMessage(
                  'Deposit updated for @' + action.member.username + '.',
                )
                setAction(null)
                refresh()
              }}
            />
          )}
                 {' '}
        </>
      )}
         {' '}
    </div>
  )
}
