import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { getInitials } from '../utils/formatters'

<<<<<<< HEAD
// Items with an `id` scroll to that section of the Home page. Items with a `to` open their own page
// (and, on the Home page, are highlighted while their section - the same `id` - is on screen).
const NAV_ITEMS = [
  { id: 'hero', label: 'Home' },
  { id: 'ipos', label: 'IPOs' },
  { id: 'news', to: '/news', label: 'IPO News' },
  { id: 'calendar', to: '/calendar', label: 'IPO Calendar' },
]

// Home page sections that are tracked while scrolling, bottom-most first.
// 'listing-performance' has no menu item; it is tracked so no other item stays highlighted while it is on screen.
const SPY_SECTIONS = ['listing-performance', 'calendar', 'news', 'ipos', 'hero']

=======
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
function Navbar() {
  const { isAuthenticated, isAdmin, profile, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('hero')

<<<<<<< HEAD
=======
  const navItems = [
    { id: 'hero', label: 'Home' },
    { id: 'ipos', label: 'IPOs' },
    { id: 'how-it-works', label: 'How It Works' },
    { id: 'about', label: 'About' },
  ]

>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
  // Track active section on scroll when on home page
  useEffect(() => {
    if (location.pathname !== '/') {
      setActiveSection('')
      return
    }

    const checkActiveSection = () => {
      const scrollPos = window.scrollY + 160
<<<<<<< HEAD
      for (const sId of SPY_SECTIONS) {
=======
      const sections = ['about', 'how-it-works', 'ipos', 'hero']

      for (const sId of sections) {
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
        if (sId === 'hero') {
          setActiveSection('hero')
          break
        }
        const el = document.getElementById(sId)
        if (el && scrollPos >= el.offsetTop) {
          setActiveSection(sId)
          break
        }
      }
    }

    window.addEventListener('scroll', checkActiveSection, { passive: true })
    checkActiveSection()
    return () => window.removeEventListener('scroll', checkActiveSection)
  }, [location.pathname])

  const scrollToSection = (id) => {
    setOpen(false)
    if (location.pathname === '/') {
      if (id === 'hero') {
        window.scrollTo({ top: 0, behavior: 'smooth' })
        window.history.pushState(null, '', '/')
      } else {
        const el = document.getElementById(id)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
          window.history.pushState(null, '', `#${id}`)
        }
      }
    } else {
      if (id === 'hero') {
        navigate('/')
      } else {
        navigate(`/#${id}`)
      }
    }
  }

<<<<<<< HEAD
  const renderNavItem = (item, mobile) => {
    const isActive = item.to
      ? location.pathname === item.to ||
        (location.pathname === '/' && activeSection === item.id)
      : location.pathname === '/' && activeSection === item.id
    const className = mobile
      ? 'block w-full text-left px-3 py-2.5 text-sm rounded-lg font-medium mb-1 transition-colors ' +
        (isActive
          ? 'bg-emerald-50 text-emerald-700 font-semibold'
          : 'text-slate-700 hover:bg-slate-50')
      : 'px-3 py-2 text-sm rounded-lg font-medium transition-colors cursor-pointer ' +
        (isActive
          ? 'text-emerald-600'
          : 'text-slate-600 hover:text-emerald-600')

    if (item.to) {
      return (
        <Link
          key={item.label}
          to={item.to}
          onClick={() => setOpen(false)}
          className={className}
        >
          {item.label}
        </Link>
      )
    }
    return (
      <button
        key={item.label}
        type="button"
        onClick={() => scrollToSection(item.id)}
        className={className}
      >
        {item.label}
      </button>
    )
  }

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-100 shadow-sm">
=======
  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-200 shadow-sm">
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        <button
          type="button"
          onClick={() => scrollToSection('hero')}
<<<<<<< HEAD
          className="flex items-center gap-2.5 text-left cursor-pointer focus:outline-none"
        >
          <span className="inline-flex items-center justify-center bg-emerald-600 text-white font-bold text-xs px-2 py-1 rounded-md tracking-wider shadow-sm">
            IPO
          </span>
          <span className="text-slate-900 font-bold text-lg tracking-tight hidden sm:block">
            IPO Tracker
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-3 flex-1 ml-8">
          {NAV_ITEMS.map((item) => renderNavItem(item, false))}
=======
          className="flex items-center gap-2 group text-left cursor-pointer focus:outline-none"
        >
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center group-hover:bg-blue-700 transition-colors shadow-sm">
            <span className="text-white font-bold text-xs">IPO</span>
          </div>
          <span className="font-bold text-gray-900 hidden sm:block">IPO Tracker</span>
        </button>

        <nav className="hidden md:flex items-center gap-1">
          {navItems.map(item => {
            const isActive = location.pathname === '/' && activeSection === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className={
                  'px-3.5 py-2 text-sm rounded-lg font-medium transition-colors cursor-pointer ' +
                  (isActive ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900')
                }
              >
                {item.label}
              </button>
            )
          })}
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
        </nav>

        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <>
<<<<<<< HEAD
              <Link
                to={isAdmin ? '/admin/dashboard' : '/user/dashboard'}
                className="btn btn-secondary btn-sm hidden sm:flex"
              >
                {isAdmin ? ' Admin' : ' Dashboard'}
              </Link>
              <div className="relative group">
                <button className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg hover:bg-gray-100">
                  <div className="w-7 h-7 bg-emerald-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs font-bold">
                      {getInitials(profile?.full_name)}
                    </span>
                  </div>
                  <span className="text-sm font-medium text-gray-700 hidden sm:block">
                    {profile?.username}
                  </span>
                </button>
                <div className="absolute right-0 mt-1 w-44 bg-white border border-gray-200 rounded-xl shadow-lg py-1 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150 z-50">
                  <Link
                    to="/user/profile"
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    My Profile
                  </Link>
                  <button
                    onClick={async () => {
                      await signOut()
                      navigate('/')
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    Sign Out
                  </button>
=======
              <Link to={isAdmin ? '/admin/dashboard' : '/user/dashboard'} className="btn btn-secondary btn-sm hidden sm:flex">
                {isAdmin ? '⚙ Admin' : '📊 Dashboard'}
              </Link>
              <div className="relative group">
                <button className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg hover:bg-gray-100">
                  <div className="w-7 h-7 bg-blue-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs font-bold">{getInitials(profile?.full_name)}</span>
                  </div>
                  <span className="text-sm font-medium text-gray-700 hidden sm:block">{profile?.username}</span>
                </button>
                <div className="absolute right-0 mt-1 w-44 bg-white border border-gray-200 rounded-xl shadow-lg py-1
                                opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150 z-50">
                  <Link to="/user/profile" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">My Profile</Link>
                  <button onClick={async () => { await signOut(); navigate('/') }}
                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50">Sign Out</button>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                </div>
              </div>
            </>
          ) : (
            <>
<<<<<<< HEAD
              <Link
                to="/login"
                className="px-3 py-2 text-sm font-semibold text-slate-600 hover:text-emerald-600 transition"
              >
                Log In
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition"
              >
                Register
              </Link>
            </>
          )}
          <button
            onClick={() => setOpen(!open)}
            className="md:hidden p-2 rounded-lg hover:bg-gray-100"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              {open ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              )}
=======
              <Link to="/login"    className="btn btn-ghost btn-sm">Log In</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
            </>
          )}
          <button onClick={() => setOpen(!open)} className="md:hidden p-2 rounded-lg hover:bg-gray-100">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {open ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />}
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden bg-white border-t border-gray-100 px-4 py-2 animate-fade-in shadow-lg">
<<<<<<< HEAD
          {NAV_ITEMS.map((item) => renderNavItem(item, true))}
          {isAuthenticated && (
            <Link
              to={isAdmin ? '/admin/dashboard' : '/user/dashboard'}
              onClick={() => setOpen(false)}
              className="block px-3 py-2.5 text-sm text-emerald-700 font-medium"
            >
              Dashboard
            </Link>
=======
          {navItems.map(item => {
            const isActive = location.pathname === '/' && activeSection === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className={
                  'w-full text-left px-3 py-2.5 text-sm rounded-lg font-medium mb-1 transition-colors ' +
                  (isActive ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-gray-700 hover:bg-gray-50')
                }
              >
                {item.label}
              </button>
            )
          })}
          {isAuthenticated && (
            <Link to={isAdmin ? '/admin/dashboard' : '/user/dashboard'} onClick={() => setOpen(false)}
              className="block px-3 py-2.5 text-sm text-blue-700 font-medium">Dashboard</Link>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
          )}
        </div>
      )}
    </header>
  )
}

