import { useEffect, useRef, useState } from 'react'

/**
 * Search dropdown for choosing one user (used by the admin's Edit application popup).
 * Type a name, @username or PAN; use the arrow keys + Enter or click to choose.
 * `value` is the chosen user object (or null); `users` is the full list to search.
 */
const MAX_RESULTS = 50

const initials = (name) =>
  String(name || '?')
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

const matches = (user, q) =>
  !q ||
  [user.full_name, user.username, user.pan_number].some(
    (v) => v && String(v).toLowerCase().includes(q),
  )

export default function UserPicker({
  id,
  label,
  hint = '',
  value,
  onChange,
  users,
  loading = false,
  disabled = false,
  required = false,
  shortcut = null, // { label, onClick }: a one-click helper such as "Same as investor"
  unavailable = null, // Set of user ids that cannot be chosen (shown greyed out)
  unavailableLabel = '', // why, e.g. "already applied"
  error = '',
}) {
  const [searching, setSearching] = useState(false) // true while changing an already chosen user
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState(0)
  const rootRef = useRef(null)

  // Click outside: close the list and go back to the chosen user
  useEffect(() => {
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false)
        setSearching(false)
        setQuery('')
      }
    }

    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  const q = query.trim().toLowerCase()
  const filtered = users.filter((u) => matches(u, q))
  const shown = filtered.slice(0, MAX_RESULTS)

  const pick = (user) => {
    onChange(user)
    setSearching(false)
    setQuery('')
    setOpen(false)
    setHighlight(0)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setHighlight((h) => Math.min(h + 1, Math.max(shown.length - 1, 0)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlight((h) => Math.max(h - 1, 0))
    } else if (e.key === 'Enter') {
      if (open && shown[highlight]) {
        e.preventDefault()
        if (!unavailable?.has(shown[highlight].id)) pick(shown[highlight])
      }
    } else if (e.key === 'Escape') {
      // Escape closes the list (and leaves the search), it must not also close the whole popup
      if (open || value) {
        e.stopPropagation()
        setOpen(false)
        if (value) {
          setSearching(false)
          setQuery('')
        }
      }
    }
  }

  const showChip = !!value && !searching

  return (
    <div ref={rootRef} className="relative" data-testid={`${id}-picker`}>
      <div className="flex items-center justify-between gap-2 mb-1">
        <label
          id={`${id}-label`}
          htmlFor={`${id}-input`}
          className="text-sm font-medium text-gray-700"
        >
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>

        {shortcut && (
          <button
            type="button"
            onClick={shortcut.onClick}
            disabled={disabled}
            className="text-xs font-medium text-indigo-600 hover:text-indigo-800 hover:underline disabled:opacity-50"
          >
            {shortcut.label}
          </button>
        )}
      </div>

      {showChip ? (
        <div
          className={`flex items-center gap-2.5 p-2.5 rounded-lg bg-indigo-50 border ${
            error ? 'border-red-300' : 'border-indigo-200'
          }`}
          data-testid={`${id}-selected`}
        >
          <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
            {initials(value.full_name || value.username)}
          </div>

          <div className="min-w-0 flex-1">
            <p className="font-semibold text-sm text-indigo-900 truncate">
              {value.full_name || value.username}
            </p>
            <p className="text-xs text-indigo-600 truncate">
              @{value.username}
              {value.pan_number ? ` · PAN ${value.pan_number}` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setSearching(true)
              setOpen(true)
              setHighlight(0)
            }}
            disabled={disabled}
            aria-label={`Change ${label}`}
            className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 disabled:opacity-50"
          >
            Change
          </button>
        </div>
      ) : (
        <div className="relative">
          <input
            id={`${id}-input`}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={`${id}-list`}
            aria-autocomplete="list"
            autoComplete="off"
            autoFocus={searching}
            value={query}
            disabled={disabled}
            placeholder={
              loading ? 'Loading users…' : 'Search by name, @username or PAN…'
            }
            onChange={(e) => {
              setQuery(e.target.value)
              setOpen(true)
              setHighlight(0)
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            className={`input input-sm w-full ${error ? 'input-error' : ''}`}
          />

          {value && (
            <button
              type="button"
              onClick={() => {
                setSearching(false)
                setQuery('')
                setOpen(false)
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-gray-800"
            >
              Cancel
            </button>
          )}

          {open && (
            <ul
              id={`${id}-list`}
              role="listbox"
              aria-labelledby={`${id}-label`}
              className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto"
            >
              {loading ? (
                <li className="py-3 px-4 text-sm text-gray-500">
                  Loading users…
                </li>
              ) : shown.length === 0 ? (
                <li className="py-3 px-4 text-sm text-gray-500">
                  {q ? (
                    <>No user matches “{query.trim()}”.</>
                  ) : (
                    'No users available.'
                  )}
                </li>
              ) : (
                shown.map((u, i) => {
                  const blocked = !!unavailable?.has(u.id)

                  return (
                    <li
                      key={u.id}
                      role="option"
                      aria-selected={value?.id === u.id}
                      aria-disabled={blocked || undefined}
                      title={blocked ? unavailableLabel : undefined}
                      onMouseDown={(e) => {
                        e.preventDefault()
                        if (!blocked) pick(u)
                      }}
                      onMouseEnter={() => setHighlight(i)}
                      className={`flex items-center gap-3 px-4 py-2 ${
                        blocked
                          ? 'opacity-50 cursor-not-allowed'
                          : 'cursor-pointer'
                      } ${i === highlight && !blocked ? 'bg-indigo-50' : ''}`}
                    >
                      <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs font-bold shrink-0">
                        {initials(u.full_name || u.username)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {u.full_name || u.username}
                          {u.role === 'admin' && (
                            <span className="ml-1.5 badge badge-purple !text-[10px] !px-1.5 !py-0">
                              admin
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          @{u.username}
                          {u.pan_number ? ` · PAN ${u.pan_number}` : ''}
                        </p>
                      </div>

                      {blocked && unavailableLabel && (
                        <span className="shrink-0 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
                          {unavailableLabel}
                        </span>
                      )}
                    </li>
                  )
                })
              )}

              {!loading && filtered.length > shown.length && (
                <li className="py-2 px-4 text-xs text-gray-400 border-t border-gray-100">
                  Showing the first {MAX_RESULTS} of {filtered.length}. Type
                  more to narrow the list.
                </li>
              )}
            </ul>
          )}
        </div>
      )}

      {error ? (
        <p className="error-msg">{error}</p>
      ) : hint ? (
        <p className="text-xs text-gray-500 mt-1">{hint}</p>
      ) : null}
    </div>
  )
}
