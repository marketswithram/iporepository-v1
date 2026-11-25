import { Link } from 'react-router-dom'
import IpoCalendar from './IpoCalendar'

/** "IPO Calendar" block of the Home page: this month's IPOs, with a link to the full calendar page. */
export default function HomeCalendarSection() {
  return (
    <section
      id="calendar"
      className="bg-slate-50/70 border-t border-slate-100 py-20 scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 block mb-1">
              • Plan Ahead
            </span>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              IPO Calendar
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Every IPO is shown on each day its bidding is open, and again on
              its listing day.
            </p>
          </div>
          <Link
            to="/calendar"
            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition whitespace-nowrap"
          >
            <span>Open full calendar</span>
            <span>→</span>
          </Link>
        </div>
        <IpoCalendar compact />
      </div>
    </section>
  )
}
