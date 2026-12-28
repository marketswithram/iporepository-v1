import { normalizeNumber } from './ipoNormalizers.js'

const FIGURES = new Set(['total', 'retail', 'nii', 'qib', 'employees'])

function sameValue(key, left, right) {
  if (FIGURES.has(key)) return normalizeNumber(left) === normalizeNumber(right)
  return (left ?? '') === (right ?? '')
}

// Only submit fields the admin changed. A JSON import can omit categories
// already published by NSE; a manual edit can explicitly clear a category.
export function subscriptionChanges(
  previous = {},
  draft = {},
  imported = false,
) {
  const changes = {}
  const newSnapshot = imported && draft.as_of && draft.as_of !== previous.as_of
  for (const [key, value] of Object.entries(draft)) {
    if (key === 'as_of' || (imported && value == null)) continue
    if (newSnapshot || !sameValue(key, previous[key], value))
      changes[key] = value
  }
  if (imported && draft.as_of && (newSnapshot || Object.keys(changes).length)) {
    changes.as_of = draft.as_of
  }
  return changes
}

export function updatedSubscription(
  current = {},
  changes = {},
  now = new Date(),
) {
  const changedKeys = Object.keys(changes).filter(
    (key) => !sameValue(key, current[key], changes[key]),
  )
  if (!changedKeys.length) return undefined
  const next = { ...current, ...changes }
  if (
    !changes.as_of &&
    changedKeys.some(
      (key) =>
        FIGURES.has(key) || key === 'period_label' || key === 'tracker_status',
    )
  ) {
    next.as_of = now.toISOString()
  }
  return next
}
