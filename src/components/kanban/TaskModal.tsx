import { useEffect, useState, type FormEvent } from 'react'
import { CalendarDays, Copy, Plus, Tag, Trash2, UserRound, X } from 'lucide-react'
import type { BoardColumn, KanbanTask, Priority } from '../../lib/kanbanDb'
import { PRESET_LABELS, PRIORITIES, PRIORITY_BADGE, formatRelativeTime } from './kanbanUtils'

export type TaskFormValues = {
  title: string
  description: string
  column_id: string
  priority: Priority
  due_date: string | null
  labels: string[]
  assignee: string
}

type TaskModalProps = {
  open: boolean
  task: KanbanTask | null
  defaultColumnId: string
  defaultAssignee: string
  columns: BoardColumn[]
  busy: boolean
  onClose: () => void
  onSave: (values: TaskFormValues, existingTask: KanbanTask | null) => Promise<void>
  onDuplicate?: (task: KanbanTask) => Promise<void>
  onDelete?: (task: KanbanTask) => Promise<void>
}

export function TaskModal({
  open,
  task,
  defaultColumnId,
  defaultAssignee,
  columns,
  busy,
  onClose,
  onSave,
  onDuplicate,
  onDelete,
}: TaskModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [columnId, setColumnId] = useState(defaultColumnId)
  const [priority, setPriority] = useState<Priority>('Medium')
  const [dueDate, setDueDate] = useState('')
  const [labels, setLabels] = useState<string[]>([])
  const [labelInput, setLabelInput] = useState('')
  const [assignee, setAssignee] = useState(defaultAssignee)

  useEffect(() => {
    if (!open) return
    if (task) {
      setTitle(task.title)
      setDescription(task.description)
      setColumnId(task.column_id)
      setPriority(task.priority)
      setDueDate(task.due_date ?? '')
      setLabels(task.labels ?? [])
      setAssignee(task.assignee || defaultAssignee)
    } else {
      setTitle('')
      setDescription('')
      setColumnId(defaultColumnId || columns[0]?.id || '')
      setPriority('Medium')
      setDueDate('')
      setLabels([])
      setAssignee(defaultAssignee)
    }
    setLabelInput('')
  }, [open, task, defaultColumnId, defaultAssignee, columns])

  if (!open) return null

  function addLabel(raw: string) {
    const clean = raw.trim()
    if (!clean) return
    if (!labels.some((item) => item.toLowerCase() === clean.toLowerCase())) {
      setLabels((prev) => [...prev, clean])
    }
    setLabelInput('')
  }

  function removeLabel(target: string) {
    setLabels((prev) => prev.filter((item) => item !== target))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanTitle = title.trim()
    if (!cleanTitle) return
    await onSave(
      {
        title: cleanTitle,
        description: description.trim(),
        column_id: columnId || columns[0]?.id || '',
        priority,
        due_date: dueDate ? dueDate : null,
        labels,
        assignee: assignee.trim(),
      },
      task,
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[#064E3B]/25 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-[16px] border border-emerald-500/20 bg-white p-6 shadow-[0_24px_60px_-15px_rgba(6,78,59,0.28)]">
        <div className="flex items-start justify-between gap-4 border-b border-emerald-100 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#064E3B]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              {task ? 'Task Details' : 'New Task'}
            </span>
            <h2 className="mt-2 text-xl font-bold tracking-tight text-[#0F172A]">
              {task ? 'Edit Task & Workflow' : 'Create Kanban Task'}
            </h2>
            {task && (
              <p className="mt-0.5 text-xs text-slate-400">
                Created {formatRelativeTime(task.created_at)} · Updated {formatRelativeTime(task.updated_at)}
              </p>
            )}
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

        <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#0F172A]">Title</span>
            <input
              autoFocus
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Finalize onboarding checklist"
              className="zen-field"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#0F172A]">Description</span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add context, acceptance criteria, or links..."
              className="zen-field resize-y"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-[#0F172A]">Column</span>
              <select
                value={columnId}
                onChange={(e) => setColumnId(e.target.value)}
                className="zen-field"
              >
                {columns.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-[#0F172A]">Deadline</span>
              <span className="relative block">
                <CalendarDays
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-600/70"
                />
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="zen-field pl-10"
                />
              </span>
            </label>
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-semibold text-[#0F172A]">Priority</span>
            <div className="grid grid-cols-4 gap-2">
              {PRIORITIES.map((p) => {
                const active = priority === p
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      active
                        ? `${PRIORITY_BADGE[p]} ring-2 ring-[#10B981]/30`
                        : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-200'
                    }`}
                  >
                    {p}
                  </button>
                )
              })}
            </div>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#0F172A]">Assignee</span>
            <span className="relative block">
              <UserRound
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-600/70"
              />
              <input
                type="text"
                maxLength={60}
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                placeholder="Name or initials"
                className="zen-field pl-10"
              />
            </span>
          </label>

          <div>
            <span className="mb-1.5 block text-sm font-semibold text-[#0F172A]">Labels</span>
            <div className="flex gap-2">
              <span className="relative flex-1">
                <Tag
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-600/70"
                />
                <input
                  type="text"
                  value={labelInput}
                  onChange={(e) => setLabelInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addLabel(labelInput)
                    }
                  }}
                  placeholder="Type a label and press Enter..."
                  className="zen-field pl-10"
                />
              </span>
              <button
                type="button"
                onClick={() => addLabel(labelInput)}
                className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-semibold text-[#064E3B] transition hover:bg-emerald-100"
              >
                <Plus size={14} /> Add
              </button>
            </div>

            {labels.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {labels.map((label) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#064E3B]"
                  >
                    {label}
                    <button
                      type="button"
                      onClick={() => removeLabel(label)}
                      className="rounded-full p-0.5 text-emerald-700 hover:bg-emerald-200/70"
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="mt-2 flex flex-wrap gap-1.5">
              {PRESET_LABELS.filter((preset) => !labels.includes(preset)).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => addLabel(preset)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-500 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-[#064E3B]"
                >
                  + {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-emerald-100 pt-4">
            <div className="flex items-center gap-2">
              {task && onDuplicate && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onDuplicate(task)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 transition hover:bg-sky-100"
                >
                  <Copy size={14} /> Duplicate
                </button>
              )}
              {task && onDelete && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onDelete(task)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-100"
                >
                  <Trash2 size={14} /> Delete
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={onClose}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                Cancel
              </button>
              <button type="submit" disabled={busy} className="zen-button !w-auto px-5 py-2.5 text-sm">
                {busy ? 'Saving…' : task ? 'Save Changes' : 'Create Task →'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
