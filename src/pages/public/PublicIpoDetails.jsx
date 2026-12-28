import { useEffect, useState } from 'react'
import { useLocation, useParams, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getIpoWithDetails } from '../../services/ipoService'
import { formatDate, getIpoStatusLabel } from '../../utils/formatters'
import { buildDisplayModel, formatExchanges } from '../../utils/ipoDisplay'
import { buildLoginRedirectPath } from '../../utils/authRedirect'
import { isBiddingOver, ipoPhase } from '../../utils/ipoPhase'
import {
  KeyMetricCards,
  IpoTabBar,
  IpoTabContent,
} from '../../components/ipo/IpoDetailSections'

const STATUS_PILL = {
  OPEN: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  UPCOMING: 'bg-blue-50 text-blue-700 border-blue-200',
  CLOSED: 'bg-amber-50 text-amber-700 border-amber-200',
  PROCESSING: 'bg-blue-50 text-blue-700 border-blue-200',
  COMPLETED: 'bg-purple-50 text-purple-700 border-purple-200',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
}
const STATUS_PILL_DEFAULT = 'bg-slate-100 text-slate-600 border-slate-200'

export default function PublicIpoDetails() {
  const { ipoId } = useParams()
  const { state } = useLocation()
  const { isAuthenticated, isAdmin } = useAuth()

  const [ipo, setIpo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    let isMounted = true

    getIpoWithDetails(ipoId)
      .then((data) => {
        if (!isMounted) return
        if (!data) {
          setError('IPO not found.')
          return
        } // If not admin and status is DRAFT or CANCELLED, do not expose to public
        if (
          !isAdmin &&
          (data.status === 'DRAFT' || data.status === 'CANCELLED')
        ) {
          setError('This IPO is currently not published for public viewing.')
          return
        }
        setIpo(data)
      })
      .catch((err) => {
        if (!isMounted) return
        console.error('Error loading IPO:', err)
        setError('Failed to load IPO details. Please try again later.')
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [ipoId, isAdmin])

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
               {' '}
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
             {' '}
      </div>
    )
  }

  if (error || !ipo) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
               {' '}
        <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl">
                           {' '}
        </div>
               {' '}
        <h2 className="text-xl font-bold text-slate-800 mb-2">
                    IPO Details Unavailable        {' '}
        </h2>
               {' '}
        <p className="text-slate-500 mb-6">
                    {error || 'The requested IPO could not be found.'}     
           {' '}
        </p>
               {' '}
        <Link
          to="/#ipos"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition-colors"
        >
                    ← Browse All IPOs        {' '}
        </Link>
             {' '}
      </div>
    )
  }

  const d = ipo.details || {}
  const phase = ipoPhase(ipo)
  const isUpcoming = phase === 'UPCOMING'
  const isClosed = phase === 'CLOSED'
  const displayStatus =
    isClosed && ipo.status === 'OPEN'
      ? 'CLOSED'
      : isUpcoming
        ? 'UPCOMING'
        : ipo.status
  const isOpen = displayStatus === 'OPEN'
  const archiveLink = state?.archiveLink?.startsWith('/completed-ipos/')
    ? state.archiveLink
    : null
  const opensOn = formatDate(ipo.start_date)
  const biddingOver = isOpen && isBiddingOver(ipo)
  const model = buildDisplayModel({
    ipo_price: ipo.ipo_price,
    start_date: ipo.start_date,
    end_date: ipo.end_date,
    details: ipo.details,
  })
  const applyTo = isAuthenticated
    ? `/user/apply/${ipo.id}`
    : buildLoginRedirectPath(
        isOpen ? `/user/apply/${ipo.id}` : `/ipos/${ipo.id}`,
      )

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6 animate-fade-in">
            {/* Breadcrumb & status */}     {' '}
      <div className="flex items-center justify-between">
               {' '}
        <Link
          to={archiveLink || '/#ipos'}
          className="inline-flex items-center text-sm font-medium text-emerald-600 hover:text-emerald-700 transition-colors group"
        >
                   {' '}
          <span className="mr-1 group-hover:-translate-x-0.5 transition-transform">
                        ←          {' '}
          </span>{' '}
                    {archiveLink ? 'Back to Completed IPOs' : 'Back to IPO Hub'}
                 {' '}
        </Link>
               {' '}
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_PILL[displayStatus] ?? STATUS_PILL_DEFAULT}`}
        >
                    {getIpoStatusLabel(displayStatus)}       {' '}
        </span>
             {' '}
      </div>
            {/* Header card */}     {' '}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-sm">
               {' '}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                   {' '}
          <div>
                       {' '}
            <div className="flex flex-wrap items-center gap-2 mb-3">
                           {' '}
              <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-600">
                                {d.ipo_type || 'IPO'}             {' '}
              </span>
                           {' '}
              {formatExchanges(d) && (
                <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-600">
                  {formatExchanges(d)}
                </span>
              )}
              {d.company_details?.industry && (
                <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-50 text-slate-500 border border-slate-200/70">
                  {d.company_details.industry}
                </span>
              )}
                           {' '}
              {isOpen && !biddingOver && (
                <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    Bidding Active                {' '}
                </span>
              )}
                           {' '}
              {biddingOver && (
                <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                    Bidding Closed                {' '}
                </span>
              )}
                         {' '}
            </div>
                       {' '}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                            {ipo.ipo_name}           {' '}
            </h1>
                       {' '}
            <p className="text-sm text-slate-500 mt-1.5 font-normal">
                            {d.company_name || ipo.ipo_name}           {' '}
            </p>
                     {' '}
          </div>
                   {' '}
          {!isClosed && (
            <div className="flex-shrink-0 flex flex-col items-stretch sm:items-center gap-1.5">
                         {' '}
              {isUpcoming ? (
                <span className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-xl font-semibold text-sm text-blue-700 bg-blue-50 border border-blue-200 cursor-not-allowed">
                                  Applications open on {opensOn}           
                   {' '}
                </span>
              ) : (
                <Link
                  to={applyTo}
                  className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-xl font-semibold text-sm text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 transition-all shadow-md shadow-emerald-600/20"
                >
                                 {' '}
                  {isAuthenticated ? 'Apply for this IPO' : 'Log In to Apply'} 
                             {' '}
                </Link>
              )}
                         {' '}
              {!isAuthenticated && !isUpcoming && (
                <span className="text-[11px] text-slate-400 text-center">
                                  Authenticated members only              {' '}
                </span>
              )}
                       {' '}
            </div>
          )}
                 {' '}
        </div>
             {' '}
      </section>
            {/* Key metrics */}
            <KeyMetricCards model={model} />      {/* Tabs */}
            <IpoTabBar active={activeTab} onChange={setActiveTab} />
            <IpoTabContent tab={activeTab} model={model} />     {' '}
      {/* Bottom participation banner */}     {' '}
      {!isClosed && (
        <section className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-5">
                 {' '}
          <div className="space-y-1 text-center sm:text-left">
                     {' '}
            <h3 className="text-base font-bold text-slate-900">
                          Interested in participating in {ipo.ipo_name}?        
               {' '}
            </h3>
                     {' '}
            <p className="text-xs sm:text-sm text-slate-600">
                         {' '}
              {isUpcoming
                ? `Bidding opens on ${opensOn} and closes on ${formatDate(ipo.end_date)}. You can apply once it opens.`
                : biddingOver
                  ? `Bidding closed on ${formatDate(ipo.end_date)} at 5:00 PM IST. Members can still record their application with the group.`
                  : `Bidding is open until ${formatDate(ipo.end_date)}, 5:00 PM IST. Members can track their bids and group allocation.`}
                       {' '}
            </p>
                   {' '}
          </div>
                 {' '}
          {!isUpcoming && (
            <Link
              to={applyTo}
              className="w-full sm:w-auto flex-shrink-0 inline-flex items-center justify-center px-6 py-2.5 rounded-xl font-semibold text-sm text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 transition-all shadow-md shadow-emerald-600/20 whitespace-nowrap"
            >
                        {isAuthenticated ? 'Apply Now' : 'Log In to Apply'}    
                    <span className="ml-1.5 font-bold">→</span>       {' '}
            </Link>
          )}
               {' '}
        </section>
      )}
         {' '}
    </div>
  )
}
