import IpoCalendar from '../../components/calendar/IpoCalendar'

/** /calendar - the full IPO calendar. */
export default function IpoCalendarPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fade-in">
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full mb-2 uppercase tracking-wider">
          <span>●</span> Plan Ahead
        </div>

        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
          IPO Calendar
        </h1>

        <p className="text-gray-500 text-sm mt-1 max-w-2xl">
          Every IPO is shown on each day its bidding is open (from the open date
          to the close date), and again on its listing day. Select a day to see
          the details, and open an IPO for its full page.
        </p>
      </div>

      <IpoCalendar />
    </div>
  )
}
