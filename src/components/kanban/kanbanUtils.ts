import type { BoardColumn, ColumnColor, KanbanTask, Priority } from '../../lib/kanbanDb'

export const PRIORITIES: Priority[] = ['Low', 'Medium', 'High', 'Urgent']

export const PRIORITY_WEIGHT: Record<Priority, number> = {
  Urgent: 4,
  High: 3,
  Medium: 2,
  Low: 1,
}

export const PRIORITY_BADGE: Record<Priority, string> = {
  Urgent: 'border-rose-200 bg-rose-50 text-rose-700',
  High: 'border-amber-200 bg-amber-50 text-amber-700',
  Medium: 'border-sky-200 bg-sky-50 text-sky-700',
  Low: 'border-emerald-200 bg-emerald-50 text-[#064E3B]',
}

export const COLUMN_COLOR_META: Record<
  ColumnColor,
  { label: string; dot: string; count: string; ring: string; surface: string }
> = {
  emerald: {
    label: 'Emerald',
    dot: 'bg-[#10B981]',
    count: 'bg-emerald-100 text-[#064E3B]',
    ring: 'ring-emerald-400/40 border-emerald-300',
    surface: 'bg-emerald-50/50',
  },
  ocean: {
    label: 'Ocean Blue',
    dot: 'bg-[#0EA5E9]',
    count: 'bg-sky-100 text-sky-800',
    ring: 'ring-sky-400/40 border-sky-300',
    surface: 'bg-sky-50/50',
  },
  teal: {
    label: 'Forest Teal',
    dot: 'bg-[#064E3B]',
    count: 'bg-teal-100 text-[#064E3B]',
    ring: 'ring-teal-500/35 border-teal-300',
    surface: 'bg-teal-50/45',
  },
  amber: {
    label: 'Amber',
    dot: 'bg-amber-500',
    count: 'bg-amber-100 text-amber-800',
    ring: 'ring-amber-400/40 border-amber-300',
    surface: 'bg-amber-50/40',
  },
  rose: {
    label: 'Rose',
    dot: 'bg-rose-500',
    count: 'bg-rose-100 text-rose-700',
    ring: 'ring-rose-400/40 border-rose-300',
    surface: 'bg-rose-50/40',
  },
  slate: {
    label: 'Slate',
    dot: 'bg-slate-400',
    count: 'bg-slate-100 text-slate-700',
    ring: 'ring-slate-400/40 border-slate-300',
    surface: 'bg-slate-100/60',
  },
}

export const PRESET_LABELS = ['Design', 'Frontend', 'Backend', 'Product', 'Bug', 'Research', 'Launch']

export function todayIsoDate(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function isColumnCompleted(column: BoardColumn | undefined): boolean {
  if (!column) return false
  return column.is_completed || /^(completed|done)$/i.test(column.title.trim())
}

export function isTaskOverdue(task: KanbanTask, completedColumnIds: Set<string>): boolean {
  if (!task.due_date || completedColumnIds.has(task.column_id)) return false
  return task.due_date < todayIsoDate()
}

export function isTaskDueToday(task: KanbanTask): boolean {
  if (!task.due_date) return false
  return task.due_date === todayIsoDate()
}

export function formatDueDate(dueDate: string | null): string {
  if (!dueDate) return 'No deadline'
  const today = todayIsoDate()
  if (dueDate === today) return 'Today'
  const parsed = new Date(`${dueDate}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return dueDate
  return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function getInitials(name: string | null | undefined, email?: string | undefined): string {
  const source = name?.trim() || email?.split('@')[0] || 'U'
  const parts = source.split(/[\s._-]+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function formatRelativeTime(isoString: string): string {
  const time = new Date(isoString).getTime()
  if (Number.isNaN(time)) return ''
  const diffSec = Math.max(0, Math.floor((Date.now() - time) / 1000))
  if (diffSec < 60) return 'Just now'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  return new Date(isoString).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
