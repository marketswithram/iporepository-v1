import { useState } from 'react'
import { buildDisplayModel } from '../../utils/ipoDisplay'
import { applyFieldValue } from '../../utils/ipoMissingFields'
import { KeyMetricCards, IpoTabBar, IpoTabContent } from './IpoDetailSections'

export default function IpoPreview({
    canonicalData,
    onUpdateCanonical,
    onConfirmCreate,
    onBackToEditor,
    creating = false,
    apiError = '',
    createBlockedReason = '', // when set, the Create button is disabled and the reason is shown
}) {
    const [activeTab, setActiveTab] = useState('overview')
    const [isEditingKeyFields, setIsEditingKeyFields] = useState(false)
    const [showRawJson, setShowRawJson] = useState(false)

    if (!canonicalData) return null

    const d = canonicalData.details || {}
    const model = buildDisplayModel({
        ipo_price: canonicalData.ipo_price,
        start_date: canonicalData.start_date,
        end_date: canonicalData.end_date,
        details: canonicalData.details,
    })
    const createDisabled = creating || !!createBlockedReason

    // Inline edits of the key fields (name, price, dates) update every place the value is stored
    const handleFieldChange = (id, value) => {
        onUpdateCanonical(prev => applyFieldValue(prev, id, value))
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Top Banner / Actions Bar */}
            <div className="bg-white rounded-xl border border-indigo-100 shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="badge badge-purple">JSON Import Preview</span>
                        <span className="badge badge-gray">Not saved yet</span>
                        <span className="text-xs text-gray-400">Source: {d.source || 'IPO Gyani'}</span>
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 mt-1">{canonicalData.ipo_name || 'Untitled IPO'}</h2>
                    <p className="text-sm text-gray-500">
                        {canonicalData.company_name || '—'} · {d.ipo_type || 'IPO'} · {d.market_segment || (Array.isArray(d.exchanges) ? d.exchanges.join(', ') : '')}
                    </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    <button
                        type="button"
                        onClick={onBackToEditor}
                        disabled={creating}
                        className="btn btn-secondary btn-sm"
                    >
                        ← Paste JSON again
                    </button>
                    <button
                        type="button"
                        onClick={() => setIsEditingKeyFields(!isEditingKeyFields)}
                        disabled={creating}
                        className="btn btn-secondary btn-sm"
                    >
                        {isEditingKeyFields ? 'Done Editing' : '✏ Edit Key Fields'}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirmCreate}
                        disabled={createDisabled}
                        title={createBlockedReason || undefined}
                        className="btn bg-indigo-600 text-white hover:bg-indigo-700 btn-sm shadow"
                    >
                        {creating ? <><span className="spinner" />Creating IPO…</> : '✓ Create IPO'}
                    </button>
                </div>
            </div>

            {apiError && (
                <div className="alert-error">
                    <span>⚠</span>
                    <span>{apiError}</span>
                </div>
            )}

            {/* Inline Key Fields Editor Modal/Box */}
            {isEditingKeyFields && (
                <div className="bg-indigo-50/60 border border-indigo-200 rounded-xl p-4 sm:p-5 space-y-4">
                    <div className="flex justify-between items-center">
                        <h3 className="font-semibold text-indigo-900 text-sm">Quick Edit Key IPO Parameters</h3>
                        <span className="text-xs text-indigo-600">Changes apply immediately to this preview</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                            <label className="label text-xs">IPO Name</label>
                            <input
                                type="text"
                                className="input input-sm"
                                value={canonicalData.ipo_name ?? ''}
                                onChange={e => handleFieldChange('ipo_name', e.target.value.trim() === '' ? null : e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="label text-xs">IPO Price / Lot (₹)</label>
                            <input
                                type="number"
                                min="1"
                                step="0.01"
                                className="input input-sm"
                                value={canonicalData.ipo_price ?? ''}
                                onChange={e => handleFieldChange('ipo_price', e.target.value === '' ? null : Number(e.target.value))}
                            />
                        </div>
                        <div>
                            <label className="label text-xs">Opening Date</label>
                            <input
                                type="date"
                                className="input input-sm"
                                value={canonicalData.start_date || ''}
                                onChange={e => handleFieldChange('start_date', e.target.value || null)}
                            />
                        </div>
                        <div>
                            <label className="label text-xs">Closing Date</label>
                            <input
                                type="date"
                                className="input input-sm"
                                value={canonicalData.end_date || ''}
                                onChange={e => handleFieldChange('end_date', e.target.value || null)}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Same cards, tabs and sections as the public IPO page */}
            <KeyMetricCards model={model} />
            <IpoTabBar active={activeTab} onChange={setActiveTab} accent="indigo" />
            <IpoTabContent tab={activeTab} model={model} />

            {/* Raw JSON Debugging Drawer / Toggle */}
            <div className="card p-4">
                <button
                    type="button"
                    onClick={() => setShowRawJson(!showRawJson)}
                    className="text-xs font-semibold text-gray-500 hover:text-gray-800 flex items-center gap-1.5"
                >
                    <span>{showRawJson ? '▼ Hide' : '► Inspect'} Raw Imported JSON Payload</span>
                </button>
                {showRawJson && (
                    <pre className="mt-3 bg-gray-900 text-gray-100 p-4 rounded-xl text-xs overflow-x-auto max-h-96">
                        {JSON.stringify(d.raw_json || canonicalData, null, 2)}
                    </pre>
                )}
            </div>

            {/* Bottom Sticky Action Bar */}
            <div className="sticky bottom-4 z-20 bg-white/95 backdrop-blur border border-indigo-200 shadow-xl rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-xs">
                    {createBlockedReason ? (
                        <span className="text-amber-700 font-medium">⚠ {createBlockedReason}</span>
                    ) : (
                        <span className="text-gray-500">
                            Ready to save? The IPO will be created as <span className="font-bold text-green-700">OPEN</span>, so users can see it and apply straight away.
                        </span>
                    )}
                </div>
                <div className="flex gap-2 w-full sm:w-auto">
                    <button
                        type="button"
                        onClick={onBackToEditor}
                        disabled={creating}
                        className="btn btn-secondary flex-1 sm:flex-none"
                    >
                        ← Paste JSON again
                    </button>
                    <button
                        type="button"
                        onClick={onConfirmCreate}
                        disabled={createDisabled}
                        title={createBlockedReason || undefined}
                        className="btn bg-indigo-600 text-white hover:bg-indigo-700 flex-1 sm:flex-none"
                    >
                        {creating ? <><span className="spinner" />Creating IPO…</> : '✓ Create IPO'}
                    </button>
                </div>
            </div>
        </div>
    )
}


