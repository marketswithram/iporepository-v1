import { useRef, useState } from 'react'
import { rotateRegistrationCode } from '../../services/registrationService'
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY } from '../../utils/adminUi'

export default function RegistrationCodeControl() {
  const dialog = useRef(null)
  const [code, setCode] = useState('')
  const [replacing, setReplacing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const showGeneration = !code || replacing

  async function copyCode(value) {
    try {
      await navigator.clipboard.writeText(value)
      setNotice('Code copied.')
    } catch {
      setNotice('Select the code and copy it manually, or try Copy code again.')
    }
  }

  async function generate() {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const nextCode = await rotateRegistrationCode()
      setCode(nextCode)
      setReplacing(false)
      await copyCode(nextCode)
    } catch (err) {
      setCode('')
      setError(
        err?.message ||
          'Could not retrieve a new registration code. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className={ADMIN_BTN_SECONDARY}
        onClick={() => dialog.current.showModal()}
      >
        Registration code
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="registration-code-heading"
        onCancel={(event) => {
          if (busy) event.preventDefault()
        }}
        onClose={() => {
          setReplacing(false)
          setError('')
          setNotice('')
        }}
        className="w-[92vw] max-w-md rounded-2xl p-6 text-slate-900 shadow-xl backdrop:bg-slate-900/50"
      >
        <h2 id="registration-code-heading" className="text-lg font-bold">
          Registration code
        </h2>
        {showGeneration ? (
          <>
            <p className="mt-2 text-sm text-slate-600">
              Generate an 8-digit code for public registration. Generating a new
              code immediately invalidates the previous one.
            </p>
            {error && (
              <p role="alert" className="mt-3 text-sm text-rose-700">
                {error}
              </p>
            )}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                className={ADMIN_BTN_SECONDARY}
                onClick={() =>
                  code ? setReplacing(false) : dialog.current.close()
                }
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={generate}
                className={ADMIN_BTN_PRIMARY}
              >
                {busy ? 'Generating…' : 'Generate & copy'}
              </button>
            </div>
          </>
        ) : (
          <>
            <label className="mt-4 block text-sm font-medium text-slate-700">
              Generated code
              <input
                readOnly
                value={`${code.slice(0, 4)} ${code.slice(4)}`}
                onFocus={(event) => event.currentTarget.select()}
                className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-center font-mono text-2xl font-semibold tracking-widest"
              />
            </label>
            <p className="mt-2 text-sm text-slate-600">
              Copy the code before leaving User Management.
            </p>
            <p role="status" className="mt-1 text-sm text-slate-700">
              {notice}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                className="mr-auto rounded text-sm font-medium text-slate-600 underline hover:text-slate-900"
                onClick={() => setReplacing(true)}
              >
                Replace code
              </button>
              <button
                type="button"
                className={ADMIN_BTN_SECONDARY}
                onClick={() => dialog.current.close()}
              >
                Close
              </button>
              <button
                type="button"
                disabled={busy}
                className={ADMIN_BTN_PRIMARY}
                onClick={() => copyCode(code)}
              >
                Copy code
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  )
}
