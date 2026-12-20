import { useEffect, useState, type FormEvent } from 'react'
import { Check, Columns3, X } from 'lucide-react'
import type { BoardColumn, ColumnColor } from '../../lib/kanbanDb'
import { COLUMN_COLOR_META } from './kanbanUtils'

type ColumnModalProps = {
  open: boolean
  column: BoardColumn | null
  busy: boolean
  onClose: () => void
  onSave: (title: string, color: ColumnColor, existing: BoardColumn | null) => Promise<void>
}

const COLOR_OPTIONS: ColumnColor[] = ['emerald', 'ocean', 'teal', 'amber', 'rose', 'slate']

export function ColumnModal({ open, column, busy, onClose, onSave }: ColumnModalProps) {
  const [title, setTitle] = useState('')
  const [color, setColor] = useState<ColumnColor>('emerald')

  useEffect(() => {
    if (!open) return
    if (column) {
      setTitle(column.title)
      setColor(column.color)
    } else {
      setTitle('')
      setColor('emerald')
    }
  }, [open, column])

  if (!open) return null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const clean = title.trim()
    if (!clean) return
    await onSave(clean, color, column)
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[#064E3B]/25 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div className="w-full max-w-md rounded-[16px] border border-emerald-500/20 bg-white p-6 shadow-[0_24px_60px_-15px_rgba(6,78,59,0.28)]">
        <div className="flex items-start justify-between border-b border-emerald-100 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#064E3B]">
              <Columns3 size={12} className="text-[#10B981]" />
              {column ? 'Rename Column' : 'Custom Column'}
            </span>
            <h2 className="mt-2 text-xl font-bold tracking-tight text-[#0F172A]">
              {column ? 'Edit Column' : 'Add New Column'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-50 hover:text-[#064E3B]"
          >
            <X size={18} />
          </button>
        </div>

        <form className="mt-5 space-y-5" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#0F172A]">Column Name</span>
            <input
              autoFocus
              required
              maxLength={40}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., QA Review, Blocked, Ready to Ship"
              className="zen-field"
            />
          </label>

          <div>
            <span className="mb-2 block text-sm font-semibold text-[#0F172A]">Accent Color</span>
            <div className="grid grid-cols-3 gap-2">
              {COLOR_OPTIONS.map((key) => {
                const meta = COLUMN_COLOR_META[key]
                const active = color === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setColor(key)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-[#10B981] bg-emerald-50/70 text-[#064E3B] ring-2 ring-[#10B981]/25'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-200'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </span>
                    {active && <Check size={13} className="text-[#10B981]" />}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-emerald-100 pt-4">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className="zen-button !w-auto px-5 py-2.5 text-sm">
              {busy ? 'Saving…' : column ? 'Save Column' : 'Create Column →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
