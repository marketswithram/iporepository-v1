import { useState } from 'react'
import { completeIpoWithoutApplications } from '../../services/ipoService'

export default function NoOneAppliedButton({
  ipo,
  participantCount,
  disabled,
  onError,
  refresh,
}) {
  const [saving, setSaving] = useState(false)
  if (
    participantCount !== 0 ||
    !['OPEN', 'CLOSED', 'PROCESSING'].includes(ipo.status)
  ) {
    return null
  }

  const complete = async () => {
    if (
      !window.confirm(
        `Mark ${ipo.ipo_name} (${ipo.ipo_code}) as Completed with zero applications and ₹0 profit?`,
      )
    )
      return
    setSaving(true)
    onError('')
    try {
      await completeIpoWithoutApplications(ipo.id)
    } catch (err) {
      onError(err?.message || 'Could not complete the IPO.')
    } finally {
      await refresh()
      setSaving(false)
    }
  }

  return (
    <button
      type="button"
      className="btn btn-secondary btn-sm"
      disabled={disabled || saving}
      onClick={complete}
    >
      {saving ? 'Completing…' : 'No one applied'}
    </button>
  )
}
