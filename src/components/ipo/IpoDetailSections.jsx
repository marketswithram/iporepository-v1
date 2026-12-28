import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { formatCurrency, formatDate } from '../../utils/formatters'
import {
  subscriptionDisplay,
  subscriptionFillPercent,
} from '../../utils/subscriptionDisplay'
import {
  DASH,
  toNum,
  fmtNum,
  fmtRupees,
  fmtSignedRupees,
  fmtCrore,
  fmtTimes,
  fmtPercent,
  fmtPeriod,
  fmtIncorporation,
  fmtFact,
  listText,
  safeHref,
  hasThirdPartyRef,
  stripThirdPartySentences,
  freshOfsText,
  buildKpiView,
  buildFinancialView,
} from '../../utils/ipoDisplay'
/**
 * The tabs of an IPO page. Used by the public IPO page (/ipos/:id) and by the admin import preview,
 * so the preview shows exactly what the page will show. Every component takes `model`, built by
 * buildDisplayModel() in utils/ipoDisplay.js (it accepts the database row and the import preview).
 */
const TAB_DEFS = [
  { id: 'overview', label: 'Overview & Schedule' },
  { id: 'gmp_sub', label: 'GMP & Subscription' },
  { id: 'lots_quota', label: 'Lots & Quotas' },
  { id: 'financials', label: 'Financials & KPIs' },
  { id: 'company', label: 'Company & Promoters' },
  { id: 'docs_faq', label: 'Documents & FAQs' },
]
const ACCENT = {
  emerald: 'border-emerald-600 text-emerald-600',
  indigo: 'border-indigo-600 text-indigo-700',
}
const CARD =
  'bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-7 shadow-sm'
const CARD_TITLE = 'text-base sm:text-lg font-bold text-slate-900'
const TABLE_HEAD_ROW =
  'border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider bg-slate-50/60'
