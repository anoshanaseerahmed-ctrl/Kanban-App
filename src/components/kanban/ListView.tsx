import { AlertCircle, CalendarDays, Copy, ListTodo, Pencil, Plus, Trash2 } from 'lucide-react'
import type { BoardColumn, KanbanTask } from '../../lib/kanbanDb'
import {
  PRIORITY_BADGE,
  formatDueDate,
  getInitials,
  isTaskDueToday,
  isTaskOverdue,
} from './kanbanUtils'

type ListViewProps = {
  tasks: KanbanTask[]
  columns: BoardColumn[]
  completedColumnIds: Set<string>
  hasActiveFilters: boolean
  onOpenDetail: (task: KanbanTask) => void
  onMoveToColumn: (task: KanbanTask, targetColumnId: string) => void
  onDuplicate: (task: KanbanTask) => void
  onDelete: (task: KanbanTask) => void
  onCreateTask: () => void
  onClearFilters: () => void
}

export function ListView({
  tasks,
  columns,
  completedColumnIds,
  hasActiveFilters,
  onOpenDetail,
  onMoveToColumn,
  onDuplicate,
  onDelete,
  onCreateTask,
  onClearFilters,
}: ListViewProps) {
  return (
    <section className="overflow-hidden rounded-[16px] border border-emerald-500/15 bg-white shadow-[0_12px_36px_-14px_rgba(6,78,59,0.08)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-[#064E3B] to-[#0EA5E9] text-white shadow-sm">
            <ListTodo size={18} />
          </span>
          <div>
            <h2 className="text-lg font-bold text-[#0F172A]">List View</h2>
            <p className="text-xs text-slate-500">
              Review tasks in a structured table, switch statuses inline, or open details
            </p>
          </div>
        </div>
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#064E3B]">
          {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
        </span>
      </div>

      {tasks.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#F0FDF4] text-[#10B981] ring-1 ring-emerald-200">
            <ListTodo size={22} />
          </div>
          <p className="mt-3 text-sm font-semibold text-[#0F172A]">
            {hasActiveFilters ? 'No tasks match your current filters' : 'Your workspace has no tasks yet'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {hasActiveFilters
              ? 'Try clearing your search or priority filters to view all tasks.'
              : 'Create your first task to start organizing your workflow.'}
          </p>
          <div className="mt-4 flex justify-center">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={onClearFilters}
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-emerald-100"
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={onCreateTask}
                className="zen-button !w-auto px-4 py-2 text-xs"
              >
                <Plus size={14} /> New Task
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-emerald-100 bg-[#F0FDF4]/70 text-[11px] font-bold uppercase tracking-wider text-[#064E3B]">
                <th className="px-5 py-3">Task</th>
                <th className="px-4 py-3">Column / Status</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Labels</th>
                <th className="px-4 py-3">Assignee</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-50 text-sm">
              {tasks.map((task) => {
                const overdue = isTaskOverdue(task, completedColumnIds)
                const dueToday = isTaskDueToday(task)
                const isCompleted = completedColumnIds.has(task.column_id)

                return (
                  <tr
                    key={task.id}
                    onClick={() => onOpenDetail(task)}
                    className="cursor-pointer transition hover:bg-[#F0FDF4]/55"
                  >
                    <td className="max-w-xs px-5 py-3.5">
                      <p
                        className={`truncate font-semibold ${
                          isCompleted
                            ? 'text-slate-500 line-through decoration-emerald-400/70'
                            : 'text-[#0F172A]'
                        }`}
                      >
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="mt-0.5 truncate text-xs text-slate-500">{task.description}</p>
                      )}
                    </td>

                    <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <select
                        aria-label={`Change column for ${task.title}`}
                        value={task.column_id}
                        onChange={(e) => onMoveToColumn(task, e.target.value)}
                        className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#064E3B] outline-none focus:border-[#10B981]"
                      >
                        {columns.map((col) => (
                          <option key={col.id} value={col.id}>
                            {col.title}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${PRIORITY_BADGE[task.priority]}`}
                      >
                        {task.priority}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                          overdue
                            ? 'text-rose-600'
                            : dueToday && !isCompleted
                              ? 'text-[#0EA5E9]'
                              : 'text-slate-600'
                        }`}
                      >
                        {overdue ? <AlertCircle size={13} /> : <CalendarDays size={13} />}
                        {formatDueDate(task.due_date)}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {task.labels.length === 0 ? (
                          <span className="text-xs text-slate-300">—</span>
                        ) : (
                          task.labels.slice(0, 2).map((lbl) => (
                            <span
                              key={lbl}
                              className="rounded-md bg-gradient-to-r from-emerald-50 to-sky-50 px-2 py-0.5 text-[10px] font-semibold text-[#064E3B] ring-1 ring-emerald-500/15"
                            >
                              {lbl}
                            </span>
                          ))
                        )}
                        {task.labels.length > 2 && (
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                            +{task.labels.length - 2}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      {task.assignee ? (
                        <div className="flex items-center gap-2">
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#064E3B] to-[#0EA5E9] text-[10px] font-bold text-white">
                            {getInitials(task.assignee)}
                          </span>
                          <span className="max-w-[100px] truncate text-xs font-medium text-slate-600">
                            {task.assignee}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-300">Unassigned</span>
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          title="Edit task"
                          onClick={() => onOpenDetail(task)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-50 hover:text-[#064E3B]"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          title="Duplicate task"
                          onClick={() => onDuplicate(task)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-sky-50 hover:text-[#0EA5E9]"
                        >
                          <Copy size={14} />
                        </button>
                        <button
                          type="button"
                          title="Delete task"
                          onClick={() => onDelete(task)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
