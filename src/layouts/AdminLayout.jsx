import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { getInitials } from '../utils/formatters'
import Brand from '../components/brand/Brand'

const ICON = {
  dashboard:
    'M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z',
  ipos: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  users:
    'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z',
  news: 'M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z',
  performance:
    'M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9',
  reports:
    'M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a2 2 0 01-2 2H6a2 2 0 01-2-2V4z',
  user: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
  signout:
    'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1',
}

function NavIcon({ d, className = '' }) {
  return (
    <svg
      className={`w-4 h-4 shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d={d}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  )
}

const NAV = [
  {
    to: '/admin/dashboard',
    label: 'Dashboard',
    icon: ICON.dashboard,
    end: true,
  },
  { to: '/admin/ipos', label: 'IPO Management', icon: ICON.ipos },
  { to: '/admin/users', label: 'Users', icon: ICON.users },
  {
    to: '/admin/security-deposits',
    label: 'Security Deposits',
    icon: 'M12 3 4 6v6c0 4 4 7 8 9 4-2 8-5 8-9V6l-8-3ZM9 12l2 2 4-4',
  },
  { to: '/admin/news', label: 'IPO News', icon: ICON.news },
  {
    to: '/admin/listing-performance',
    label: 'Listing Performance',
    icon: ICON.performance,
  },
  { to: '/admin/reports', label: 'Reports', icon: ICON.reports },
]

function Sidebar({ onClose }) {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  return (
    <aside
      className="w-64 bg-[#0d1322] text-slate-300 flex flex-col justify-between h-full border-r border-slate-800"
      data-purpose="admin-sidebar"
    >
      <div className="flex flex-col min-h-0">
        <div className="px-6 py-6 border-b border-slate-800/60">
          <Link
            to="/admin/dashboard"
            className="flex items-center gap-3"
            onClick={onClose}
          >
            <Brand tone="dark" />
          </Link>
        </div>

        <div className="px-6 py-5 flex items-center gap-3 border-b border-slate-800/40 bg-slate-900/30">
          <div className="h-10 w-10 rounded-full bg-emerald-600 text-white font-bold text-sm flex items-center justify-center ring-2 ring-emerald-400/20 flex-shrink-0">
            {getInitials(profile?.full_name)}
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-semibold text-white truncate">
              {profile?.full_name}
            </p>
            <p className="text-xs text-emerald-400 truncate">Administrator</p>
          </div>
        </div>

        <nav
          aria-label="Main Navigation"
          className="mt-4 px-3 space-y-1.5 overflow-y-auto"
        >
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                'flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-colors ' +
                (isActive
                  ? 'font-semibold text-white bg-slate-800/80 shadow-inner border border-slate-700/50'
                  : 'font-medium text-slate-400 hover:text-slate-100 hover:bg-slate-800/40 border border-transparent')
              }
            >
              {({ isActive }) => (
                <>
                  <NavIcon
                    d={item.icon}
                    className={isActive ? 'text-emerald-500' : 'text-slate-400'}
                  />
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="px-3 pb-6 pt-3 border-t border-slate-800/60 space-y-1">
        <Link
          to="/user/dashboard"
          onClick={onClose}
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800/40 transition-colors"
        >
          <NavIcon d={ICON.user} className="text-slate-400" />
          User View
        </Link>
        <button
          onClick={async () => {
            await signOut()
            navigate('/')
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-rose-400/90 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
        >
          <NavIcon d={ICON.signout} className="text-rose-400/90" />
          Sign Out
        </button>
      </div>
    </aside>
  )
}

export default function AdminLayout() {
  const [open, setOpen] = useState(false)
  return (
    <div className="min-h-screen flex bg-[#f8fafc] font-jakarta text-slate-800 antialiased">
      <div className="hidden md:flex flex-col w-64 fixed inset-y-0 left-0 z-40">
        <Sidebar />
      </div>
      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-64 z-50">
            <Sidebar onClose={() => setOpen(false)} />
          </div>
        </div>
      )}
      <div className="flex-1 md:ml-64 flex flex-col min-h-screen min-w-0">
        <div className="md:hidden bg-[#0d1322] text-white px-4 py-3 flex items-center gap-3">
          <button
            onClick={() => setOpen(true)}
            className="p-2 rounded-lg hover:bg-slate-800"
            aria-label="Open menu"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
          <span className="font-semibold">Admin Panel</span>
        </div>
        <main className="flex-1 p-6 md:p-8 lg:p-10 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
