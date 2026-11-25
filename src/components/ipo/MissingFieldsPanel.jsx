import { useState } from 'react'
import { FIELD_BY_ID } from '../../utils/ipoSchema'
import {
  isFieldMissing,
  parseFieldInput,
  inputTextFor,
  readCanonicalValue,
} from '../../utils/ipoMissingFields'

/**
 * Shown above the import preview: every field the IPO page shows that was NOT found in the pasted JSON.
 * For each one the admin can type a value, ignore it, or go back and paste a new JSON.
 * Required fields (IPO name, price, dates) cannot be ignored. Creating the IPO stays disabled until every
 * missing field is filled in or ignored.
 */
const TEXTAREA_TYPES = new Set(['longtext', 'list'])

function FieldInput({ field, text, onChange, error, disabled }) {
  const common = {
    id: `missing-${field.id}`,
    'aria-label': field.label,
    disabled,
    className: `input input-sm w-full ${error ? 'input-error' : ''}`,
  }

  if (!field.fillable) {
    return (
      <p className="text-xs text-gray-500 italic">
        This is a table, so it cannot be typed in here. Paste the JSON again
        with it, or ignore it.
      </p>
    )
  }

  if (field.type === 'bool') {
    return (
      <select
        {...common}
        value={text}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">— not set —</option>
        <option value="true">Yes</option>
        <option value="false">No</option>
      </select>
    )
  }

  if (field.type === 'date') {
    return (
      <input
        {...common}
        type="date"
        value={text}
        onChange={(e) => onChange(e.target.value)}
      />
    )
  }

  if (TEXTAREA_TYPES.has(field.type)) {
    return (
      <textarea
        {...common}
        rows={field.type === 'list' ? 3 : 2}
        value={text}
        placeholder={field.type === 'list' ? 'One item per line' : ''}
        onChange={(e) => onChange(e.target.value)}
      />
    )
  }

  const numeric = ['number', 'int', 'croreText', 'metric'].includes(field.type)

  return (
    <input
      {...common}
      type="text"
      inputMode={numeric ? 'decimal' : 'text'}
      value={text}
      placeholder={
        numeric ? `Number${field.unit ? ` (${field.unit})` : ''}` : ''
      }
      onChange={(e) => onChange(e.target.value)}
    />
  )
}

function StatusChip({ status }) {
  if (status === 'filled')
    return <span className="badge badge-green">✓ Filled</span>
  if (status === 'ignored')
    return <span className="badge badge-gray">Ignored</span>
  return <span className="badge badge-yellow">Missing</span>
}

