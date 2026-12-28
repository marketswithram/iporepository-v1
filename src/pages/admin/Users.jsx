import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  getAdminUsers,
  toggleUserActive,
  adminSetUserApproval,
  getUserActivityHistory,
} from '../../services/ipoService'
import { formatDateTime, getInitials } from '../../utils/formatters'
import EditUserModal from '../../components/admin/EditUserModal'
import RegistrationCodeControl from '../../components/admin/RegistrationCodeControl'
import {
  ADMIN_CARD,
  ADMIN_TH,
  ADMIN_BTN_PRIMARY,
  ADMIN_INPUT,
} from '../../utils/adminUi'

const PILL =
  'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border'
const ROW_BTN_SECONDARY =
  'inline-flex items-center justify-center border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 hover:border-slate-300 font-medium px-3 py-1.5 rounded-md text-xs transition-colors shadow-sm'
const PAGER_BTN =
  'px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed'

const PAGE_SIZE = 20

const ICON_BUTTON =
  'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border bg-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-wait disabled:opacity-60'
const NEUTRAL_ICON_BUTTON = `${ICON_BUTTON} border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50`
const ACTION_PATHS = {
  details:
    'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  edit: 'm15 5 4 4 M4 20l4.5-1 12-12a2.8 2.8 0 0 0-4-4l-12 12L4 20Z',
  activate: 'M8 5v14l11-7L8 5Z',
  deactivate: 'M8 5v14 M16 5v14',
}

function RowActionIcon({ name }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
            <path d={ACTION_PATHS[name]} />   {' '}
    </svg>
  )
}

function UserDetailsLink({ id, name }) {
  return (
    <Link
      to={`/admin/users/${id}`}
      className={NEUTRAL_ICON_BUTTON}
      title="View user details"
      aria-label={`View user details for ${name}`}
    >
            <RowActionIcon name="details" />   {' '}
    </Link>
  )
}

