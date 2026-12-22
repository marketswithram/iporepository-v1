import { useEffect, useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  getAdminUsers,
  toggleUserActive,
  adminSetUserApproval,
  getUserActivityHistory,
} from '../../services/ipoService'
import { formatDateTime, getInitials } from '../../utils/formatters'
import EditUserModal from '../../components/admin/EditUserModal'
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

export default function AdminUsers() {
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [historyLogs, setHistoryLogs] = useState([])
  const [loading, setLoading] = useState(true)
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
  const PAGE_SIZE = 20

  const loadUsers = () => {
    setLoading(true)
    setError('')
    const approvalParam =
      statusFilter === 'PENDING'
        ? 'PENDING'
        : statusFilter === 'APPROVED'
          ? 'APPROVED'
          : null
    getAdminUsers({
      page,
      pageSize: PAGE_SIZE,
      search,
      approvalStatus: approvalParam,
    })
      .then(({ data, count }) => {
        let list = data
        if (statusFilter === 'INACTIVE') {
          list = list.filter((u) => !u.is_active)
        }
        setUsers(list)
        setTotal(count)
      })
      .catch(() => setError('Failed to load users.'))
      .finally(() => setLoading(false))
  }

  const loadHistory = () => {
    setLoading(true)
    setError('')
    getUserActivityHistory({
      page,
      pageSize: PAGE_SIZE,
      search,
      actionFilter: historyCategory,
    })
      .then(({ data, count }) => {
        setHistoryLogs(data)
        setHistoryTotal(count)
      })
      .catch(() => setError('Failed to load user activity history.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (statusFilter === 'HISTORY') {
      loadHistory()
    } else {
      loadUsers()
    } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, search, statusFilter, historyCategory])

  const pendingCount = useMemo(() => {
    return users.filter(
      (u) => u.is_approved === false || u.approval_status === 'PENDING',
    ).length
  }, [users])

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
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? {
                ...u,
                is_approved: newStatus === 'APPROVED',
                approval_status: newStatus,
                approved_at:
                  newStatus === 'APPROVED' ? new Date().toISOString() : null,
              }
            : u,
        ),
      )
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
            <span>✎</span> Profile Edited
          </span>
        )
      case 'CREATED_AND_APPROVED':
        return (
          <span
            className={`${PILL} bg-emerald-50 text-emerald-700 border-emerald-200/70`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Created &amp; Approved
          </span>
        )
      case 'CREATED':
        return (
          <span
            className={`${PILL} bg-amber-50 text-amber-700 border-amber-200/70`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            New Registration
          </span>
        )
      case 'APPROVED':
        return (
          <span
            className={`${PILL} bg-emerald-50 text-emerald-700 border-emerald-200/70`}
          >
            <span>✓</span> Approved
          </span>
        )
      case 'REJECTED':
        return (
          <span
            className={`${PILL} bg-rose-50 text-rose-700 border-rose-200/70`}
          >
            <span>✕</span> Rejected
          </span>
        )
      case 'ACTIVATED':
        return (
          <span
            className={`${PILL} bg-emerald-50 text-emerald-700 border-emerald-200/70`}
          >
            <span>●</span> Activated
          </span>
        )
      case 'DEACTIVATED':
        return (
          <span
            className={`${PILL} bg-rose-50 text-rose-700 border-rose-200/70`}
          >
            <span>⊘</span> Deactivated
          </span>
        )
      case 'ROLE_CHANGED':
        return (
          <span
            className={`${PILL} bg-purple-50 text-purple-700 border-purple-200/70`}
          >
            <span>★</span> Role Changed
          </span>
        )
      case 'IPO_APPLICATION_REVERTED':
        return (
          <span
            className={`${PILL} bg-amber-50 text-amber-700 border-amber-200/70`}
          >
            <span>↺</span> Application Reverted
          </span>
        )
      case 'IPO_APPLICATION_EDITED':
        return (
          <span className={`${PILL} bg-sky-50 text-sky-700 border-sky-200/70`}>
            <span>✎</span> Application Edited
          </span>
        )
      case 'IPO_APPLICATION_CANCELLED':
        return (
          <span
            className={`${PILL} bg-slate-100 text-slate-600 border-slate-200`}
          >
            <span>✕</span> Application Cancelled
          </span>
        )
      default:
        return (
          <span
            className={`${PILL} bg-slate-100 text-slate-600 border-slate-200`}
          >
            <span>•</span> Status Updated
          </span>
        )
    }
  }

  const isHistoryTab = statusFilter === 'HISTORY'

  const renderPagination = (count, noun) =>
    count > PAGE_SIZE && (
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 px-6 py-4 border-t border-slate-100 text-sm text-slate-500">
        <span>
          Showing{' '}
          <span className="font-semibold text-slate-900">
            {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, count)}
          </span>{' '}
          of <span className="font-semibold text-slate-900">{count}</span>{' '}
          {noun}
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className={PAGER_BTN}
          >
            ← Prev
          </button>
          <span className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg flex items-center">
            Page {page} of {Math.ceil(count / PAGE_SIZE)}
          </span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={page * PAGE_SIZE >= count}
            className={PAGER_BTN}
          >
            Next →
          </button>
        </div>
      </div>
    )

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header with Title and Create User CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              User Management
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
              {isHistoryTab ? `${historyTotal} Events` : `${total} Users`}
            </span>
          </div>
          <p className="text-slate-500 text-sm">
            {isHistoryTab
              ? 'Complete chronological audit log of user account creations, approvals, activations, and status changes.'
              : 'Manage registrations, verify pending approvals, review user IPO records, and create accounts.'}
          </p>
        </div>
        <div className="flex items-center gap-3 self-start sm:self-auto">
          <Link to="/admin/users/create" className={ADMIN_BTN_PRIMARY}>
            <span>+</span>
            <span>Create User</span>
          </Link>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {success}
        </div>
      )}

      {/* Pending Approval Banner if any user needs review */}
      {!isHistoryTab && statusFilter !== 'PENDING' && pendingCount > 0 && (
        <div className="bg-amber-50 border border-amber-200/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-amber-100 text-amber-700 rounded-xl shrink-0 text-lg leading-none"></div>
            <div>
              <h4 className="font-bold text-sm text-slate-900">
                Action Needed: Pending User Approvals
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Newly registered users cannot access the platform until you
                approve them.
              </p>
            </div>
          </div>
          <button
            onClick={() => setStatusFilter('PENDING')}
            className="whitespace-nowrap px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-medium shadow-sm transition-colors self-start sm:self-auto"
          >
            Filter Pending Approvals
          </button>
        </div>
      )}

      {/* Filters and Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Navigation Tabs */}
        <div
          className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto self-start max-w-full"
          role="tablist"
        >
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
              <span>{tab.label}</span>
              {tab.countBadge && pendingCount > 0 && (
                <span
                  className={`ml-1.5 px-2 py-0.5 rounded-full text-xs font-semibold border ${
                    statusFilter === tab.id
                      ? 'bg-white text-emerald-700 border-white'
                      : 'bg-amber-100 text-amber-800 border-amber-200'
                  }`}
                >
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Search input & history subfilters */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          {isHistoryTab && (
            <select
              value={historyCategory}
              onChange={(e) => {
                setHistoryCategory(e.target.value)
                setPage(1)
              }}
              className={`${ADMIN_INPUT} !w-auto !py-2 text-sm`}
            >
              <option value="ALL">All Events</option>
              <option value="CREATED">Created &amp; Registered</option>
              <option value="APPROVALS">Approvals &amp; Rejections</option>
              <option value="STATUS">Active / Deactivated</option>
            </select>
          )}
          <div className="relative w-full lg:w-80">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 text-sm"></span>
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
          </div>
        </div>
      </div>

      {/* ── Content View ── */}
      {loading ? (
        <div
          className={`${ADMIN_CARD} flex flex-col items-center justify-center py-20`}
        >
          <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-slate-500 text-sm">
            {isHistoryTab ? 'Loading activity history…' : 'Loading users…'}
          </p>
        </div>
      ) : isHistoryTab ? (
        /* ── HISTORY TAB VIEW (Latest to Old) ── */
        historyLogs.length === 0 ? (
          <div className={`${ADMIN_CARD} py-16 px-6 text-center`}>
            <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center mb-4 text-2xl"></div>
            <p className="font-bold text-slate-900">
              No activity history recorded yet
            </p>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Events such as user creation, approvals, and activations will be
              listed here from latest to oldest.
            </p>
          </div>
        ) : (
          <div className={`${ADMIN_CARD} overflow-hidden`}>
            <div className="overflow-x-auto">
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
                                @{user.username || '—'} • {user.email || '—'}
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
                            <Link
                              to={`/admin/users/${userId}`}
                              className={ROW_BTN_SECONDARY}
                            >
                              Details →
                            </Link>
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
            <table className="w-full text-left min-w-[1080px]">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className={ADMIN_TH}>User</th>
                  <th className={ADMIN_TH}>Contact</th>
                  <th className={ADMIN_TH}>Role</th>
                  <th className={ADMIN_TH}>Approval Status</th>
                  <th className={ADMIN_TH}>Account Status</th>
                  <th className={ADMIN_TH}>Joined</th>
                  <th className={`${ADMIN_TH} text-right min-w-[200px]`}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {users.map((u) => {
                  const isPending =
                    u.is_approved === false || u.approval_status === 'PENDING'
                  const isApproved =
                    u.is_approved === true || u.approval_status === 'APPROVED'
                  const isRejected = u.approval_status === 'REJECTED'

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
                        className="py-3.5 px-6 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1.5">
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
                          <Link
                            to={`/admin/users/${u.id}`}
                            className={ROW_BTN_SECONDARY}
                          >
                            Details
                          </Link>

                          {/* Edit profile */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setEditUser(u)
                            }}
                            className={ROW_BTN_SECONDARY}
                            title="Edit name, username and PAN"
                          >
                            ✎ Edit
                          </button>

                          {/* Toggle Active/Inactive */}
                          {u.role !== 'admin' && (
                            <button
                              onClick={(e) =>
                                handleToggle(u.id, u.is_active, e)
                              }
                              disabled={actionLoading === `toggle-${u.id}`}
                              className={`font-medium px-3 py-1.5 rounded-md text-xs transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
                                u.is_active
                                  ? 'text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200'
                                  : 'text-emerald-700 hover:bg-emerald-50 border border-transparent hover:border-emerald-200'
                              }`}
                              title={
                                u.is_active
                                  ? 'Deactivate account'
                                  : 'Activate account'
                              }
                            >
                              {actionLoading === `toggle-${u.id}`
                                ? '…'
                                : u.is_active
                                  ? 'Deactivate'
                                  : 'Activate'}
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