export default function MissingFieldsPanel({
  items,
  canonical,
  ignored,
  blockingIssues = [],
  disabled = false,
  onFill,
  onToggleIgnore,
  onIgnoreAllOptional,
  onBack,
}) {
  const [drafts, setDrafts] = useState({}) // what is typed in each input, as text
  const [errors, setErrors] = useState({})

  const rows = items.map((item) => {
    const field = { ...FIELD_BY_ID[item.id], fillable: item.fillable }
    const missing = isFieldMissing(canonical, item.id)
    const isIgnored = !item.required && ignored.has(item.id)
    const status = !missing ? 'filled' : isIgnored ? 'ignored' : 'missing'

    return { item, field, status }
  })

  const open = rows.filter((r) => r.status === 'missing')
  const openOptional = open.filter((r) => !r.item.required)

  const handleChange = (row, text) => {
    const { item, field } = row
    setDrafts((d) => ({ ...d, [item.id]: text }))

    const res = parseFieldInput(field, text)

    if (res.ok) {
      setErrors((e) => ({ ...e, [item.id]: '' }))
      onFill(item.id, res.value)
    } else {
      setErrors((e) => ({ ...e, [item.id]: res.error }))
    }
  }

  const groups = []

  for (const row of rows) {
    let g = groups.find((x) => x.id === row.item.group)

    if (!g) {
      g = { id: row.item.group, label: row.item.groupLabel, rows: [] }
      groups.push(g)
    }

    g.rows.push(row)
  }

  const allClear = items.length === 0
  const tone =
    open.length > 0
      ? 'border-amber-300 bg-amber-50'
      : 'border-emerald-200 bg-emerald-50'

  return (
    <div
      className={`rounded-xl border p-4 sm:p-5 space-y-4 ${tone}`}
      data-testid="missing-fields-panel"
    >
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
        <div>
          <h3
            className={`text-base font-bold ${
              open.length > 0 ? 'text-amber-900' : 'text-emerald-900'
            }`}
          >
            {allClear
              ? '✓ Every field of the IPO page was found in your JSON'
              : open.length > 0
                ? ` ${open.length} of ${items.length} missing field${items.length === 1 ? '' : 's'} still need${open.length === 1 ? 's' : ''} your decision`
                : `✓ All ${items.length} missing field${items.length === 1 ? ' is' : 's are'} filled in or ignored`}
          </h3>

          {!allClear && (
            <p className="text-xs text-gray-700 mt-1 max-w-3xl">
              These fields were not in the JSON, so the IPO page would show “—”
              for them. Type a value, tick <strong>Ignore</strong> to leave one
              empty, or go back and paste a better JSON. The IPO name, price per
              lot and dates are required. The <strong>Create IPO</strong> button
              works when nothing is left open.
            </p>
          )}
        </div>

        {!allClear && (
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={onBack}
              disabled={disabled}
              className="btn btn-secondary btn-sm"
            >
              ← Paste JSON again
            </button>

            <button
              type="button"
              onClick={onIgnoreAllOptional}
              disabled={disabled || openOptional.length === 0}
              className="btn btn-secondary btn-sm"
            >
              Ignore all optional ({openOptional.length})
            </button>
          </div>
        )}
      </div>

      {blockingIssues.length > 0 && (
        <div className="alert-error text-xs">
          <span> </span>
          <ul className="space-y-0.5">
            {blockingIssues.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        </div>
      )}

      {!allClear && (
        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
          {groups.map((group) => (
            <div key={group.id}>
              <div className="px-4 py-2 bg-gray-50 text-xs font-semibold text-gray-600 uppercase tracking-wide rounded-t-xl">
                {group.label} ({group.rows.length})
              </div>

              {group.rows.map((row) => {
                const { item, field, status } = row
                const text =
                  drafts[item.id] ??
                  inputTextFor(field, readCanonicalValue(canonical, field))

                return (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 md:grid-cols-12 gap-3 px-4 py-3 items-start"
                    data-field={item.id}
                  >
                    <div className="md:col-span-4">
                      <label
                        htmlFor={`missing-${item.id}`}
                        className="text-sm font-medium text-gray-900"
                      >
                        {item.label}
                        {item.required && (
                          <span className="badge badge-red ml-2">Required</span>
                        )}
                      </label>

                      <p className="text-xs text-gray-500 mt-0.5">
                        {item.hint}
                        {item.unit ? ` · unit: ${item.unit}` : ''}
                      </p>

                      {item.invalidValue && (
                        <p className="text-xs text-red-600 mt-0.5">
                          The JSON had “{item.invalidValue}”, which is not a
                          real date.
                        </p>
                      )}
                    </div>

                    <div className="md:col-span-5">
                      <FieldInput
                        field={field}
                        text={text}
                        onChange={(t) => handleChange(row, t)}
                        error={errors[item.id]}
                        disabled={disabled}
                      />

                      {errors[item.id] && (
                        <p className="error-msg">{errors[item.id]}</p>
                      )}
                    </div>

                    <div className="md:col-span-3 flex items-center md:justify-end gap-3 pt-1">
                      <StatusChip status={status} />

                      {!item.required && status !== 'filled' && (
                        <label className="flex items-center gap-1.5 text-xs text-gray-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={status === 'ignored'}
                            disabled={disabled}
                            onChange={(e) =>
                              onToggleIgnore(item.id, e.target.checked)
                            }
                            className="rounded text-indigo-600"
                          />
                          Ignore
                        </label>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
