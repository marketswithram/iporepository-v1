import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { getMemberIpoReport } from '../services/ipoService'
import { todayIso } from '../utils/ipoCalendar'
import {
  currentFinancialYear,
  periodBounds,
  readPeriod,
  savePeriod,
  REPORT_PAGE_SIZE,
} from '../utils/reportPeriod'

export function useMemberReport(view, filters = {}) {
  const { session } = useAuth()
  const userId = session.user.id
  const [currentFY, setCurrentFY] = useState(() =>
    currentFinancialYear(todayIso()),
  )
  const [selection, setSelection] = useState(() => readPeriod(userId))
  const [month, setMonth] = useState('')
  const [page, setPage] = useState(1)
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [loading, setLoading] = useState(true)
  const period = selection ?? `FY${currentFY}`
  const { from, until } = periodBounds(period)
  const {
    search = '',
    status = 'ALL',
    category = 'ALL',
    quick = 'ALL',
  } = filters

  useEffect(() => {
    const checkDate = () => {
      const year = currentFinancialYear(todayIso())
      if (year === currentFY) return
      setCurrentFY(year)
      if (!selection) {
        setPage(1)
        setMonth('')
        setReport(null)
      }
    }
    const timer = setInterval(checkDate, 60000)
    document.addEventListener('visibilitychange', checkDate)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', checkDate)
    }
  }, [currentFY, selection])

  const params = useMemo(
    () => ({
      p_view: view,
      p_from: from,
      p_until: until,
      p_month: Number(month) || null,
      p_page: page,
      p_search: search,
      p_status: status,
      p_category: category,
      p_quick: quick,
    }),
    [view, from, until, month, page, search, status, category, quick],
  )

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    getMemberIpoReport(params)
      .then((data) => {
        if (!active) return
        const total =
          view === 'profit' ? data.profit.count : data.summary.totalApplications
        if (page > 1 && total <= (page - 1) * REPORT_PAGE_SIZE) {
          setPage(1)
          return
        }
        setReport(data)
        setLoading(false)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load this report.')
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [userId, params, page, view, retry])

  const selectMonth = (value) => {
    if (value !== month) setReport(null)
    setMonth(value)
    setPage(1)
  }

  const selectPeriod = (value) => {
    if (value !== period) setReport(null)
    const next = value === `FY${currentFY}` ? null : value
    savePeriod(userId, next)
    setSelection(next)
    selectMonth('')
  }

  return {
    period,
    currentFY,
    selectPeriod,
    month,
    selectMonth,
    page,
    setPage,
    view,
    report,
    error,
    loading,
    retry: () => setRetry((n) => n + 1),
    exportHistory: () =>
      getMemberIpoReport({ ...params, p_page: 1, p_export: true }),
  }
}
