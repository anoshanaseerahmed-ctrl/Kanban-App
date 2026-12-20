import { useState, type DragEvent } from 'react'
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Copy,
  EllipsisVertical,
  GripVertical,
  Pencil,
  Trash2,
} from 'lucide-react'
import type { BoardColumn, KanbanTask } from '../../lib/kanbanDb'
import {
  PRIORITY_BADGE,
  formatDueDate,
  getInitials,
  isTaskDueToday,
  isTaskOverdue,
} from './kanbanUtils'

type TaskCardProps = {
  task: KanbanTask
  columns: BoardColumn[]
  completedColumnIds: Set<string>
  isDragging: boolean
  onDragStart: (event: DragEvent<HTMLElement>, task: KanbanTask) => void
  onDragEnd: () => void
  onOpenDetail: (task: KanbanTask) => void
  onDuplicate: (task: KanbanTask) => void
  onDelete: (task: KanbanTask) => void
  onMoveToColumn: (task: KanbanTask, targetColumnId: string) => void
}

export function TaskCard({
  task,
  columns,
  completedColumnIds,
  isDragging,
  onDragStart,
  onDragEnd,
  onOpenDetail,
  onDuplicate,
  onDelete,
  onMoveToColumn,
}: TaskCardProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const overdue = isTaskOverdue(task, completedColumnIds)
  const dueToday = isTaskDueToday(task)
  const isCompleted = completedColumnIds.has(task.column_id)

  const currentColIdx = columns.findIndex((c) => c.id === task.column_id)
  const nextColumn =
    currentColIdx >= 0 && columns.length > 1
      ? columns[(currentColIdx + 1) % columns.length]
      : null

  return (
    <article
      draggable
      onDragStart={(e) => {
        setMenuOpen(false)
        onDragStart(e, task)
      }}
      onDragEnd={onDragEnd}
      onClick={() => onOpenDetail(task)}
      className={`group relative cursor-pointer rounded-[14px] border bg-white p-4 transition-all duration-150 ${
        isDragging
          ? 'scale-[0.98] border-[#10B981] opacity-50 shadow-lg ring-2 ring-[#10B981]/30'
          : 'border-emerald-500/15 shadow-[0_3px_14px_rgba(6,78,59,0.04)] hover:-translate-y-0.5 hover:border-emerald-400/50 hover:shadow-[0_12px_28px_-10px_rgba(6,78,59,0.14)]'
      }`}
    >
      {/* Top row: Priority + Quick Menu */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span
            className="mt-0.5 hidden cursor-grab text-slate-300 transition group-hover:text-emerald-500 sm:inline-flex"
            title="Drag card"
          >
            <GripVertical size={14} />
          </span>
          <span
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold tracking-wide ${PRIORITY_BADGE[task.priority]}`}
          >
            {task.priority}
          </span>
          {overdue && (
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600">
              <AlertCircle size={10} /> Overdue
            </span>
          )}
        </div>

        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            aria-label={`Actions for ${task.title}`}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 transition hover:bg-emerald-50 hover:text-[#064E3B]"
          >
            <EllipsisVertical size={15} />
          </button>

          {menuOpen && (
            <div
              className="absolute right-0 top-8 z-30 w-44 rounded-xl border border-emerald-100 bg-white p-1.5 shadow-[0_16px_40px_-10px_rgba(6,78,59,0.2)]"
              onMouseLeave={() => setMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  onOpenDetail(task)
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-[#064E3B]"
              >
                <Pencil size={13} /> Edit details
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  onDuplicate(task)
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-[#064E3B]"
              >
                <Copy size={13} /> Duplicate task
              </button>
              {nextColumn && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onMoveToColumn(task, nextColumn.id)
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-[#0EA5E9] hover:bg-sky-50"
                >
                  <ArrowRight size={13} /> Move to {nextColumn.title}
                </button>
              )}
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  onDelete(task)
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
              >
                <Trash2 size={13} /> Delete task
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Title & Description */}
      <h3
        className={`mt-2.5 text-[14px] font-semibold leading-snug ${
          isCompleted ? 'text-slate-500 line-through decoration-emerald-400/70' : 'text-[#0F172A]'
        }`}
      >
        {task.title}
      </h3>
      {task.description && (
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
          {task.description}
        </p>
      )}

      {/* Labels */}
      {task.labels.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {task.labels.slice(0, 3).map((label) => (
            <span
              key={label}
              className="rounded-md bg-gradient-to-r from-emerald-50 to-sky-50 px-2 py-0.5 text-[10px] font-semibold text-[#064E3B] ring-1 ring-emerald-500/15"
            >
              {label}
            </span>
          ))}
          {task.labels.length > 3 && (
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
              +{task.labels.length - 3}
            </span>
          )}
        </div>
      )}

      {/* Footer: Due date & Assignee */}
      <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3">
        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
            overdue
              ? 'text-rose-600'
              : dueToday && !isCompleted
                ? 'text-[#0EA5E9]'
                : 'text-slate-500'
          }`}
        >
          <CalendarDays size={13} />
          {formatDueDate(task.due_date)}
        </span>

        <div className="flex items-center gap-2">
          {task.assignee && (
            <span
              title={`Assignee: ${task.assignee}`}
              className="grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-[#064E3B] to-[#0EA5E9] text-[10px] font-bold text-white shadow-sm"
            >
              {getInitials(task.assignee)}
            </span>
          )}
          {nextColumn && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onMoveToColumn(task, nextColumn.id)
              }}
              title={`Move to ${nextColumn.title}`}
              className="grid h-6 w-6 place-items-center rounded-lg text-slate-400 transition hover:bg-emerald-50 hover:text-[#10B981]"
            >
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
