import { CheckCircle2 } from 'lucide-react'
import { useApp } from '../store/context'

/** The live region stays mounted so screen readers announce new messages reliably. */
export default function Toast() {
  const { toastMsg } = useApp()

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-[60] sm:right-6 sm:bottom-6"
    >
      {toastMsg && (
        <div className="pointer-events-auto flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg dark:border dark:border-line dark:bg-surface-2">
          <CheckCircle2 size={18} className="text-green-400" aria-hidden />
          {toastMsg}
        </div>
      )}
    </div>
  )
}