export default function AdminUsers() {
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [historyLogs, setHistoryLogs] = useState([])
  const [loadState, setLoadState] = useState('loading')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL') // ALL, PENDING, APPROVED, INACTIVE, HISTORY
  const [historyCategory, setHistoryCategory] = useState('ALL') // ALL, CREATED, APPROVALS, STATUS
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [historyTotal, setHistoryTotal] = useState(0)
  const [actionLoading, setActionLoading] = useState(null)
  const [editUser, setEditUser] = useState(null)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true
    setLoadState('loading')
    setError('')
    const options = { page, pageSize: PAGE_SIZE, search }
    const history = statusFilter === 'HISTORY'
    const request = history
      ? getUserActivityHistory({ ...options, actionFilter: historyCategory })
      : getAdminUsers({
          ...options,
          approvalStatus: ['PENDING', 'APPROVED'].includes(statusFilter)
            ? statusFilter
            : null,
        })

    request
      .then(({ data, count }) => {
        if (!active) return
        if (history) {
          setHistoryLogs(data)
          setHistoryTotal(count)
        } else {
          const lastPage = Math.max(1, Math.ceil(count / PAGE_SIZE))
          if (page > lastPage) {
            setPage(lastPage)
            return
          }
          setUsers(
            statusFilter === 'INACTIVE'
              ? data.filter((u) => !u.is_active)
              : data,
          )
          setTotal(count)
        }
        setLoadState('ready')
      })
      .catch((err) => {
        if (!active) return // The last pending request on this page may just have been reviewed.
        if (
          statusFilter === 'PENDING' &&
          page > 1 &&
          err?.code === 'PGRST103'
        ) {
          setPage(page - 1)
          return
        }
        setLoadState('error')
      })

    return () => {
      active = false
    }
  }, [page, search, statusFilter, historyCategory, refresh])

  const pendingCount =
    statusFilter === 'PENDING'
      ? total
      : users.filter((u) => u.approval_status === 'PENDING').length

  const handleSearch = (e) => {
    setSearch(e.target.value)
    setPage(1)
  }

  const handleToggle = async (userId, currentActive, e) => {
    e.stopPropagation()
    setActionLoading(`toggle-${userId}`)
    try {
      const updated = await toggleUserActive(userId, !currentActive)
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId ? { ...u, is_active: updated.is_active } : u,
        ),
      )
      setSuccess(
        `User ${updated.is_active ? 'activated' : 'deactivated'} successfully.`,
      )
      setTimeout(() => setSuccess(''), 3000)
    } catch {
      setError('Failed to update user status.')
    } finally {
      setActionLoading(null)
    }
  }

  const handleApproval = async (userId, newStatus, e) => {
    e.stopPropagation()
    setActionLoading(`approval-${userId}`)
    try {
      await adminSetUserApproval(userId, newStatus)
      setLoadState('loading')
      setRefresh((value) => value + 1)
      setSuccess(`User has been marked as ${newStatus.toLowerCase()}.`)
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err?.message || 'Failed to update user approval status.')
    } finally {
      setActionLoading(null)
    }
  }

  const renderEventBadge = (actionType) => {
    switch (actionType) {
      case 'PROFILE_UPDATED':
        return (
          <span
            className={`${PILL} bg-blue-50 text-blue-700 border-blue-200/70`}
          >
                        <span>✎</span> Profile Edited          {' '}
          </span>
        )
      case 'CREATED_AND_APPROVED':
        return (
          <span
            className={`${PILL} bg-emerald-50 text-emerald-700 border-emerald-200/70`}
          >
                       {' '}
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />       
                Created &amp; Approved          {' '}
          </span>
        )
      case 'CREATED':
        return (
          <span
            className={`${PILL} bg-amber-50 text-amber-700 border-amber-200/70`}
          >
                       {' '}
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                        New Registration          {' '}
          </span>
        )
      case 'APPROVED':
        return (
          <span
            className={`${PILL} bg-emerald-50 text-emerald-700 border-emerald-200/70`}
          >
                        <span>✓</span> Approved          {' '}
          </span>
        )
      case 'REJECTED':
        return (
          <span
            className={`${PILL} bg-rose-50 text-rose-700 border-rose-200/70`}
          >
                        <span>✕</span> Rejected          {' '}
          </span>
        )
      case 'ACTIVATED':
        return (
          <span
            className={`${PILL} bg-emerald-50 text-emerald-700 border-emerald-200/70`}
          >
                        <span>●</span> Activated          {' '}
          </span>
        )
      case 'DEACTIVATED':
        return (
          <span
            className={`${PILL} bg-rose-50 text-rose-700 border-rose-200/70`}
          >
                        <span>⊘</span> Deactivated          {' '}
          </span>
        )
      case 'ROLE_CHANGED':
        return (
          <span
            className={`${PILL} bg-purple-50 text-purple-700 border-purple-200/70`}
          >
                        <span>★</span> Role Changed          {' '}
          </span>
        )
      case 'IPO_APPLICATION_REVERTED':
        return (
          <span
            className={`${PILL} bg-amber-50 text-amber-700 border-amber-200/70`}
          >
                        <span>↺</span> Application Reverted          {' '}
          </span>
        )
      case 'IPO_APPLICATION_EDITED':
        return (
          <span className={`${PILL} bg-sky-50 text-sky-700 border-sky-200/70`}>
                        <span>✎</span> Application Edited          {' '}
          </span>
        )
      case 'IPO_APPLICATION_CANCELLED':
        return (
          <span
            className={`${PILL} bg-slate-100 text-slate-600 border-slate-200`}
          >
                        <span>✕</span> Application Cancelled          {' '}
          </span>
        )
      default:
        return (
          <span
            className={`${PILL} bg-slate-100 text-slate-600 border-slate-200`}
          >
                        <span>•</span> Status Updated          {' '}
          </span>
        )
    }
  }

  const isHistoryTab = statusFilter === 'HISTORY'

  const renderPagination = (count, noun) =>
    count > PAGE_SIZE && (
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 px-6 py-4 border-t border-slate-100 text-sm text-slate-500">
               {' '}
        <span>
                    Showing          {' '}
          <span className="font-semibold text-slate-900">
                        {(page - 1) * PAGE_SIZE + 1}–
            {Math.min(page * PAGE_SIZE, count)}         {' '}
          </span>{' '}
                    of{' '}
          <span className="font-semibold text-slate-900">{count}</span>        
            {noun}       {' '}
        </span>
               {' '}
        <div className="flex items-center gap-2">
                   {' '}
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className={PAGER_BTN}
          >
                        ← Prev          {' '}
          </button>
                   {' '}
          <span className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg flex items-center">
                        Page {page} of {Math.ceil(count / PAGE_SIZE)}       
             {' '}
          </span>
                   {' '}
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={page * PAGE_SIZE >= count}
            className={PAGER_BTN}
          >
                        Next →          {' '}
          </button>
                 {' '}
        </div>
             {' '}
      </div>
    )

  return (
    <div className="space-y-6 animate-fade-in">
            {/* Header with Title and Create User CTA */}     {' '}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
               {' '}
        <div className="space-y-1">
                   {' '}
          <div className="flex items-center gap-3">
                       {' '}
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                            User Management            {' '}
            </h1>
                       {' '}
            {loadState === 'ready' && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                               {' '}
                {isHistoryTab ? `${historyTotal} Events` : `${total} Users`}   
                         {' '}
              </span>
            )}
                     {' '}
          </div>
                   {' '}
          <p className="text-slate-500 text-sm">
                       {' '}
            {isHistoryTab
              ? 'Complete chronological audit log of user account creations, approvals, activations, and status changes.'
              : 'Manage registrations, verify pending approvals, review user IPO records, and create accounts.'}
                     {' '}
          </p>
                 {' '}
        </div>
               {' '}
        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
                    <RegistrationCodeControl />         {' '}
          <Link to="/admin/users/create" className={ADMIN_BTN_PRIMARY}>
                        <span>+</span>            <span>Create User</span>     
               {' '}
          </Link>
                 {' '}
        </div>
             {' '}
      </div>
            {/* Notifications */}     {' '}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                    {error}       {' '}
        </div>
      )}
           {' '}
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                    {success}       {' '}
        </div>
      )}
            {/* Pending Approval Banner if any user needs review */}     {' '}
      {loadState === 'ready' &&
        !isHistoryTab &&
        statusFilter !== 'PENDING' &&
        pendingCount > 0 && (
          <div className="bg-amber-50 border border-amber-200/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                     {' '}
            <div className="flex items-start gap-3">
                         {' '}
              <div className="p-2 bg-amber-100 text-amber-700 rounded-xl shrink-0 text-lg leading-none"></div>
                         {' '}
              <div>
                             {' '}
                <h4 className="font-bold text-sm text-slate-900">
                                  Action Needed: Pending User Approvals        
                       {' '}
                </h4>
                             {' '}
                <p className="text-xs text-slate-500 mt-0.5">
                                  Newly registered users cannot access the
                  platform until you                 approve them.            
                   {' '}
                </p>
                           {' '}
              </div>
                       {' '}
            </div>
                     {' '}
            <button
              onClick={() => setStatusFilter('PENDING')}
              className="whitespace-nowrap px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-medium shadow-sm transition-colors self-start sm:self-auto"
            >
                          Filter Pending Approvals          {' '}
            </button>
                   {' '}
          </div>
        )}
            {/* Filters and Search Bar */}     {' '}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Navigation Tabs */}       {' '}
        <div
          className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto self-start max-w-full"
          role="tablist"
        >
                   {' '}
          {[
            { id: 'ALL', label: 'All Users' },
            { id: 'PENDING', label: 'Pending Approval', countBadge: true },
            { id: 'APPROVED', label: 'Approved' },
            { id: 'INACTIVE', label: 'Inactive' },
            { id: 'HISTORY', label: 'History' },
          ].map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={statusFilter === tab.id}
              onClick={() => {
                setStatusFilter(tab.id)
                setPage(1)
              }}
              className={`inline-flex items-center px-3.5 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                statusFilter === tab.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
                            <span>{tab.label}</span>             {' '}
              {loadState === 'ready' && tab.countBadge && pendingCount > 0 && (
                <span
                  className={`ml-1.5 px-2 py-0.5 rounded-full text-xs font-semibold border ${
                    statusFilter === tab.id
                      ? 'bg-white text-emerald-700 border-white'
                      : 'bg-amber-100 text-amber-800 border-amber-200'
                  }`}
                >
                                    {pendingCount}               {' '}
                </span>
              )}
                         {' '}
            </button>
          ))}
                 {' '}
        </div>
                {/* Search input & history subfilters */}       {' '}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                   {' '}
          {isHistoryTab && (
            <select
              value={historyCategory}
              onChange={(e) => {
                setHistoryCategory(e.target.value)
                setPage(1)
              }}
              className={`${ADMIN_INPUT} !w-auto !py-2 text-sm`}
            >
                            <option value="ALL">All Events</option>             {' '}
              <option value="CREATED">Created &amp; Registered</option>         
                  <option value="APPROVALS">Approvals &amp; Rejections</option> 
                          <option value="STATUS">Active / Deactivated</option> 
                       {' '}
            </select>
          )}
                   {' '}
          <div className="relative w-full lg:w-80">
                       {' '}
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 text-sm"></span>
                       {' '}
            <input
              type="text"
              value={search}
              onChange={handleSearch}
              placeholder={
                isHistoryTab
                  ? 'Search history by user, email, action…'
                  : 'Search name, username, email…'
              }
              className={`${ADMIN_INPUT} !pl-9 !py-2`}
            />
                     {' '}
          </div>
                 {' '}
        </div>
             {' '}
      </div>
            {/* ── Content View ── */}     {' '}
      {loadState === 'error' ? (
        <div role="alert" className={`${ADMIN_CARD} p-6 text-center`}>
                   {' '}
          <p className="mb-3 text-sm text-rose-700">
                       {' '}
            {isHistoryTab
              ? 'Failed to load user activity history.'
              : 'Failed to load users.'}
                     {' '}
          </p>
                   {' '}
          <button
            className={ROW_BTN_SECONDARY}
            onClick={() => setRefresh((value) => value + 1)}
          >
                        Retry          {' '}
          </button>
                 {' '}
        </div>
      ) : loadState === 'loading' ? (
        <div
          className={`${ADMIN_CARD} flex flex-col items-center justify-center py-20`}
        >
                   {' '}
          <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mb-3" />
                   {' '}
          <p className="text-slate-500 text-sm">
                       {' '}
            {isHistoryTab ? 'Loading activity history…' : 'Loading users…'}     
               {' '}
          </p>
                 {' '}
        </div>
      ) : isHistoryTab ? (
        /* ── HISTORY TAB VIEW (Latest to Old) ── */
        historyLogs.length === 0 ? (
          <div className={`${ADMIN_CARD} py-16 px-6 text-center`}>
                       {' '}
            <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center mb-4 text-2xl"></div>
                       {' '}
            <p className="font-bold text-slate-900">
                            No activity history recorded yet            {' '}
            </p>
                       {' '}
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                            Events such as user creation, approvals, and
              activations will be               listed here from latest to
              oldest.            {' '}
            </p>
                     {' '}
          </div>
        ) : (
          <div className={`${ADMIN_CARD} overflow-hidden`}>
                       {' '}
            <div className="overflow-x-auto">
                           {' '}
              <table className="w-full text-left min-w-[960px]">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className={ADMIN_TH}>Time</th>
                    <th className={ADMIN_TH}>User</th>
                    <th className={ADMIN_TH}>Action</th>
                    <th className={ADMIN_TH}>Details &amp; Status Change</th>
                    <th className={ADMIN_TH}>Performed By</th>
                    <th className={`${ADMIN_TH} text-right`}>Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {historyLogs.map((log) => {
                    const user = log.user || {}
                    const actor = log.actor
                    const userId = log.user_id || user.id

                    return (
                      <tr
                        key={log.id}
                        onClick={() =>
                          userId && navigate(`/admin/users/${userId}`)
                        }
                        className="cursor-pointer hover:bg-slate-50/70 transition-colors"
                      >
                                                {/* Time */}                   

                        <td className="py-3.5 px-6 whitespace-nowrap text-xs text-slate-500 font-mono">

                          {formatDateTime(log.created_at)}                     

                        </td>
                                                {/* User */}                   

                        <td className="py-3.5 px-6">

                          <div className="flex items-center gap-3">

                            <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs flex items-center justify-center flex-shrink-0">

                              {getInitials(
                                user.full_name || user.username || 'User',
                              )}

                            </div>

                            <div className="min-w-0">

                              <p className="font-semibold text-slate-900 hover:text-emerald-700 text-sm">

                                {user.full_name ||
                                  user.username ||
                                  'System User'}

                              </p>

                              <p className="text-[11px] text-slate-500">
                                                                @
                                {user.username || '—'} • {user.email || '—'}   

                              </p>

                            </div>

                          </div>

                        </td>
                                                {/* Action Badge */}           

                        <td className="py-3.5 px-6">

                          {renderEventBadge(log.action_type)}                   

                        </td>
                                                {/* Details */}                 

                        <td className="py-3.5 px-6 text-xs text-slate-700">

                          <p className="font-semibold text-slate-900">
                                                        {log.action_title}     

                          </p>

                          <p className="text-slate-500 mt-0.5">{log.details}</p>

                        </td>
                                                {/* Performed By */}           

                        <td className="py-3.5 px-6">

                          <span className="inline-flex items-center gap-1 text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md font-medium">
                                                        <span></span>           

                            <span>

                              {actor?.full_name ||
                                actor?.username ||
                                'Administrator'}

                            </span>

                          </span>

                        </td>
                                                {/* Actions */}                 

                        <td
                          className="py-3.5 px-6 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >

                          {userId ? (
                            <UserDetailsLink
                              id={userId}
                              name={user.username || user.full_name || userId}
                            />
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}

                        </td>

                      </tr>
                    )
                  })}

                </tbody>

              </table>

            </div>
                        {/* Pagination for History */}
            {renderPagination(historyTotal, 'events (Latest to Old)')}       

          </div>
        )
      ) : users.length === 0 ? (
        /* ── USERS TAB EMPTY ── */
        <div className={`${ADMIN_CARD} py-16 px-6 text-center`}>

          <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center mb-4 text-2xl"></div>

          <p className="font-bold text-slate-900">
                        No users match the criteria
          </p>

          <p className="text-sm text-slate-500 mt-1">

            {statusFilter === 'PENDING'
              ? 'No pending approval requests right now.'
              : 'Try adjusting your search query or filters.'}

          </p>

        </div>
      ) : (
        /* ── STANDARD USERS TABLE VIEW ── */
        <div className={`${ADMIN_CARD} overflow-hidden`}>

          <div className="overflow-x-auto">

            <table className="w-full text-left min-w-[900px]">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className={ADMIN_TH}>User</th>
                  <th className={ADMIN_TH}>Contact</th>
                  <th className={ADMIN_TH}>Role</th>
                  <th className={ADMIN_TH}>Approval Status</th>
                  <th className={ADMIN_TH}>Account Status</th>
                  <th className={ADMIN_TH}>Joined</th>
                  <th className={`${ADMIN_TH} w-px text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {users.map((u) => {
                  const isPending = u.approval_status === 'PENDING'
                  const isApproved = u.approval_status === 'APPROVED'
                  const isRejected = u.approval_status === 'REJECTED'
                  const userName = u.username || u.full_name || u.id
                  const toggleLabel = u.is_active
                    ? 'Deactivate account'
                    : 'Activate account'
                  const toggling = actionLoading === `toggle-${u.id}`

                  return (
                    <tr
                      key={u.id}
                      onClick={() => navigate(`/admin/users/${u.id}`)}
                      className={`cursor-pointer transition-colors ${
                        isPending
                          ? 'bg-amber-50/40 hover:bg-amber-50/70'
                          : 'hover:bg-slate-50/70'
                      }`}
                      title="Click to view full user details and IPO history"
                    >
                                            {/* User Column */}                 

                      <td className="py-3.5 px-6">

                        <div className="flex items-center gap-3">

                          <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs flex items-center justify-center flex-shrink-0">

                            {getInitials(u.full_name || u.username)}           

                          </div>

                          <div className="min-w-0">

                            <div className="font-semibold text-slate-900 hover:text-emerald-700 flex items-center gap-1.5">

                              <span>{u.full_name || 'No Name'}</span>           

                              <span className="text-xs text-slate-400">↗</span> 

                            </div>

                            <div className="text-xs text-slate-500">
                                                            @{u.username}       

                            </div>

                          </div>

                        </div>

                      </td>
                                            {/* Contact */}
                      <td className="py-3.5 px-6">

                        <div className="text-xs font-mono text-slate-600">
                                                    {u.email}                   

                        </div>

                      </td>
                                            {/* Role */}
                      <td className="py-3.5 px-6">

                        <span
                          className={`${PILL} ${
                            u.role === 'admin'
                              ? 'bg-purple-50 text-purple-700 border-purple-200/70'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >

                          {u.role === 'admin' ? 'Admin' : 'Member'}             

                        </span>

                      </td>
                                            {/* Approval Status */}             

                      <td className="py-3.5 px-6">

                        {isPending ? (
                          <span
                            className={`${PILL} bg-amber-50 text-amber-700 border-amber-200/70`}
                          >

                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                                                        Pending Approval        

                          </span>
                        ) : isApproved ? (
                          <span
                            className={`${PILL} bg-emerald-50 text-emerald-700 border-emerald-200/70`}
                          >
                                                        <span>✓</span> Approved

                          </span>
                        ) : isRejected ? (
                          <span
                            className={`${PILL} bg-rose-50 text-rose-700 border-rose-200/70`}
                          >
                                                        <span>✕</span> Rejected

                          </span>
                        ) : (
                          <span
                            className={`${PILL} bg-slate-100 text-slate-600 border-slate-200`}
                          >
                                                        Standard                

                          </span>
                        )}

                      </td>
                                            {/* Account Status */}             

                      <td className="py-3.5 px-6">

                        <span
                          className={`${PILL} ${
                            u.is_active
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
                              : 'bg-rose-50 text-rose-700 border-rose-200/70'
                          }`}
                        >

                          {u.is_active ? 'Active' : 'Inactive'}                 

                        </span>

                      </td>
                                            {/* Joined Date */}                 

                      <td className="py-3.5 px-6 text-xs text-slate-500 whitespace-nowrap">
                                                {formatDateTime(u.created_at)} 

                      </td>
                                            {/* Action Buttons */}             

                      <td
                        className="py-3.5 pl-2 pr-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >

                        <div className="inline-flex items-center justify-end gap-1">

                          {/* Quick Approve / Reject for Pending */}           

                          {isPending && (
                            <>

                              <button
                                onClick={(e) =>
                                  handleApproval(u.id, 'APPROVED', e)
                                }
                                disabled={actionLoading === `approval-${u.id}`}
                                className="px-3.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs inline-flex items-center gap-1 shadow-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                                title="Approve user so they can access the platform"
                              >

                                {actionLoading === `approval-${u.id}`
                                  ? '…'
                                  : '✓ Approve'}

                              </button>

                              <button
                                onClick={(e) =>
                                  handleApproval(u.id, 'REJECTED', e)
                                }
                                disabled={actionLoading === `approval-${u.id}`}
                                className="px-3.5 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs inline-flex items-center gap-1 shadow-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                                title="Reject user access"
                              >

                                {actionLoading === `approval-${u.id}`
                                  ? '…'
                                  : '✕ Reject'}

                              </button>

                            </>
                          )}
                                                    {/* View Detail Link */}

                          <UserDetailsLink id={u.id} name={userName} />         
                                          {/* Edit profile */}                 

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setEditUser(u)
                            }}
                            className={NEUTRAL_ICON_BUTTON}
                            title="Edit profile"
                            aria-label={`Edit profile for ${userName}`}
                          >

                            <RowActionIcon name="edit" />                       

                          </button>

                          {/* Toggle Active/Inactive */}                       

                          {u.role !== 'admin' && (
                            <button
                              type="button"
                              onClick={(e) =>
                                handleToggle(u.id, u.is_active, e)
                              }
                              disabled={toggling}
                              aria-busy={toggling}
                              className={`${ICON_BUTTON} ${
                                u.is_active
                                  ? 'border-rose-200 text-rose-600 hover:bg-rose-50'
                                  : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                              }`}
                              title={toggleLabel}
                              aria-label={`${toggleLabel} for ${userName}`}
                            >

                              {toggling ? (
                                <span
                                  aria-hidden="true"
                                  className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                                />
                              ) : (
                                <RowActionIcon
                                  name={u.is_active ? 'deactivate' : 'activate'}
                                />
                              )}

                            </button>
                          )}

                        </div>

                      </td>

                    </tr>
                  )
                })}

              </tbody>

            </table>

          </div>
                    {/* Pagination */}
          {renderPagination(total, 'users')}
        </div>
      )}

      {editUser && (
        <EditUserModal
          user={editUser}
          onClose={() => setEditUser(null)}
          onSaved={(updated) => {
            setUsers((list) =>
              list.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)),
            )
            setEditUser(null)
            setError('')
            setSuccess(`Profile updated for @${updated.username}.`)
          }}
        />
      )}

    </div>
  )
}