<<<<<<< HEAD
const FOOTER_LINKS = [
  { id: 'hero', label: 'Home' },
  { id: 'ipos', label: 'Available & Upcoming IPOs' },
  { to: '/news', label: 'IPO News' },
  { to: '/calendar', label: 'IPO Calendar' },
]

=======
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
function Footer() {
  const navigate = useNavigate()
  const location = useLocation()

  const scrollToSection = (id) => {
    if (location.pathname === '/') {
      if (id === 'hero') {
        window.scrollTo({ top: 0, behavior: 'smooth' })
        window.history.pushState(null, '', '/')
      } else {
        const el = document.getElementById(id)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
          window.history.pushState(null, '', `#${id}`)
        }
      }
    } else {
      if (id === 'hero') {
        navigate('/')
      } else {
        navigate(`/#${id}`)
      }
    }
  }

  return (
<<<<<<< HEAD
    <footer className="bg-[#0b1329] text-slate-300 pt-16 pb-12 border-t border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-slate-800">
          <div className="md:col-span-2 space-y-4">
            <button
              type="button"
              onClick={() => scrollToSection('hero')}
              className="flex items-center gap-2.5 text-left focus:outline-none cursor-pointer"
            >
              <span className="inline-flex items-center justify-center bg-emerald-600 text-white font-bold text-xs px-2 py-1 rounded-md tracking-wider shadow-sm">
                IPO
              </span>
              <span className="text-white font-bold text-lg tracking-tight">
                IPO Tracker
              </span>
            </button>
            <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
              Track IPO participation and manage group investment results. Built
              for transparency and collaborative investment collectives.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-xs text-slate-400">
              {FOOTER_LINKS.map((item) => (
                <li key={item.label}>
                  {item.to ? (
                    <Link
                      to={item.to}
                      className="hover:text-emerald-400 transition"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => scrollToSection(item.id)}
                      className="hover:text-emerald-400 transition cursor-pointer text-left"
                    >
                      {item.label}
                    </button>
                  )}
=======
    <footer className="bg-gray-900 text-gray-400 py-12 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <button
              type="button"
              onClick={() => scrollToSection('hero')}
              className="flex items-center gap-2 mb-3 text-left focus:outline-none cursor-pointer"
            >
              <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xs">IPO</span>
              </div>
              <span className="text-white font-bold text-sm">IPO Tracker</span>
            </button>
            <p className="text-sm text-gray-400 leading-relaxed">
              Track IPO participation and manage group investment results. Built for transparency and collaborative investment collectives.
            </p>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-3 text-sm">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              {[
                { id: 'hero', label: 'Home' },
                { id: 'ipos', label: 'Available & Upcoming IPOs' },
                { id: 'how-it-works', label: 'How It Works' },
                { id: 'about', label: 'About & Disclaimer' }
              ].map(item => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => scrollToSection(item.id)}
                    className="hover:text-white transition-colors cursor-pointer text-left"
                  >
                    {item.label}
                  </button>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                </li>
              ))}
            </ul>
          </div>
          <div>
