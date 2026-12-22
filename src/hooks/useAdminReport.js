import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { getAdminPeriod } from '../services/ipoService'
import { todayIso } from '../utils/ipoCalendar'
import {
  ADMIN_PERIOD_KEY,
  currentFinancialYear,
  periodBounds,
  readPeriod,
  REPORT_PAGE_SIZE,
  savePeriod,
} from '../utils/reportPeriod'

export function useAdminReport(view, { userId, initialMissing = false } = {}) {
  const { session } = useAuth()
  const adminId = session.user.id
  const [selection, setSelection] = useState(() =>
    readPeriod(adminId, ADMIN_PERIOD_KEY),
  )
  const [currentFY, setCurrentFY] = useState(() =>
    currentFinancialYear(todayIso()),
  )
  const [month, setMonth] = useState('')
  const [page, setPage] = useState(1)
  const [profitPage, setProfitPage] = useState(1)
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [segment, setSegment] = useState('All')
  const [status, setStatus] = useState('')
  const [missing, setMissing] = useState(initialMissing)
  const [refresh, setRefresh] = useState(0)
  const [result, setResult] = useState(null)

  const period = selection ?? 'FY' + currentFY
  const { from, until } = periodBounds(
    missing || view === 'choices' ? 'ALL' : period,
  )

  useEffect(() => {
    const update = () => {
      const year = currentFinancialYear(todayIso())
      if (year === currentFY) return
      setCurrentFY(year)
      if (!selection) {
        setPage(1)
        setProfitPage(1)
        setMonth('')
      }
    }

    const timer = setInterval(update, 60000)
    document.addEventListener('visibilitychange', update)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [selection, currentFY])

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 250)
    return () => clearTimeout(timer)
  }, [search])

  const params = useMemo(() => {
    const base = {
      p_from: from,
      p_until: until,
      p_month: Number(month) || null,
      p_page: page,
    }

    return view === 'user'
      ? { ...base, p_user_id: userId, p_profit_page: profitPage }
      : {
          ...base,
          p_view: view,
          p_search: query,
          p_status: missing ? '' : status,
          p_segment: segment,
          p_missing: missing,
        }
  }, [
    view,
    userId,
    from,
    until,
    month,
    page,
    profitPage,
    query,
    status,
    segment,
    missing,
  ])

  useEffect(() => {
    let active = true

    getAdminPeriod(params)
      .then((report) => {
        if (!active) return

        if (page > 1 && report.total <= (page - 1) * REPORT_PAGE_SIZE) {
          setPage(1)
          return
        }

        if (
          profitPage > 1 &&
          report.profit.count <= (profitPage - 1) * REPORT_PAGE_SIZE
        ) {
          setProfitPage(1)
          return
        }

        setResult({ params, refresh, report })
      })
      .catch((error) => {
        if (active)
          setResult({
            params,
            refresh,
            error: error.message || 'Unable to load this report.',
          })
      })

    return () => {
      active = false
    }
  }, [params, refresh, page, profitPage])

  const loading =
    result?.params !== params ||
    result?.refresh !== refresh ||
    search.trim() !== query

  const report = loading ? null : result?.report

  const selectMonth = (value) => {
    setMonth(value)
    setPage(1)
    setProfitPage(1)
  }

  const selectPeriod = (value) => {
    const next = value === 'FY' + currentFY ? null : value
    savePeriod(adminId, next, ADMIN_PERIOD_KEY)
    setSelection(next)
    setMissing(false)
    selectMonth('')
  }

  return {
    view,
    period,
    currentFY,
    selectPeriod,
    month,
    selectMonth,
    loading,
    error: loading ? '' : result?.error,
    retry: () => setRefresh((n) => n + 1),
    report,
    years: result?.report,
    total: report?.total ?? 0,
    page,
    setPage,
    profitPage,
    setProfitPage,
    missing,
    segment,
    status: missing ? 'COMPLETED' : status,
    search,
    selectMissing: (value) => {
      setMissing(value)
      selectMonth('')
    },
    selectStatus: (value) => {
      setStatus(value)
      if (value !== 'COMPLETED') setMissing(false)
      setPage(1)
    },
    selectSegment: (value) => {
      setSegment(value)
      setPage(1)
    },
    selectSearch: (value) => {
      setSearch(value)
      setPage(1)
    },
  }
}