export function IpoTabBar({ active, onChange, accent = 'emerald' }) {
  return (
    <nav
      aria-label="Tabs"
      className="bg-white border border-slate-200/90 rounded-2xl px-3 shadow-sm overflow-x-auto scrollbar-hide"
    >
           {' '}
      <div className="flex items-center min-w-max space-x-1 sm:space-x-2">
               {' '}
        {TAB_DEFS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            aria-current={active === t.id ? 'page' : undefined}
            className={`px-4 py-4 text-sm border-b-2 whitespace-nowrap transition-colors focus:outline-none cursor-pointer ${
              active === t.id
                ? `font-semibold ${ACCENT[accent] ?? ACCENT.emerald}`
                : 'font-medium text-slate-600 hover:text-slate-900 border-transparent'
            }`}
          >
                        {t.label}         {' '}
          </button>
        ))}
             {' '}
      </div>
         {' '}
    </nav>
  )
}
// ── small building blocks ───────────────────────────────────────────────────
function InfoRow({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 border-b border-slate-100 text-sm">
            <span className="text-slate-500">{label}</span>     {' '}
      <span className="font-bold text-slate-900 text-right">{children}</span> 
       {' '}
    </div>
  )
}
function StatCard({ label, value, sub, valueClass = 'text-slate-900' }) {
  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm hover:border-slate-300 transition-all">
           {' '}
      <p className="text-xs font-medium text-slate-500 tracking-wide">
                {label}     {' '}
      </p>
            <p className={`text-xl font-bold mt-2 ${valueClass}`}>{value}</p>   
       {' '}
      {sub && <p className="text-xs text-slate-400 mt-1 font-medium">{sub}</p>} 
       {' '}
    </div>
  )
}
const CHIP_TONE = {
  slate: 'bg-slate-100 text-slate-700',
  emerald: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
}
function ChipList({ title, items, tone = 'slate' }) {
  if (!Array.isArray(items) || items.length === 0) return null
  return (
    <div className="pt-4">
           {' '}
      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                {title}     {' '}
      </h4>
           {' '}
      <div className="flex flex-wrap gap-2">
               {' '}
        {items.map((item, i) => (
          <span
            key={i}
            className={`px-3 py-1 rounded-lg text-xs font-medium ${CHIP_TONE[tone] ?? CHIP_TONE.slate}`}
          >
                        {item}         {' '}
          </span>
        ))}
             {' '}
      </div>
         {' '}
    </div>
  )
}
function ExternalLink({ href, children }) {
  const safe = safeHref(href)
  if (!safe) return <>{children}</>
  return (
    <a
      href={safe}
      target="_blank"
      rel="noopener noreferrer"
      className="text-emerald-600 hover:text-emerald-700 hover:underline"
    >
            {children}   {' '}
    </a>
  )
}
// ── the four cards above the tabs ───────────────────────────────────────────
export function KeyMetricCards({ model }) {
  const { d, ipo_price, start_date, end_date } = model
  const hasBand = toNum(d.min_price) !== null && toNum(d.max_price) !== null
  const band = hasBand
    ? `${fmtRupees(d.min_price)} – ${fmtRupees(d.max_price)}`
    : toNum(d.max_price) !== null
      ? fmtRupees(d.max_price)
      : DASH
  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
           {' '}
      <StatCard
        label="Issue Price Band"
        value={band}
        sub={`Face Value: ${fmtRupees(d.face_value)}`}
      />
           {' '}
      <StatCard
        label="Lot Size & Min Investment"
        value={formatCurrency(ipo_price)}
        valueClass="text-emerald-600"
        sub={
          toNum(d.lot_size) !== null
            ? `${fmtNum(d.lot_size)} shares per lot`
            : DASH
        }
      />
           {' '}
      <StatCard
        label="Issue Size"
        value={d.issue_size || DASH}
        sub={`Fresh / OFS: ${freshOfsText(d)}`}
      />
           {' '}
      <StatCard
        label="Bidding Window"
        value={formatDate(start_date)}
        sub={`to ${formatDate(end_date)}`}
      />
         {' '}
    </section>
  )
}
// ── tab: Overview & Schedule ────────────────────────────────────────────────
export function OverviewTab({ model }) {
  const { d, issue, start_date, end_date } = model
  const dates = [
    { label: 'IPO Opens', val: start_date },
    { label: 'IPO Closes', val: end_date },
    { label: 'Basis of Allotment', val: d.allotment_date, note: 'Tentative' },
    { label: 'Initiation of Refunds', val: d.refund_date, note: 'Tentative' },
    { label: 'Credit to Demat', val: d.demat_credit_date, note: 'Tentative' },
    {
      label: 'Listing Date',
      val: d.listing_date,
      highlight: true,
      note:
        Array.isArray(d.exchanges) && d.exchanges.length
          ? d.exchanges.join(' / ')
          : '',
    },
  ]
  const objects = Array.isArray(issue.objects_of_the_issue)
    ? issue.objects_of_the_issue
    : []
  return (
    <div className="space-y-6">
           {' '}
      <section className={CARD}>
               {' '}
        <div className="flex items-center justify-between mb-5">
                    <h3 className={CARD_TITLE}>Important IPO Dates</h3>         {' '}
          <span className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-600">
                        {dates.length} Key Milestones          {' '}
          </span>
                 {' '}
        </div>
               {' '}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                   {' '}
          {dates.map((item) => (
            <div
              key={item.label}
              className="bg-slate-50/70 border border-slate-100 rounded-xl p-3.5 text-center"
            >
                           {' '}
              <p className="text-xs text-slate-500 font-medium">{item.label}</p>
                           {' '}
              <p
                className={`text-sm font-bold mt-1 ${item.highlight ? 'text-emerald-600' : 'text-slate-900'}`}
              >
                                {formatDate(item.val)}             {' '}
              </p>
                           {' '}
              {item.note && (
                <span
                  className={`text-[10px] font-medium mt-0.5 inline-block ${item.highlight ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}
                >
                                    {item.note}               {' '}
                </span>
              )}
                         {' '}
            </div>
          ))}
                 {' '}
        </div>
             {' '}
      </section>
           {' '}
      <section className={CARD}>
                <h3 className={`${CARD_TITLE} mb-4`}>Issue Details</h3>       {' '}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8">
                    <InfoRow label="IPO Type">{d.ipo_type || DASH}</InfoRow>   
               {' '}
          <InfoRow label="Market Segment">{d.market_segment || DASH}</InfoRow> 
                  <InfoRow label="Exchanges">{listText(d.exchanges)}</InfoRow> 
                  <InfoRow label="Sale Type">{d.sale_type || DASH}</InfoRow>   
                <InfoRow label="Issue Type">{d.issue_type || DASH}</InfoRow>   
               {' '}
          <InfoRow label="Face Value">
                       {' '}
            {toNum(d.face_value) !== null
              ? `${fmtRupees(d.face_value)} per share`
              : DASH}
                     {' '}
          </InfoRow>
                   {' '}
          <InfoRow label="Cut-off Price">{fmtRupees(d.cutoff_price)}</InfoRow> 
                 {' '}
          <InfoRow label="Total Issue Size">
                        {d.issue_size || issue.total_issue_size || DASH}       
             {' '}
          </InfoRow>
                   {' '}
          <InfoRow label="Retail Portion">
                        {fmtCrore(issue.retail_issue_size)}         {' '}
          </InfoRow>
                   {' '}
          <InfoRow label="Fresh Issue">
                       {' '}
            {d.fresh_issue === true
              ? 'Yes'
              : d.fresh_issue === false
                ? 'No (100% OFS)'
                : DASH}
                     {' '}
          </InfoRow>
                   {' '}
          <InfoRow label="Fresh Issue Amount">
                        {fmtCrore(issue.fresh_issue_amount)}         {' '}
          </InfoRow>
                   {' '}
          <InfoRow label="Fresh Issue Shares">
                        {fmtNum(issue.fresh_issue_shares)}         {' '}
          </InfoRow>
                   {' '}
          <InfoRow label="Offer for Sale (OFS)">
                       {' '}
            {toNum(d.ofs_percentage) !== null
              ? `${fmtNum(d.ofs_percentage)}% of issue`
              : DASH}
                     {' '}
          </InfoRow>
                   {' '}
          <InfoRow label="OFS Amount">{fmtCrore(issue.ofs_amount)}</InfoRow>   
                <InfoRow label="OFS Shares">{fmtNum(d.ofs_shares)}</InfoRow>   
               {' '}
          <InfoRow label="Pre-issue Shares">
                        {fmtNum(d.pre_issue_shares)}         {' '}
          </InfoRow>
                   {' '}
          <InfoRow label="Post-issue Shares">
                        {fmtNum(d.post_issue_shares)}         {' '}
          </InfoRow>
                   {' '}
          <InfoRow label="Company Proceeds">
                        {fmtCrore(d.company_proceeds)}         {' '}
          </InfoRow>
                 {' '}
        </div>
             {' '}
      </section>
           {' '}
      <section className={CARD}>
                <h3 className={`${CARD_TITLE} mb-4`}>Objects of the Issue</h3> 
             {' '}
        {objects.length > 0 ? (
          <ul className="space-y-3 text-sm text-slate-600">
                       {' '}
            {objects.map((obj, i) => (
              <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                               {' '}
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 flex-shrink-0" />
                                <span>{obj}</span>             {' '}
              </li>
            ))}
                     {' '}
          </ul>
        ) : (
          <p className="text-sm text-slate-400 italic">Not specified.</p>
        )}
             {' '}
      </section>
         {' '}
    </div>
  )
}
// ── tab: GMP & Subscription ─────────────────────────────────────────────────
function GmpDisclaimerModal({ open, onClose }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    if (!open) return
    dialogRef.current?.focus()
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
           {' '}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="gmp-disclaimer-title"
        tabIndex={-1}
        className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden outline-none"
      >
               {' '}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-100">
                   {' '}
          <div className="flex items-center gap-2.5 min-w-0">
                       {' '}
            <span
              aria-hidden="true"
              className="w-7 h-7 rounded-full bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center text-sm font-bold flex-shrink-0"
            >
                            ⓘ            {' '}
            </span>
                       {' '}
            <h4
              id="gmp-disclaimer-title"
              className="text-base sm:text-lg font-bold text-slate-900"
            >
                            Grey Market Premium (GMP) Disclaimer          
               {' '}
            </h4>
                     {' '}
          </div>
                   {' '}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-slate-400 hover:text-slate-700 text-2xl leading-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 rounded"
          >
                        ×          {' '}
          </button>
                 {' '}
        </div>
               {' '}
        <div className="px-6 py-5 space-y-4 text-sm text-slate-600 leading-relaxed">
                   {' '}
          <p>
                        Grey Market Premium (GMP) figures are unofficial,
            unverified and             unregulated market information. GMP
            should not be considered an             indicator of an IPO&apos;s
            actual listing price, future market price             or expected
            returns. Actual listing performance may differ            
            significantly from any GMP figure shown.          {' '}
          </p>
                   {' '}
          <p>
                        IPO Tracer does not recommend or participate in grey
            market             transactions. This information is provided for
            informational and             educational purposes only and should
            not be considered investment             advice or a recommendation
            to buy or sell securities.          {' '}
          </p>
                 {' '}
        </div>
               {' '}
        <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex justify-end">
                   {' '}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
          >
                        Close          {' '}
          </button>
                 {' '}
        </div>
             {' '}
      </div>
         {' '}
    </div>,
    document.body,
  )
}

export function GmpSubscriptionTab({ model }) {
  const { gmp, sub } = model
  const [showDisclaimerModal, setShowDisclaimerModal] = useState(false)
  const [now, setNow] = useState(Date.now)
  const subscription = subscriptionDisplay(model, now)
  const { opensAt, closesAt } = subscription
  useEffect(() => {
    if (opensAt === null && closesAt === null) return
    let timer
    function updateClock() {
      clearTimeout(timer)
      const current = Date.now()
      setNow(current)
      const nextChange =
        opensAt !== null && current < opensAt ? opensAt : closesAt
      if (nextChange !== null && current < nextChange) {
        // Browser timeouts are limited to a signed 32-bit delay.
        timer = setTimeout(
          updateClock,
          Math.min(nextChange - current, 2147483647),
        )
      }
    }
    updateClock()
    document.addEventListener('visibilitychange', updateClock)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', updateClock)
    }
  }, [opensAt, closesAt])
  const profit = toNum(gmp.estimated_profit_per_lot)
  const gmpUpdatedLabel =
    gmp.source_update_label && !hasThirdPartyRef(gmp.source_update_label)
      ? gmp.source_update_label
      : 'Recent'
  const subCards = [
    { label: 'Total Overall', value: sub.total, accent: false },
    { label: 'Retail Individual (RII)', value: sub.retail, accent: true },
    { label: 'Non-Institutional (NII / HNI)', value: sub.nii, accent: false },
    { label: 'Qualified Institutional (QIB)', value: sub.qib, accent: false },
    { label: 'Employees (EMP)', value: sub.employees, accent: false },
  ]
  return (
    <div className="space-y-6">
           {' '}
      <section className={CARD}>
               {' '}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100">
                   {' '}
          <div>
                       {' '}
            <div className="flex items-center gap-2 mb-1">
                           {' '}
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-md ${gmp.is_official ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'}`}
              >
                               {' '}
                {gmp.is_official ? 'Official Data' : 'Current GMP Status'}     
                       {' '}
              </span>
                           {' '}
              <span className="text-xs text-slate-500">
                                Updated: {gmpUpdatedLabel}             {' '}
              </span>
                         {' '}
            </div>
                       {' '}
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                            Grey Market Premium (GMP)            {' '}
            </h3>
                       {' '}
            <p className="text-sm text-slate-500 mt-1">
                           {' '}
              {gmp.is_official
                ? 'Official premium data for this issue.'
                : 'Unofficial market premium estimate against the issue price.'}
                         {' '}
            </p>
                     {' '}
          </div>
                   {' '}
          <div className="text-left md:text-right">
                       {' '}
            <div className="text-3xl font-extrabold text-emerald-600">
                            {fmtSignedRupees(gmp.premium)}             {' '}
              {toNum(gmp.premium_percentage) !== null && (
                <span className="text-lg font-semibold">
                                                      (+
                  {fmtNum(gmp.premium_percentage)}%)                {' '}
                </span>
              )}
                         {' '}
            </div>
                       {' '}
            <p className="text-xs text-slate-400 mt-1">
                            Expected Listing Price:              {' '}
              <span className="font-bold text-slate-800">
                                {fmtRupees(gmp.estimated_listing_price)}       
                     {' '}
              </span>
                         {' '}
            </p>
                     {' '}
          </div>
                 {' '}
        </div>
               {' '}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6">
                   {' '}
          <div className="bg-slate-50/80 rounded-xl p-4 border border-slate-100">
                       {' '}
            <p className="text-xs text-slate-500 font-medium">
                            Estimated Profit Per Lot            {' '}
            </p>
                       {' '}
            <p className="text-2xl font-bold text-emerald-600 mt-1">
                            {profit === null ? DASH : fmtSignedRupees(profit)} 
                       {' '}
            </p>
                       {' '}
            <p className="text-xs text-slate-400 mt-0.5">
                           {' '}
              {toNum(gmp.lot_size) !== null
                ? `Lot: ${fmtNum(gmp.lot_size)} shares`
                : ''}
                         {' '}
            </p>
                     {' '}
          </div>
                   {' '}
          <div className="bg-slate-50/80 rounded-xl p-4 border border-slate-100">
                       {' '}
            <p className="text-xs text-slate-500 font-medium">
                            Estimated Premium            {' '}
            </p>
                       {' '}
            <p className="text-2xl font-bold text-slate-900 mt-1">
                            {fmtSignedRupees(gmp.premium)}           {' '}
            </p>
                       {' '}
            <p className="text-xs text-slate-400 mt-0.5">
                            Over the issue price            {' '}
            </p>
                     {' '}
          </div>
                   {' '}
          <div className="bg-slate-50/80 rounded-xl p-4 border border-slate-100">
                       {' '}
            <p className="text-xs text-slate-500 font-medium">
                            Estimated Listing Price            {' '}
            </p>
                       {' '}
            <p className="text-2xl font-bold text-slate-900 mt-1">
                            {fmtRupees(gmp.estimated_listing_price)}         
               {' '}
            </p>
                       {' '}
            <p className="text-xs text-slate-400 mt-0.5">
                           {' '}
              {gmp.estimated_listing_price_formula || 'Issue Price + GMP'}     
                   {' '}
            </p>
                     {' '}
          </div>
                 {' '}
        </div>
               {' '}
        <div className="mt-6 p-4 rounded-xl bg-amber-50/80 border border-amber-200/80 text-xs text-amber-900 leading-relaxed flex flex-wrap items-center justify-between gap-2">
                   {' '}
          <span>
                        <strong>Disclaimer:</strong> Unofficial &amp;
            unregulated market             information. Not an indicator of
            listing price or expected returns.          {' '}
          </span>
                   {' '}
          <button
            type="button"
            onClick={() => setShowDisclaimerModal(true)}
            className="font-semibold text-amber-950 underline underline-offset-2 hover:text-amber-700 whitespace-nowrap cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-500 rounded"
          >
                        ⓘ GMP Disclaimer          {' '}
          </button>
                 {' '}
        </div>
               {' '}
        <GmpDisclaimerModal
          open={showDisclaimerModal}
          onClose={() => setShowDisclaimerModal(false)}
        />
             {' '}
      </section>
           {' '}
      <section className={CARD}>
               {' '}
        <div className="flex items-center justify-between mb-6 gap-3">
                   {' '}
          <div>
                        <h3 className={CARD_TITLE}>Subscription Status</h3>     
                 {' '}
            <p className="text-xs text-slate-500 mt-0.5">
                            {subscription.periodLabel}             {' '}
              {subscription.updatedLabel
                ? ` · Updated ${subscription.updatedLabel}`
                : ''}
                         {' '}
            </p>
                     {' '}
          </div>
                   {' '}
          <span className="text-xs font-semibold px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                        {subscription.trackerLabel}         {' '}
          </span>
                 {' '}
        </div>
               {' '}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                   {' '}
          {subCards.map((c) => {
            const width = subscriptionFillPercent(c.value)
            return (
              <div
                key={c.label}
                className="bg-slate-50/70 border border-slate-100 rounded-xl p-5 hover:border-slate-300 transition-all"
              >
                               {' '}
                <p className="text-xs font-medium text-slate-500 tracking-wide">
                                    {c.label}               {' '}
                </p>
                               {' '}
                <p
                  className={`text-2xl font-extrabold mt-2 ${c.accent ? 'text-emerald-600' : 'text-slate-900'}`}
                >
                                    {fmtTimes(c.value)}               {' '}
                </p>
                               {' '}
                <div
                  className="w-full bg-slate-200 rounded-full h-1.5 mt-3"
                  title="Full bar at 1× subscribed"
                >
                                   {' '}
                  <div
                    className="bg-emerald-600 h-1.5 rounded-full"
                    style={{ width: `${width}%` }}
                  />
                                 {' '}
                </div>
                             {' '}
              </div>
            )
          })}
                 {' '}
        </div>
               {' '}
        <p className="text-xs text-slate-400 mt-4 italic">
                    {subscription.disclaimer}       {' '}
        </p>
             {' '}
      </section>
         {' '}
    </div>
  )
}
// ── tab: Lots & Quotas ──────────────────────────────────────────────────────
export function LotsQuotaTab({ model }) {
  const { quota, lots } = model
  const pct = (v) => (toNum(v) !== null ? `${fmtNum(v)}%` : DASH)
  const quotas = [
    {
      chip: 'QIB Quota',
      chipClass: 'bg-blue-100 text-blue-700',
      valueClass: 'text-slate-900',
      title: 'Qualified Institutional Buyers',
      value: quota.qib_percentage,
      note: 'Allocated to mutual funds, FPIs, and financial institutions.',
    },
    {
      chip: 'Retail Quota',
      chipClass: 'bg-emerald-100 text-emerald-700',
      valueClass: 'text-emerald-600',
      title: 'Retail Individual Investors',
      value: quota.retail_percentage,
      note: 'Available for bids up to ₹2,00,000 for retail participants.',
    },
    {
      chip: 'NII / HNI Quota',
      chipClass: 'bg-purple-100 text-purple-700',
      valueClass: 'text-slate-900',
      title: 'Non-Institutional Investors',
      value: quota.nii_percentage,
      note: 'Split between Small HNI (₹2L–₹10L) and Big HNI (above ₹10L).',
    },
  ]
  return (
    <div className="space-y-6">
           {' '}
      <section className={CARD}>
                <h3 className={`${CARD_TITLE} mb-5`}>Reservation Quota</h3>     
         {' '}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                   {' '}
          {quotas.map((q) => (
            <div
              key={q.chip}
              className="bg-slate-50/70 border border-slate-100 rounded-xl p-5"
            >
                           {' '}
              <div className="flex items-center justify-between">
                               {' '}
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded ${q.chipClass}`}
                >
                                    {q.chip}               {' '}
                </span>
                               {' '}
                <span className={`text-xl font-bold ${q.valueClass}`}>
                                    {pct(q.value)}               {' '}
                </span>
                             {' '}
              </div>
                           {' '}
              <p className="text-sm font-semibold text-slate-800 mt-3">
                                {q.title}             {' '}
              </p>
                           {' '}
              <p className="text-xs text-slate-400 mt-2">{q.note}</p>         
               {' '}
            </div>
          ))}
                 {' '}
        </div>
             {' '}
      </section>
           {' '}
      <section className={CARD}>
               {' '}
        <h3 className={`${CARD_TITLE} mb-6`}>
                    Lot Size &amp; Application Breakdown        {' '}
        </h3>
               {' '}
        {lots.length > 0 ? (
          <div className="overflow-x-auto">
                       {' '}
            <table className="w-full text-left text-sm">
                           {' '}
              <thead>
                               {' '}
                <tr className={TABLE_HEAD_ROW}>
                                   {' '}
                  <th className="py-3.5 px-4 rounded-l-lg">
                                        Application Category                
                     {' '}
                  </th>
                                    <th className="py-3.5 px-4">Lots</th>       
                            <th className="py-3.5 px-4">Shares</th>             
                     {' '}
                  <th className="py-3.5 px-4 rounded-r-lg text-right">
                                        Amount (₹)                  {' '}
                  </th>
                                 {' '}
                </tr>
                             {' '}
              </thead>
                           {' '}
              <tbody className="divide-y divide-slate-100">
                               {' '}
                {lots.map((l, idx) => (
                  <tr key={idx}>
                                       {' '}
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                                            {l.category}                   {' '}
                    </td>
                                       {' '}
                    <td className="py-3.5 px-4 text-slate-600">
                                            {fmtNum(l.lots)}                 
                       {' '}
                    </td>
                                       {' '}
                    <td className="py-3.5 px-4 text-slate-600">
                                            {fmtNum(l.shares)}                 
                       {' '}
                    </td>
                                       {' '}
                    <td className="py-3.5 px-4 font-bold text-slate-900 text-right">
                                           {' '}
                      {toNum(l.amount) !== null
                        ? formatCurrency(l.amount)
                        : DASH}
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
        ) : (
          <p className="text-sm text-slate-400 italic">
                        No lot size breakdown available.          {' '}
          </p>
        )}
             {' '}
      </section>
         {' '}
    </div>
  )
}
// ── tab: Financials & KPIs ──────────────────────────────────────────────────
export function FinancialsTab({ model }) {
  const { fin, kpi } = model
  const finView = buildFinancialView(fin)
  const kpiView = buildKpiView(kpi)
  return (
    <div className="space-y-6">
           {' '}
      <section className={CARD}>
                <h3 className={`${CARD_TITLE} mb-5`}>Key Valuation Metrics</h3> 
             {' '}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                   {' '}
          {kpiView.cards.map((item) => (
            <div
              key={item.key}
              className="p-4 rounded-xl bg-slate-50/70 border border-slate-100"
            >
                           {' '}
              <p className="text-xs text-slate-500 font-medium">{item.label}</p>
                           {' '}
              <p
                className={`text-xl font-bold mt-1 ${item.empty ? 'text-slate-400' : 'text-slate-900'}`}
              >
                                {item.text}             {' '}
              </p>
                         {' '}
            </div>
          ))}
                 {' '}
        </div>
             {' '}
      </section>
           {' '}
      <section className={CARD}>
               {' '}
        <div className="flex items-center justify-between mb-5 gap-3">
                   {' '}
          <div>
                       {' '}
            <h3 className={CARD_TITLE}>Financial Statements Comparison</h3>     
                 {' '}
            <p className="text-xs text-slate-500 mt-0.5">
                            Unit: {fin.unit || '₹ in Crores'} · Currency:      
                      {fin.currency || 'INR'}           {' '}
            </p>
                     {' '}
          </div>
                   {' '}
          {finView.periods.length > 0 && (
            <span className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-600 whitespace-nowrap">
                            {finView.periods.length}-Period Trend          
               {' '}
            </span>
          )}
                 {' '}
        </div>
               {' '}
        {finView.rows.length > 0 ? (
          <div className="overflow-x-auto">
                       {' '}
            <table className="w-full text-left text-sm">
                           {' '}
              <thead>
                               {' '}
                <tr className={TABLE_HEAD_ROW}>
                                   {' '}
                  <th className="py-3 px-4 rounded-l-lg">Particulars</th>       
                           {' '}
                  {finView.periods.map((p, i) => (
                    <th
                      key={p}
                      className={`py-3 px-4 ${i === finView.periods.length - 1 ? 'rounded-r-lg' : ''}`}
                    >
                                            {p}                   {' '}
                    </th>
                  ))}
                                 {' '}
                </tr>
                             {' '}
              </thead>
                           {' '}
              <tbody className="divide-y divide-slate-100">
                               {' '}
                {finView.rows.map((row) => (
                  <tr key={row.key}>
                                       {' '}
                    <td className="py-3 px-4 font-semibold text-slate-900">
                                            {row.label}                   {' '}
                    </td>
                                       {' '}
                    {row.cells.map((c, i) => (
                      <td
                        key={c.period}
                        className={`py-3 px-4 ${i === row.cells.length - 1 ? 'font-bold text-slate-900' : 'text-slate-600'}`}
                      >
                                                {c.text}                   
                         {' '}
                      </td>
                    ))}
                                     {' '}
                  </tr>
                ))}
                             {' '}
              </tbody>
                         {' '}
            </table>
                     {' '}
          </div>
        ) : (
          <p className="text-sm text-slate-400 italic">
                        Financial statements data is not available.        
             {' '}
          </p>
        )}
             {' '}
      </section>
           {' '}
      {kpiView.rows.length > 0 && (
        <section className={CARD}>
                   {' '}
          <h3 className={`${CARD_TITLE} mb-5`}>
                        Financial Ratios &amp; Key Indicators          {' '}
          </h3>
                   {' '}
          <div className="overflow-x-auto">
                       {' '}
            <table className="w-full text-left text-sm">
                           {' '}
              <thead>
                               {' '}
                <tr className={TABLE_HEAD_ROW}>
                                   {' '}
                  <th className="py-3 px-4 rounded-l-lg">Ratio</th>             
                     {' '}
                  {kpiView.periods.map((p, i) => (
                    <th
                      key={p}
                      className={`py-3 px-4 ${i === kpiView.periods.length - 1 ? 'rounded-r-lg' : ''}`}
                    >
                                            {fmtPeriod(p)}                 
                       {' '}
                    </th>
                  ))}
                                 {' '}
                </tr>
                             {' '}
              </thead>
                           {' '}
              <tbody className="divide-y divide-slate-100">
                               {' '}
                {kpiView.rows.map((row) => (
                  <tr key={row.key}>
                                       {' '}
                    <td className="py-3 px-4 font-semibold text-slate-900">
                                            {row.label}                   {' '}
                    </td>
                                       {' '}
                    {kpiView.periods.map((p, i) => (
                      <td
                        key={p}
                        className={`py-3 px-4 ${i === kpiView.periods.length - 1 ? 'font-bold text-slate-900' : 'text-slate-600'}`}
                      >
                                               {' '}
                        {row.values[p] === null || row.values[p] === undefined
                          ? DASH
                          : row.unit === '%'
                            ? fmtPercent(row.values[p])
                            : fmtNum(row.values[p])}
                                             {' '}
                      </td>
                    ))}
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
        </section>
      )}
         {' '}
    </div>
  )
}
// ── tab: Company & Promoters ────────────────────────────────────────────────
export function CompanyTab({ model }) {
  const { comp, issue, contact } = model
  const facts = Array.isArray(comp.key_facts) ? comp.key_facts : []
  const registrar =
    issue.registrar && typeof issue.registrar === 'object'
      ? issue.registrar
      : null
  const registrarUrl = safeHref(registrar?.website)
  return (
    <div className="space-y-6">
           {' '}
      <section className={CARD}>
                <h3 className={`${CARD_TITLE} mb-3`}>About the Company</h3>     
         {' '}
        <p className="text-sm text-slate-600 leading-relaxed mb-4">
                   {' '}
          {stripThirdPartySentences(comp.summary) ||
            'Company overview not provided.'}
                 {' '}
        </p>
               {' '}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border-t border-slate-100 pt-4">
                   {' '}
          <div>
                       {' '}
            <span className="text-slate-500 text-xs block">
                            Industry Segment            {' '}
            </span>
                       {' '}
            <span className="font-bold text-slate-900">
                            {comp.industry || DASH}           {' '}
            </span>
                     {' '}
          </div>
                   {' '}
          <div>
                       {' '}
            <span className="text-slate-500 text-xs block">Incorporation</span> 
                     {' '}
            <span className="font-bold text-slate-900">
                            {fmtIncorporation(comp.incorporation_month)}       
                 {' '}
            </span>
                     {' '}
          </div>
                   {' '}
          <div>
                       {' '}
            <span className="text-slate-500 text-xs block">Key Promoters</span> 
                     {' '}
            <span className="font-bold text-slate-900">
                            {listText(comp.promoters)}           {' '}
            </span>
                     {' '}
          </div>
                   {' '}
          {comp.customer_count !== null &&
            comp.customer_count !== undefined && (
              <div>
                               {' '}
                <span className="text-slate-500 text-xs block">
                                    Customer Base                {' '}
                </span>
                               {' '}
                <span className="font-bold text-slate-900">
                                    {fmtNum(comp.customer_count)}             
                   {' '}
                </span>
                             {' '}
              </div>
            )}
                 {' '}
        </div>
               {' '}
        {facts.length > 0 && (
          <div className="pt-4 mt-4 border-t border-slate-100">
                       {' '}
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                            Key Facts            {' '}
            </h4>
                       {' '}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
                           {' '}
              {facts.map((f, i) => (
                <InfoRow key={i} label={f.label}>
                                    {fmtFact(f.value)}               {' '}
                </InfoRow>
              ))}
                         {' '}
            </div>
                     {' '}
          </div>
        )}
               {' '}
        <div className="mt-2 border-t border-slate-100 space-y-0">
                   {' '}
          <ChipList
            title="Core Business Activities"
            items={comp.business_activities}
          />
                   {' '}
          <ChipList
            title="Major End-User Clients & OEM Tier 1s"
            items={comp.major_customers}
            tone="emerald"
          />
                   {' '}
          <ChipList
            title="Manufacturing Facilities"
            items={comp.manufacturing_locations}
          />
                   {' '}
          <ChipList
            title="Export Markets"
            items={comp.countries_exported_to}
            tone="emerald"
          />
                    <ChipList title="Facilities" items={comp.facilities} />
                   {' '}
          <ChipList title="Major Projects" items={comp.major_projects} />
                   {' '}
          <ChipList
            title="UL Listed Certifications"
            items={comp.ul_listed_certifications}
            tone="emerald"
          />
                   {' '}
          <ChipList
            title="FM Approved Certifications"
            items={comp.fm_approved_certifications}
            tone="emerald"
          />
                 {' '}
        </div>
             {' '}
      </section>
           {' '}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               {' '}
        <section className={CARD}>
                   {' '}
          <h3 className="text-base font-bold text-slate-900 mb-4">
                        Intermediaries &amp; Registrar          {' '}
          </h3>
                   {' '}
          <div className="space-y-5 text-sm">
                       {' '}
            <div>
                           {' '}
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                Book Running Lead Managers              {' '}
              </h4>
                           {' '}
              {Array.isArray(issue.lead_managers) &&
              issue.lead_managers.length > 0 ? (
                <ul className="space-y-1.5 text-slate-700">
                                   {' '}
                  {issue.lead_managers.map((lm, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                                           {' '}
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 flex-shrink-0" />
                                            <span>{lm}</span>                 
                       {' '}
                    </li>
                  ))}
                                 {' '}
                </ul>
              ) : (
                <p className="text-slate-400 italic">None listed</p>
              )}
                         {' '}
            </div>
                       {' '}
            <div>
                           {' '}
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                Issue Registrar              {' '}
              </h4>
                           {' '}
              <div className="space-y-1 text-slate-700">
                               {' '}
                <p className="font-bold text-slate-900">
                                    {registrar?.name || DASH}             
                   {' '}
                </p>
                               {' '}
                {registrar?.phone && <p>Phone: {registrar.phone}</p>}           
                    {registrar?.email && <p>Email: {registrar.email}</p>}       
                       {' '}
                {registrarUrl && (
                  <p>
                                       {' '}
                    <ExternalLink href={registrarUrl}>
                                            {registrarUrl}                 
                       {' '}
                    </ExternalLink>
                                     {' '}
                  </p>
                )}
                             {' '}
              </div>
                         {' '}
            </div>
                     {' '}
          </div>
                 {' '}
        </section>
               {' '}
        <section className={CARD}>
                   {' '}
          <h3 className="text-base font-bold text-slate-900 mb-4">
                        Contact Details          {' '}
          </h3>
                   {' '}
          <div className="space-y-3.5 text-sm">
                       {' '}
            <div className="flex items-start justify-between gap-4 pb-2 border-b border-slate-100">
                           {' '}
              <span className="text-slate-500">Registered Office</span>         
                 {' '}
              <span className="font-medium text-slate-800 text-right">
                                {contact.address || DASH}             {' '}
              </span>
                         {' '}
            </div>
                       {' '}
            <div className="flex items-start justify-between gap-4 pb-2 border-b border-slate-100">
                            <span className="text-slate-500">Phone</span>       
                   {' '}
              <span className="font-bold text-slate-900 text-right">
                                {contact.phone || DASH}             {' '}
              </span>
                         {' '}
            </div>
                       {' '}
            <div className="flex items-start justify-between gap-4 pb-2 border-b border-slate-100">
                            <span className="text-slate-500">Email</span>       
                   {' '}
              <span className="text-xs text-slate-800 text-right break-all">
                                {contact.email || DASH}             {' '}
              </span>
                         {' '}
            </div>
                       {' '}
            <div className="flex items-start justify-between gap-4">
                            <span className="text-slate-500">Website</span>     
                     {' '}
              <span className="font-medium text-right break-all">
                               {' '}
                {contact.website ? (
                  <ExternalLink href={contact.website}>
                                        {contact.website}                 {' '}
                  </ExternalLink>
                ) : (
                  DASH
                )}
                             {' '}
              </span>
                         {' '}
            </div>
                     {' '}
          </div>
                 {' '}
        </section>
             {' '}
      </div>
         {' '}
    </div>
  )
}
// ── tab: Documents & FAQs ───────────────────────────────────────────────────
function DocCard({ title, subtitle, href, buttonLabel, iconClass, primary }) {
  const safe = safeHref(href)
  return (
    <div className="flex items-center justify-between gap-3 p-4 rounded-xl border border-slate-200/90 hover:border-emerald-300 transition-all bg-slate-50/50">
           {' '}
      <div className="flex items-center gap-3 min-w-0">
               {' '}
        <div
          className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-xs flex-shrink-0 ${iconClass}`}
        >
                    PDF        {' '}
        </div>
               {' '}
        <div className="min-w-0">
                   {' '}
          <p className="font-semibold text-slate-900 text-sm">{title}</p>       
            <p className="text-xs text-slate-400">{subtitle}</p>       {' '}
        </div>
             {' '}
      </div>
           {' '}
      {safe ? (
        <a
          href={safe}
          target="_blank"
          rel="noopener noreferrer"
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors shadow-sm ${
            primary
              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
              : 'bg-white border border-slate-200 hover:bg-slate-50 text-slate-700'
          }`}
        >
                    {buttonLabel} ↗        {' '}
        </a>
      ) : (
        <span className="text-xs text-slate-400 italic whitespace-nowrap">
                    Not available        {' '}
        </span>
      )}
         {' '}
    </div>
  )
}
function FaqItem({ index, question, answer }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border border-slate-200/80 rounded-xl overflow-hidden transition-all">
           {' '}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full px-5 py-4 text-left font-semibold text-sm text-slate-900 flex justify-between items-center gap-3 bg-slate-50/50 hover:bg-slate-50 focus:outline-none cursor-pointer"
      >
               {' '}
        <span>
                    {index}. {question}       {' '}
        </span>
               {' '}
        <span
          className={`text-lg font-bold flex-shrink-0 ${open ? 'text-emerald-600' : 'text-slate-400'}`}
        >
                    {open ? '−' : '+'}       {' '}
        </span>
             {' '}
      </button>
           {' '}
      {open && (
        <div className="px-5 py-4 text-xs sm:text-sm text-slate-600 border-t border-slate-100 bg-white leading-relaxed">
                    {answer}       {' '}
        </div>
      )}
         {' '}
    </div>
  )
}
export function DocsFaqTab({ model }) {
  const { docs, faqs } = model
  const docNotes = stripThirdPartySentences(docs.document_notes)
  const list = Array.isArray(faqs)
    ? faqs
        .filter((f) => f && !hasThirdPartyRef(f.question))
        .map((f) => ({
          ...f,
          answer: stripThirdPartySentences(f.answer),
        }))
        .filter((f) => f.answer)
    : []
  return (
    <div className="space-y-6">
           {' '}
      <section className={CARD}>
               {' '}
        <h3 className={`${CARD_TITLE} mb-4`}>
                    Official Prospectus &amp; Filings        {' '}
        </h3>
               {' '}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   {' '}
          <DocCard
            title="Draft Red Herring Prospectus (DRHP)"
            subtitle="Filed with SEBI"
            href={docs.drhp_link}
            buttonLabel="View DRHP"
            iconClass="bg-red-100 text-red-700"
          />
                   {' '}
          <DocCard
            title="Red Herring Prospectus (RHP)"
            subtitle="Registered with ROC"
            href={docs.rhp_link}
            buttonLabel="View RHP"
            iconClass="bg-emerald-100 text-emerald-700"
            primary
          />
                 {' '}
        </div>
               {' '}
        {docNotes && (
          <p className="text-xs text-slate-500 mt-4 italic">{docNotes}</p>
        )}
             {' '}
      </section>
           {' '}
      <section className={CARD}>
               {' '}
        <div className="flex items-center justify-between mb-5 gap-3">
                   {' '}
          <h3 className={CARD_TITLE}>
                        Frequently Asked Questions ({list.length} FAQs)        
             {' '}
          </h3>
                   {' '}
          {list.length > 0 && (
            <span className="text-xs text-slate-400 hidden sm:inline">
                            Click question to view answer            {' '}
            </span>
          )}
                 {' '}
        </div>
               {' '}
        {list.length > 0 ? (
          <div className="space-y-3">
                       {' '}
            {list.map((f, i) => (
              <FaqItem
                key={i}
                index={i + 1}
                question={f.question}
                answer={f.answer}
              />
            ))}
                     {' '}
          </div>
        ) : (
          <p className="text-sm text-slate-400 italic">
                        No FAQs available for this IPO.          {' '}
          </p>
        )}
             {' '}
      </section>
         {' '}
    </div>
  )
}
// ── picks the tab body ──────────────────────────────────────────────────────
export function IpoTabContent({ tab, model }) {
  switch (tab) {
    case 'gmp_sub':
      return <GmpSubscriptionTab model={model} />
    case 'lots_quota':
      return <LotsQuotaTab model={model} />
    case 'financials':
      return <FinancialsTab model={model} />
    case 'company':
      return <CompanyTab model={model} />
    case 'docs_faq':
      return <DocsFaqTab model={model} />
    default:
      return <OverviewTab model={model} />
  }
}