<<<<<<< HEAD
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Account &amp; Access
            </h4>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li>
                <Link to="/login" className="hover:text-emerald-400 transition">
                  Member Sign In
                </Link>
              </li>
              <li>
                <Link
                  to="/register"
                  className="hover:text-emerald-400 transition"
                >
                  Register Account
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="pt-8 text-center text-[11px] text-slate-500 space-y-2">
          <p>
            © {new Date().getFullYear()} IPO Monitoring &amp; Group Investment
            Tracker. All rights reserved.
          </p>
          <p className="max-w-2xl mx-auto leading-relaxed">
            Does not submit IPO applications directly to stock exchanges.
            Tracking, allotment verification, and result management only.
          </p>
=======
            <h4 className="text-white font-semibold mb-3 text-sm">Account & Access</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/login" className="hover:text-white transition-colors">Member Sign In</Link></li>
              <li><Link to="/register" className="hover:text-white transition-colors">Register Account</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-gray-800 mt-8 pt-6 text-center text-xs text-gray-500">
          <p>© {new Date().getFullYear()} IPO Monitoring & Group Investment Tracker. All rights reserved.</p>
          <p className="mt-1 text-gray-600">Does not submit IPO applications directly to stock exchanges. Tracking, allotment verification, and result management only.</p>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
        </div>
      </div>
    </footer>
  )
}

export default function PublicLayout() {
  return (
<<<<<<< HEAD
    <div className="min-h-screen flex flex-col bg-[#f8fafc] font-jakarta">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
=======
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      <main className="flex-1"><Outlet /></main>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
      <Footer />
    </div>
  )
}
