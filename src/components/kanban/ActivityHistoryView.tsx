import {
  ArrowRightLeft,
  CheckCircle2,
  Columns3,
  Copy,
  History,
  Pencil,
  PlusCircle,
  Trash2,
} from 'lucide-react'
import type { TaskActivity } from '../../lib/kanbanDb'
import { formatRelativeTime } from './kanbanUtils'

function actionMeta(action: string) {
  switch (action) {
    case 'task_completed':
      return {
        icon: <CheckCircle2 size={15} />,
        tone: 'bg-emerald-50 text-[#10B981] border-emerald-200',
        label: 'Completed',
      }
    case 'task_moved':
      return {
        icon: <ArrowRightLeft size={15} />,
        tone: 'bg-sky-50 text-[#0EA5E9] border-sky-200',
        label: 'Moved',
      }
    case 'task_duplicated':
      return {
        icon: <Copy size={15} />,
        tone: 'bg-teal-50 text-[#064E3B] border-teal-200',
        label: 'Duplicated',
      }
    case 'task_deleted':
    case 'column_deleted':
      return {
        icon: <Trash2 size={15} />,
        tone: 'bg-rose-50 text-rose-600 border-rose-200',
        label: 'Deleted',
      }
    case 'task_updated':
    case 'column_renamed':
      return {
        icon: <Pencil size={15} />,
        tone: 'bg-amber-50 text-amber-700 border-amber-200',
        label: 'Updated',
      }
    case 'column_created':
      return {
        icon: <Columns3 size={15} />,
        tone: 'bg-emerald-50 text-[#064E3B] border-emerald-200',
        label: 'Column',
      }
    default:
      return {
        icon: <PlusCircle size={15} />,
        tone: 'bg-emerald-50 text-[#10B981] border-emerald-200',
        label: 'Created',
      }
  }
}

export function ActivityHistoryView({ activities }: { activities: TaskActivity[] }) {
  return (
    <section className="rounded-[16px] border border-emerald-500/15 bg-white p-5 shadow-[0_12px_36px_-14px_rgba(6,78,59,0.08)] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 pb-4">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-[#064E3B] to-[#0EA5E9] text-white shadow-sm">
            <History size={18} />
          </span>
          <div>
            <h2 className="text-lg font-bold text-[#0F172A]">Activity History</h2>
            <p className="text-xs text-slate-500">
              Chronological audit trail of tasks, moves, completions, and column updates
            </p>
          </div>
        </div>
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#064E3B]">
          {activities.length} {activities.length === 1 ? 'event' : 'events'}
        </span>
      </div>

      {activities.length === 0 ? (
        <div className="py-14 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#F0FDF4] text-[#10B981] ring-1 ring-emerald-200">
            <History size={22} />
          </div>
          <p className="mt-3 text-sm font-semibold text-[#0F172A]">No activity recorded yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Create, move, edit, or complete a task to start building your board timeline.
          </p>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-emerald-50">
          {activities.map((item) => {
            const meta = actionMeta(item.action)
            return (
              <li
                key={item.id}
                className="flex items-start justify-between gap-4 py-3.5 transition hover:bg-[#F0FDF4]/60 sm:rounded-xl sm:px-3"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl border ${meta.tone}`}
                  >
                    {meta.icon}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                        {meta.label}
                      </span>
                      <p className="text-sm font-medium text-[#0F172A]">{item.details}</p>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {new Date(item.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-medium text-slate-400">
                  {formatRelativeTime(item.created_at)}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
