import { useState } from 'react'
import { buildIpoJsonPrompt } from '../../utils/ipoJsonPrompt'

/**
 * "Step 1" box of the Import IPO JSON screen: gives the admin the fixed ChatGPT prompt, so that the JSON
 * ChatGPT returns uses exactly the field names the importer reads.
 */
export default function IpoPromptHelper() {
    const [open, setOpen] = useState(false)
    const [status, setStatus] = useState('') // '' | 'copied' | 'manual'
    const prompt = buildIpoJsonPrompt()

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(prompt)
            setStatus('copied')
            setTimeout(() => setStatus(''), 6000)
        } catch {
            // clipboard blocked by the browser: show the text so it can be selected and copied by hand
            setOpen(true)
            setStatus('manual')
        }
    }

    return (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 space-y-3" data-testid="prompt-helper">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div>
                    <h4 className="font-semibold text-indigo-900 text-sm">Step 1 — Get the JSON from ChatGPT</h4>
                    <ol className="list-decimal list-inside text-xs text-indigo-900/80 mt-1.5 space-y-0.5">
                        <li>Click <strong>Copy ChatGPT prompt</strong>.</li>
                        <li>Open ChatGPT (web search on) and paste it. Write the IPO name where the prompt asks for it.</li>
                        <li>Copy the JSON that ChatGPT answers with, and paste it in the box below (Step 2).</li>
                    </ol>
                </div>
                <div className="flex gap-2 shrink-0">
                    <button type="button" onClick={handleCopy} className="btn bg-indigo-600 text-white hover:bg-indigo-700 btn-sm">
                        📋 Copy ChatGPT prompt
                    </button>
                    <button type="button" onClick={() => setOpen(o => !o)} className="btn btn-secondary btn-sm">
                        {open ? 'Hide prompt' : 'View prompt'}
                    </button>
                </div>
            </div>

            {status === 'copied' && (
                <p className="text-xs text-green-700 font-medium">✓ Prompt copied. Now paste it in ChatGPT.</p>
            )}
            {status === 'manual' && (
                <p className="text-xs text-amber-700 font-medium">
                    Your browser blocked copying. Select all the text below (click inside it, then Ctrl+A) and copy it.
                </p>
            )}

            {open && (
                <textarea
                    readOnly
                    rows={14}
                    value={prompt}
                    onFocus={e => e.target.select()}
                    aria-label="ChatGPT prompt"
                    className="w-full font-mono text-[11px] p-3 bg-white text-gray-800 rounded-lg border border-indigo-200 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
            )}
        </div>
    )
}
