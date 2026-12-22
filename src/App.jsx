import { useEffect } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import {
  ProtectedRoute,
  AdminRoute,
  PublicOnlyRoute,
} from './routes/RouteGuards'

import PublicLayout from './layouts/PublicLayout'
import UserLayout from './layouts/UserLayout'
import AdminLayout from './layouts/AdminLayout'

import Home from './pages/public/Home'
import CompletedIpos from './pages/public/CompletedIpos'
import IpoNews from './pages/public/IpoNews'
import IpoCalendarPage from './pages/public/IpoCalendarPage'
import PublicIpoDetails from './pages/public/PublicIpoDetails'
import About from './pages/public/About'
import Login from './pages/public/Login'
import Register from './pages/public/Register'
import ForgotPassword from './pages/public/ForgotPassword'
import ResetPassword from './pages/public/ResetPassword'

import UserDashboard from './pages/user/Dashboard'
import AvailableIpos from './pages/user/AvailableIpos'
import Apply from './pages/user/Apply'
import History from './pages/user/History'
import ProfitLoss from './pages/user/ProfitLoss'
import UserProfile from './pages/user/Profile'
import IpoResult from './pages/user/IpoResult'

import AdminDashboard from './pages/admin/Dashboard'
import IpoList from './pages/admin/ipos/IpoList'
import CreateIpo from './pages/admin/ipos/CreateIpo'
import IpoDetails from './pages/admin/ipos/IpoDetails'
import ImportResults from './pages/admin/ipos/ImportResults'
import AutomatedSettlement from './pages/admin/ipos/AutomatedSettlement'
import AdminUsers from './pages/admin/Users'
import SecurityDeposits from './pages/admin/SecurityDeposits'
import UserDetails from './pages/admin/UserDetails'
import CreateUser from './pages/admin/CreateUser'
import AdminReports from './pages/admin/Reports'
import AdminNews from './pages/admin/News'
import AdminListingPerformance from './pages/admin/ListingPerformance'
import PendingApproval from './pages/public/PendingApproval'
import NotFound from './pages/NotFound'

/**
 * Links from Supabase emails can land on any page (it falls back to the site address when the redirect
 * address is not on its allow-list). Send reset links, and "link expired" errors, to the reset page.
 */
function AuthLinkRedirect() {
  const { isPasswordRecovery } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (location.pathname === '/reset-password') return
    const url = window.location.hash + window.location.search
    const isRecovery = isPasswordRecovery || /[#&?]type=recovery\b/.test(url)
    const isExpired =
      /[#&?](?:error_code=otp_expired|error=access_denied)\b/.test(url)
    if (isRecovery || isExpired) {
      navigate(
        {
          pathname: '/reset-password',
          hash: window.location.hash,
          search: window.location.search,
        },
        { replace: true },
      )
    }
  }, [isPasswordRecovery, location.pathname, navigate])

  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AuthLinkRedirect />
        <Routes>
          {/* PUBLIC */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/how-it-works" element={<Navigate to="/" replace />} />
            <Route path="/ipos" element={<Navigate to="/#ipos" replace />} />
            <Route path="/news" element={<IpoNews />} />
            <Route path="/calendar" element={<IpoCalendarPage />} />
            <Route path="/ipos/:ipoId" element={<PublicIpoDetails />} />
            <Route path="/completed-ipos/:year?" element={<CompletedIpos />} />
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <Login />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnlyRoute>
                  <Register />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/forgot-password"
              element={
                <PublicOnlyRoute>
                  <ForgotPassword />
                </PublicOnlyRoute>
              }
            />
            <Route path="/reset-password" element={<ResetPassword />} />
          </Route>
          {/* STANDALONE STATUS ROUTES */}
          <Route path="/pending-approval" element={<PendingApproval />} />
          {/* USER */}
          <Route
            path="/user"
            element={
              <ProtectedRoute>
                <UserLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<UserDashboard />} />
            <Route path="ipos" element={<AvailableIpos />} />
            <Route path="apply/:ipoId" element={<Apply />} />
            <Route path="ipos/:participationId" element={<IpoResult />} />
            <Route path="history" element={<History />} />
            <Route path="profit-loss" element={<ProfitLoss />} />
            <Route path="profile" element={<UserProfile />} />
          </Route>
          {/* ADMIN */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="ipos" element={<IpoList />} />
            <Route path="ipos/create" element={<CreateIpo />} />
            <Route path="ipos/:ipoId" element={<IpoDetails />} />
            <Route path="ipos/:ipoId/results" element={<ImportResults />} />
            <Route
              path="ipos/:ipoId/automated-settlement"
              element={<AutomatedSettlement />}
            />
            <Route
              path="ipos/automated-settlement"
              element={<AutomatedSettlement />}
            />
            <Route path="users" element={<AdminUsers />} />
            <Route path="security-deposits" element={<SecurityDeposits />} />
            <Route path="users/create" element={<CreateUser />} />
            <Route path="users/:userId" element={<UserDetails />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="news" element={<AdminNews />} />
            <Route
              path="listing-performance"
              element={<AdminListingPerformance />}
            />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
