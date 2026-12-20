import { useCallback, useEffect, useMemo, useState, type DragEvent } from 'react'
import {
  AlertTriangle,
  ArrowUpDown,
  Bell,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock3,
  Columns3,
  Ellipsis,
  Filter,
  Flag,
  History,
  LayoutGrid,
  ListTodo,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { Alert } from '../components/UI'
import { ZenBoardLogo } from '../components/ZenBoardLogo'
import { ActivityHistoryView } from '../components/kanban/ActivityHistoryView'
import { ColumnModal } from '../components/kanban/ColumnModal'
import { ListView } from '../components/kanban/ListView'
import { TaskCard } from '../components/kanban/TaskCard'
import { TaskModal, type TaskFormValues } from '../components/kanban/TaskModal'
import {
  COLUMN_COLOR_META,
  PRIORITIES,
  PRIORITY_BADGE,
  PRIORITY_WEIGHT,
  formatDueDate,
  getInitials,
  isColumnCompleted,
  isTaskDueToday,
  isTaskOverdue,
} from '../components/kanban/kanbanUtils'
import {
  dbCreateColumn,
  dbCreateTask,
  dbDeleteColumn,
  dbDeleteTask,
  dbRecordActivity,
  dbRenameColumn,
  dbUpdateTask,
  loadOrInitBoardWorkspace,
  type BoardColumn,
  type ColumnColor,
  type KanbanTask,
  type Priority,
  type TaskActivity,
} from '../lib/kanbanDb'

type ActiveView = 'board' | 'list' | 'activity'
type DeadlineFilter = 'All' | 'Overdue' | 'Due Today' | 'Upcoming'
type SortOption = 'position' | 'priority' | 'due_date' | 'newest' | 'title'

export function Dashboard() {
  const { user, profile, profileError, signOut } = useAuth()

  const [columns, setColumns] = useState<BoardColumn[]>([])
  const [tasks, setTasks] = useState<KanbanTask[]>([])
  const [activities, setActivities] = useState<TaskActivity[]>([])

  const [workspaceLoading, setWorkspaceLoading] = useState(true)
  const [workspaceError, setWorkspaceError] = useState('')

  const [activeView, setActiveView] = useState<ActiveView>('board')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [notificationsReadAt, setNotificationsReadAt] = useState<number>(0)
  const [signOutError, setSignOutError] = useState('')

  // Search, Filter, Sort
  const [query, setQuery] = useState('')
  const [priorityFilter, setPriorityFilter] = useState<'All' | Priority>('All')
  const [deadlineFilter, setDeadlineFilter] = useState<DeadlineFilter>('All')
  const [labelFilter, setLabelFilter] = useState<string>('All')
  const [sortBy, setSortBy] = useState<SortOption>('position')

  // Drag & Drop state
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null)
  const [dragOverColumnId, setDragOverColumnId] = useState<string | null>(null)

  // Modals & Menus
  const [taskModalOpen, setTaskModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<KanbanTask | null>(null)
  const [defaultModalColumnId, setDefaultModalColumnId] = useState('')
  const [taskBusy, setTaskBusy] = useState(false)

  const [columnModalOpen, setColumnModalOpen] = useState(false)
  const [editingColumn, setEditingColumn] = useState<BoardColumn | null>(null)
  const [columnBusy, setColumnBusy] = useState(false)
  const [openColumnMenuId, setOpenColumnMenuId] = useState<string | null>(null)

  const loadWorkspace = useCallback(async () => {
    if (!user) return
    setWorkspaceLoading(true)
    setWorkspaceError('')
    const result = await loadOrInitBoardWorkspace(user.id)
    setColumns(result.columns)
    setTasks(result.tasks)
    setActivities(result.activities)
    if (result.error) setWorkspaceError(result.error)
    setWorkspaceLoading(false)
  }, [user])

  useEffect(() => {
    void loadWorkspace()
  }, [loadWorkspace])

  const completedColumnIds = useMemo(() => {
    return new Set(columns.filter((col) => isColumnCompleted(col)).map((col) => col.id))
  }, [columns])

  const stats = useMemo(() => {
    const total = tasks.length
    const completed = tasks.filter((t) => completedColumnIds.has(t.column_id)).length
    const pending = total - completed
    const overdue = tasks.filter((t) => isTaskOverdue(t, completedColumnIds)).length
    const progressPct = total > 0 ? Math.round((completed / total) * 100) : 0
    return { total, completed, pending, overdue, progressPct }
  }, [tasks, completedColumnIds])

  const priorityCounts = useMemo(() => {
    const counts: Record<Priority, number> = { Low: 0, Medium: 0, High: 0, Urgent: 0 }
    tasks.forEach((task) => {
      counts[task.priority] = (counts[task.priority] ?? 0) + 1
    })
    return counts
  }, [tasks])

  const allLabels = useMemo(() => {
    const set = new Set<string>()
    tasks.forEach((task) => task.labels.forEach((label) => set.add(label)))
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [tasks])

  const filteredAndSortedTasks = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = tasks.filter((task) => {
      if (q) {
        const haystack = `${task.title} ${task.description} ${task.assignee} ${task.labels.join(' ')}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      if (priorityFilter !== 'All' && task.priority !== priorityFilter) {
        return false
      }
      if (labelFilter !== 'All' && !task.labels.includes(labelFilter)) {
        return false
      }
      if (deadlineFilter === 'Overdue' && !isTaskOverdue(task, completedColumnIds)) {
        return false
      }
      if (deadlineFilter === 'Due Today' && !isTaskDueToday(task)) {
        return false
      }
      if (
        deadlineFilter === 'Upcoming' &&
        (!task.due_date || isTaskOverdue(task, completedColumnIds) || completedColumnIds.has(task.column_id))
      ) {
        return false
      }
      return true
    })

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'priority':
          return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority] || a.position - b.position
        case 'due_date': {
          if (!a.due_date && !b.due_date) return a.position - b.position
          if (!a.due_date) return 1
          if (!b.due_date) return -1
          return a.due_date.localeCompare(b.due_date)
        }
        case 'newest':
          return b.created_at.localeCompare(a.created_at)
        case 'title':
          return a.title.localeCompare(b.title)
        default:
          return a.position - b.position
      }
    })
  }, [tasks, query, priorityFilter, labelFilter, deadlineFilter, sortBy, completedColumnIds])

  const notifications = useMemo(() => {
    const items: { id: string; title: string; subtitle: string; tone: 'rose' | 'sky' | 'emerald'; timestamp: number }[] = []
    tasks.forEach((task) => {
      if (isTaskOverdue(task, completedColumnIds)) {
        items.push({
          id: `overdue-${task.id}`,
          title: `Overdue: ${task.title}`,
          subtitle: `Deadline was ${formatDueDate(task.due_date)}`,
          tone: 'rose',
          timestamp: new Date(task.updated_at).getTime(),
        })
      } else if (isTaskDueToday(task) && !completedColumnIds.has(task.column_id)) {
        items.push({
          id: `today-${task.id}`,
          title: `Due today: ${task.title}`,
          subtitle: `${task.priority} priority`,
          tone: 'sky',
          timestamp: new Date(task.updated_at).getTime(),
        })
      }
    })
    activities.slice(0, 4).forEach((act) => {
      items.push({
        id: `act-${act.id}`,
        title: act.details,
        subtitle: new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        tone: 'emerald',
        timestamp: new Date(act.created_at).getTime(),
      })
    })
    return items.slice(0, 8)
  }, [tasks, activities, completedColumnIds])

  const unreadNotificationCount = useMemo(
    () => notifications.filter((item) => item.timestamp > notificationsReadAt).length,
    [notifications, notificationsReadAt],
  )

  const logActivity = useCallback(
    async (action: string, details: string, taskId?: string | null) => {
      if (!user) return
      const { data, error } = await dbRecordActivity({
        userId: user.id,
        taskId,
        action,
        details,
      })

      if (!error && data) {
        setActivities((prev) => [data, ...prev].slice(0, 100))
      }
    },
    [user],
  )

  function openNewTaskModal(columnId?: string) {
    setEditingTask(null)
    setDefaultModalColumnId(columnId || columns[0]?.id || '')
    setTaskModalOpen(true)
  }

  function openEditTaskModal(task: KanbanTask) {
    setEditingTask(task)
    setDefaultModalColumnId(task.column_id)
    setTaskModalOpen(true)
  }

  async function handleSaveTask(values: TaskFormValues, existing: KanbanTask | null) {
    if (!user) return
    setTaskBusy(true)
    setWorkspaceError('')

    const targetCol = columns.find((c) => c.id === values.column_id)

    if (!existing) {
      const colTasks = tasks.filter((t) => t.column_id === values.column_id)
      const nextPos = colTasks.length > 0 ? Math.max(...colTasks.map((t) => t.position)) + 1 : 0

      const { data, error } = await dbCreateTask(
        {
          userId: user.id,
          columnId: values.column_id,
          columnTitle: targetCol?.title,
          title: values.title,
          description: values.description,
          priority: values.priority,
          dueDate: values.due_date,
          labels: values.labels,
          assignee: values.assignee,
          position: nextPos,
        },
        columns,
      )

      if (error || !data) {
        setWorkspaceError(error?.message ?? 'Could not save task to Supabase.')
        setTaskBusy(false)
        return
      }

      setTasks((prev) => [data, ...prev])
      await logActivity('task_created', `Created "${data.title}" in ${targetCol?.title ?? 'Board'}`, data.id)
      setTaskBusy(false)
      setTaskModalOpen(false)
      return
    }

    const moved = existing.column_id !== values.column_id
    const { data, error } = await dbUpdateTask(
      existing.id,
      user.id,
      {
        ...values,
        columnTitle: targetCol?.title,
      },
      columns,
    )

    if (error || !data) {
      setWorkspaceError(error?.message ?? 'Could not update task in Supabase.')
      setTaskBusy(false)
      return
    }

    setTasks((prev) => prev.map((t) => (t.id === existing.id ? data : t)))
    if (moved) {
      const completed = isColumnCompleted(targetCol)
      await logActivity(
        completed ? 'task_completed' : 'task_moved',
        `Moved "${data.title}" to ${targetCol?.title ?? 'Column'}`,
        data.id,
      )
    } else {
      await logActivity('task_updated', `Updated details for "${data.title}"`, data.id)
    }
    setTaskBusy(false)
    setTaskModalOpen(false)
  }

  async function handleDuplicateTask(task: KanbanTask) {
    if (!user) return
    setTaskBusy(true)
    setWorkspaceError('')
    const copyTitle = `${task.title} (Copy)`
    const targetCol = columns.find((c) => c.id === task.column_id)
    const colTasks = tasks.filter((t) => t.column_id === task.column_id)
    const nextPos = colTasks.length > 0 ? Math.max(...colTasks.map((t) => t.position)) + 1 : 0

    const { data, error } = await dbCreateTask(
      {
        userId: user.id,
        columnId: task.column_id,
        columnTitle: targetCol?.title,
        title: copyTitle,
        description: task.description,
        priority: task.priority,
        dueDate: task.due_date,
        labels: task.labels,
        assignee: task.assignee,
        position: nextPos,
      },
      columns,
    )

    if (error || !data) {
      setWorkspaceError(error?.message ?? 'Could not duplicate task.')
      setTaskBusy(false)
      return
    }

    setTasks((prev) => [data, ...prev])
    await logActivity('task_duplicated', `Duplicated "${task.title}"`, data.id)
    setTaskBusy(false)
    setTaskModalOpen(false)
  }

  async function handleDeleteTask(task: KanbanTask) {
    if (!user) return
    setTaskBusy(true)
    setWorkspaceError('')
    const previousTasks = tasks
    setTasks((prev) => prev.filter((t) => t.id !== task.id))

    const { error } = await dbDeleteTask(task.id, user.id)
    if (error) {
      setTasks(previousTasks)
      setWorkspaceError(error.message)
      setTaskBusy(false)
      return
    }

    await logActivity('task_deleted', `Deleted "${task.title}"`, task.id)
    setTaskBusy(false)
    setTaskModalOpen(false)
  }

  async function handleMoveTaskToColumn(task: KanbanTask, targetColumnId: string) {
    if (!user || task.column_id === targetColumnId) return
    setWorkspaceError('')
    const targetCol = columns.find((c) => c.id === targetColumnId)
    const targetTasks = tasks.filter((t) => t.column_id === targetColumnId)
    const nextPos = targetTasks.length > 0 ? Math.max(...targetTasks.map((t) => t.position)) + 1 : 0
    const now = new Date().toISOString()
    const previousTasks = tasks

    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id ? { ...t, column_id: targetColumnId, position: nextPos, updated_at: now } : t,
      ),
    )

    const { data, error } = await dbUpdateTask(
      task.id,
      user.id,
      {
        column_id: targetColumnId,
        columnTitle: targetCol?.title,
        position: nextPos,
      },
      columns,
    )

    if (error) {
      setTasks(previousTasks)
      setWorkspaceError(error.message ?? 'Unable to move task.')
      return
    }

    if (data) {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? data : t)))
    }

    const completed = isColumnCompleted(targetCol)
    await logActivity(
      completed ? 'task_completed' : 'task_moved',
      `Moved "${task.title}" to ${targetCol?.title ?? 'Column'}`,
      task.id,
    )
  }

  function handleDragStart(event: DragEvent<HTMLElement>, task: KanbanTask) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', task.id)
    setDraggedTaskId(task.id)
  }

  function handleDragEnd() {
    setDraggedTaskId(null)
    setDragOverColumnId(null)
  }

  function handleColumnDragOver(event: DragEvent<HTMLElement>, columnId: string) {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    if (dragOverColumnId !== columnId) {
      setDragOverColumnId(columnId)
    }
  }

  async function handleColumnDrop(event: DragEvent<HTMLElement>, columnId: string) {
    event.preventDefault()
    const droppedId = draggedTaskId || event.dataTransfer.getData('text/plain')
    setDraggedTaskId(null)
    setDragOverColumnId(null)
    if (!droppedId) return
    const task = tasks.find((t) => t.id === droppedId)
    if (!task || task.column_id === columnId) return
    await handleMoveTaskToColumn(task, columnId)
  }

  async function handleSaveColumn(title: string, color: ColumnColor, existing: BoardColumn | null) {
    if (!user) return
    setColumnBusy(true)
    setWorkspaceError('')

    if (!existing) {
      const nextPos = columns.length > 0 ? Math.max(...columns.map((c) => c.position)) + 1 : 0
      const isCompleted = /^(completed|done)$/i.test(title.trim())

      const { data, error } = await dbCreateColumn({
        userId: user.id,
        title,
        color,
        position: nextPos,
        isCompleted,
      })

      if (error || !data) {
        setWorkspaceError(error?.message ?? 'Could not create column.')
        setColumnBusy(false)
        return
      }

      setColumns((prev) => [...prev, data])
      await logActivity('column_created', `Created column "${title}"`)
      setColumnBusy(false)
      setColumnModalOpen(false)
      return
    }

    const { data, error } = await dbRenameColumn(existing.id, user.id, title, color)
    if (error || !data) {
      setWorkspaceError(error?.message ?? 'Could not update column.')
      setColumnBusy(false)
      return
    }

    setColumns((prev) => prev.map((col) => (col.id === existing.id ? data : col)))
    await logActivity('column_renamed', `Updated column "${title}"`)
    setColumnBusy(false)
    setColumnModalOpen(false)
  }

  async function handleDeleteColumn(column: BoardColumn) {
    if (!user) return
    setOpenColumnMenuId(null)
    if (columns.length <= 1) {
      setWorkspaceError('Your board must keep at least one column.')
      return
    }
    const columnTaskCount = tasks.filter((t) => t.column_id === column.id).length
    if (
      columnTaskCount > 0 &&
      !window.confirm(`Delete "${column.title}" and its ${columnTaskCount} task(s)?`)
    ) {
      return
    }

    const previousColumns = columns
    const previousTasks = tasks
    setColumns((prev) => prev.filter((c) => c.id !== column.id))
    setTasks((prev) => prev.filter((t) => t.column_id !== column.id))

    const { error } = await dbDeleteColumn(column.id, user.id, column.title)
    if (error) {
      setColumns(previousColumns)
      setTasks(previousTasks)
      setWorkspaceError(error.message)
      return
    }

    await logActivity('column_deleted', `Deleted column "${column.title}"`)
  }

  async function handleSignOut() {
    setSignOutError('')
    try {
      await signOut()
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : 'Unable to sign out. Please try again.')
    }
  }

  function clearAllFilters() {
    setQuery('')
    setPriorityFilter('All')
    setDeadlineFilter('All')
    setLabelFilter('All')
    setSortBy('position')
  }

  const hasActiveFilters =
    query.trim() !== '' ||
    priorityFilter !== 'All' ||
    deadlineFilter !== 'All' ||
    labelFilter !== 'All' ||
    sortBy !== 'position'

  const userInitials = getInitials(profile?.full_name, user?.email)
  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Your account'

  return (
    <div className="min-h-screen bg-[#F0FDF4] text-[#0F172A]">
      <div className="flex min-h-screen">
        {/* Mobile Sidebar Backdrop */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-[#064E3B]/25 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Left Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-emerald-500/15 bg-white/95 px-4 py-5 backdrop-blur-xl transition-transform duration-200 lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between px-1">
            <ZenBoardLogo variant="light" />
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-emerald-50 hover:text-[#064E3B] lg:hidden"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false)
                openNewTaskModal()
              }}
              className="zen-button py-2.5 text-sm"
            >
              <Plus size={16} /> New Task
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="mt-6 flex-1 space-y-1 overflow-y-auto pr-0.5">
            <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Views
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveView('board')
                setSidebarOpen(false)
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                activeView === 'board'
                  ? 'bg-gradient-to-r from-emerald-50 to-sky-50 text-[#064E3B] ring-1 ring-emerald-500/20'
                  : 'text-slate-600 hover:bg-emerald-50/60 hover:text-[#064E3B]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <LayoutGrid size={17} className={activeView === 'board' ? 'text-[#10B981]' : ''} />
                Kanban Board
              </span>
              <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-[#064E3B] shadow-sm">
                {stats.total}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveView('list')
                setSidebarOpen(false)
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                activeView === 'list'
                  ? 'bg-gradient-to-r from-emerald-50 to-sky-50 text-[#064E3B] ring-1 ring-emerald-500/20'
                  : 'text-slate-600 hover:bg-emerald-50/60 hover:text-[#064E3B]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <ListTodo size={17} className={activeView === 'list' ? 'text-[#0EA5E9]' : ''} />
                List View
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                {filteredAndSortedTasks.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveView('activity')
                setSidebarOpen(false)
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                activeView === 'activity'
                  ? 'bg-gradient-to-r from-emerald-50 to-sky-50 text-[#064E3B] ring-1 ring-emerald-500/20'
                  : 'text-slate-600 hover:bg-emerald-50/60 hover:text-[#064E3B]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <History size={17} className={activeView === 'activity' ? 'text-[#10B981]' : ''} />
                Activity History
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                {activities.length}
              </span>
            </button>

            {/* Priority Filters */}
            <div className="pt-5">
              <div className="flex items-center justify-between px-3 pb-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Priority Filters
                </p>
                {priorityFilter !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setPriorityFilter('All')}
                    className="text-[11px] font-semibold text-[#0EA5E9] hover:text-[#064E3B]"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="space-y-1">
                {PRIORITIES.map((priority) => {
                  const active = priorityFilter === priority
                  return (
                    <button
                      key={priority}
                      type="button"
                      onClick={() => {
                        if (activeView === 'activity') setActiveView('board')
                        setPriorityFilter((prev) => (prev === priority ? 'All' : priority))
                        setSidebarOpen(false)
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                        active
                          ? 'bg-emerald-50 text-[#064E3B] ring-1 ring-emerald-300'
                          : 'text-slate-600 hover:bg-[#F0FDF4]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Flag size={13} className="text-[#10B981]" />
                        <span
                          className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${PRIORITY_BADGE[priority]}`}
                        >
                          {priority}
                        </span>
                      </span>
                      <span className="text-[11px] font-bold text-slate-500">
                        {priorityCounts[priority]}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Clean Completion Progress Bar */}
            <div className="pt-5">
              <div className="rounded-xl border border-emerald-500/15 bg-[#F0FDF4]/85 p-3.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#064E3B]">
                  <span>Workspace Progress</span>
                  <span className="text-[#0EA5E9]">{stats.progressPct}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-emerald-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#10B981] to-[#0EA5E9] transition-all duration-300"
                    style={{ width: `${stats.progressPct}%` }}
                  />
                </div>
                <p className="mt-2 text-[11px] font-medium text-slate-500">
                  {stats.completed} of {stats.total} {stats.total === 1 ? 'task' : 'tasks'} completed
                </p>
              </div>
            </div>
          </nav>

          {/* Sidebar Footer */}
          <div className="mt-4 border-t border-emerald-100 pt-3">
            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut size={15} /> Log out
            </button>
          </div>
        </aside>

        {/* Main Workspace Area */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Navigation Bar */}
          <header className="sticky top-0 z-30 border-b border-emerald-500/15 bg-white/90 backdrop-blur-md">
            <div className="mx-auto flex h-[68px] max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Open navigation menu"
                  onClick={() => setSidebarOpen(true)}
                  className="grid h-9 w-9 place-items-center rounded-xl border border-emerald-200 text-[#064E3B] hover:bg-emerald-50 lg:hidden"
                >
                  <Menu size={18} />
                </button>
                <div className="lg:hidden">
                  <ZenBoardLogo variant="light" compact />
                </div>
                <div className="hidden items-center gap-2 text-sm sm:flex">
                  <span className="font-semibold text-[#064E3B]">ZenBoard</span>
                  <span className="text-slate-300">/</span>
                  <span className="font-medium text-slate-500">ZenBoard Workspace</span>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                {/* Global Search Bar */}
                <label className="relative hidden md:block">
                  <Search
                    size={15}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-600/70"
                  />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search tasks, labels, assignees..."
                    className="zen-field w-56 py-2 pl-10 pr-8 text-xs lg:w-72"
                  />
                  {query && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => setQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X size={14} />
                    </button>
                  )}
                </label>

                <button
                  type="button"
                  onClick={() => openNewTaskModal()}
                  className="zen-button !w-auto hidden px-3.5 py-2 text-xs sm:inline-flex"
                >
                  <Plus size={15} /> New Task
                </button>

                {/* Notifications */}
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Notifications"
                    onClick={() => {
                      setNotificationsOpen((prev) => !prev)
                      setProfileMenuOpen(false)
                    }}
                    className="relative grid h-10 w-10 place-items-center rounded-xl border border-emerald-500/15 bg-white text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-[#064E3B]"
                  >
                    <Bell size={18} />
                    {unreadNotificationCount > 0 && (
                      <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#10B981] ring-2 ring-white" />
                    )}
                  </button>

                  {notificationsOpen && (
                    <div className="absolute right-0 top-12 z-40 w-80 rounded-2xl border border-emerald-100 bg-white p-3 shadow-[0_20px_50px_-12px_rgba(6,78,59,0.22)]">
                      <div className="flex items-center justify-between border-b border-emerald-100 pb-2.5">
                        <span className="text-xs font-bold text-[#0F172A]">
                          Notifications ({unreadNotificationCount})
                        </span>
                        <button
                          type="button"
                          onClick={() => setNotificationsReadAt(Date.now())}
                          className="text-[11px] font-semibold text-[#0EA5E9] hover:text-[#064E3B]"
                        >
                          Mark all read
                        </button>
                      </div>
                      <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="py-6 text-center text-xs text-slate-400">
                            You’re all caught up!
                          </p>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n.id}
                              className="flex items-start gap-2.5 rounded-xl p-2 transition hover:bg-[#F0FDF4]"
                            >
                              <span
                                className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                                  n.tone === 'rose'
                                    ? 'bg-rose-500'
                                    : n.tone === 'sky'
                                      ? 'bg-[#0EA5E9]'
                                      : 'bg-[#10B981]'
                                }`}
                              />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-[#0F172A]">
                                  {n.title}
                                </p>
                                <p className="text-[11px] text-slate-500">{n.subtitle}</p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* User Profile Initials + Logout */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen((prev) => !prev)
                      setNotificationsOpen(false)
                    }}
                    className="flex items-center gap-2.5 rounded-xl border border-emerald-500/15 bg-white p-1.5 pr-2.5 transition hover:border-emerald-300 hover:bg-emerald-50/50"
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-[#064E3B] via-[#10B981] to-[#0EA5E9] text-xs font-bold text-white shadow-sm">
                      {userInitials}
                    </span>
                    <span className="hidden text-left sm:block">
                      <span className="block max-w-[130px] truncate text-xs font-bold text-[#0F172A]">
                        {displayName}
                      </span>
                      <span className="block max-w-[130px] truncate text-[11px] text-slate-500">
                        {user?.email}
                      </span>
                    </span>
                    <ChevronDown size={14} className="hidden text-slate-400 sm:block" />
                  </button>

                  {profileMenuOpen && (
                    <div className="absolute right-0 top-12 z-40 w-60 rounded-2xl border border-emerald-100 bg-white p-2 shadow-[0_20px_50px_-12px_rgba(6,78,59,0.22)]">
                      <div className="flex items-center gap-2.5 border-b border-emerald-100 px-3 py-2.5">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#064E3B] to-[#0EA5E9] text-xs font-bold text-white">
                          {userInitials}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#0F172A]">{displayName}</p>
                          <p className="truncate text-xs text-slate-500">{user?.email}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false)
                          setActiveView('activity')
                        }}
                        className="mt-1.5 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-emerald-50 hover:text-[#064E3B]"
                      >
                        <History size={15} /> Activity History
                      </button>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <LogOut size={15} /> Log out
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="hidden items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-[#064E3B] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 xl:inline-flex"
                >
                  <LogOut size={14} /> Logout
                </button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 pb-12 pt-6 sm:px-6 lg:px-8">
            {/* Graceful Error Alerts (No temporary setup popups/modals) */}
            <div className="space-y-3">
              {profileError && <Alert>{profileError}</Alert>}
              {signOutError && <Alert>{signOutError}</Alert>}
              {workspaceError && <Alert>{workspaceError}</Alert>}
            </div>

            {/* Workspace Hero Header */}
            <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-semibold text-[#064E3B] shadow-sm">
                  <Sparkles size={13} className="text-[#10B981]" />
                  Workspace Overview
                </span>
                <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                  ZenBoard Workspace
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Drag cards across columns, customize workflows, and track real-time completion momentum.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingColumn(null)
                    setColumnModalOpen(true)
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#064E3B] shadow-sm transition hover:border-[#10B981] hover:bg-emerald-50"
                >
                  <Columns3 size={16} className="text-[#0EA5E9]" /> + Add Custom Column
                </button>
                <button
                  type="button"
                  onClick={() => openNewTaskModal()}
                  className="zen-button !w-auto px-5 py-2.5 text-sm sm:hidden"
                >
                  <Plus size={17} /> New Task
                </button>
              </div>
            </div>

            {/* 4 Live Summary Stat Cards */}
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              <StatCard
                icon={<ClipboardList size={18} />}
                label="Total Tasks"
                value={stats.total}
                accent="from-[#064E3B] to-[#10B981]"
                active={!hasActiveFilters}
                onClick={() => {
                  if (activeView === 'activity') setActiveView('board')
                  clearAllFilters()
                }}
              />
              <StatCard
                icon={<CheckCircle2 size={18} />}
                label="Completed"
                value={stats.completed}
                accent="from-[#10B981] to-[#34D399]"
                onClick={() => {
                  if (activeView === 'activity') setActiveView('board')
                }}
              />
              <StatCard
                icon={<Clock3 size={18} />}
                label="Pending"
                value={stats.pending}
                accent="from-[#0EA5E9] to-[#38BDF8]"
                onClick={() => {
                  if (activeView === 'activity') setActiveView('board')
                }}
              />
              <StatCard
                icon={<AlertTriangle size={18} />}
                label="Overdue"
                value={stats.overdue}
                accent={stats.overdue > 0 ? 'from-rose-500 to-amber-500' : 'from-slate-500 to-slate-400'}
                active={deadlineFilter === 'Overdue'}
                onClick={() => {
                  if (activeView === 'activity') setActiveView('board')
                  setDeadlineFilter((prev) => (prev === 'Overdue' ? 'All' : 'Overdue'))
                }}
              />
            </div>

            {/* View Switcher & Filter/Sort Controls */}
            <div className="mt-6 flex flex-col justify-between gap-3 rounded-[16px] border border-emerald-500/15 bg-white p-3.5 shadow-[0_8px_24px_-12px_rgba(6,78,59,0.08)] lg:flex-row lg:items-center">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveView('board')}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    activeView === 'board'
                      ? 'bg-[#064E3B] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-emerald-50 hover:text-[#064E3B]'
                  }`}
                >
                  <LayoutGrid size={14} /> Kanban Board
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('list')}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    activeView === 'list'
                      ? 'bg-[#064E3B] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-emerald-50 hover:text-[#064E3B]'
                  }`}
                >
                  <ListTodo size={14} /> List View
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('activity')}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    activeView === 'activity'
                      ? 'bg-[#064E3B] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-emerald-50 hover:text-[#064E3B]'
                  }`}
                >
                  <History size={14} /> Activity History
                </button>
              </div>

              {activeView !== 'activity' && (
                <div className="flex flex-wrap items-center gap-2">
                  <label className="relative w-full sm:w-auto md:hidden">
                    <Search
                      size={14}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-emerald-600/70"
                    />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search tasks..."
                      className="zen-field py-1.5 pl-9 text-xs"
                    />
                  </label>

                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-[#F0FDF4]/60 px-2.5 py-1.5 text-xs">
                    <Filter size={13} className="text-[#10B981]" />
                    <select
                      aria-label="Filter by priority"
                      value={priorityFilter}
                      onChange={(e) => setPriorityFilter(e.target.value as 'All' | Priority)}
                      className="bg-transparent font-semibold text-[#064E3B] outline-none"
                    >
                      <option value="All">All Priorities</option>
                      {PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-[#F0FDF4]/60 px-2.5 py-1.5 text-xs">
                    <Clock3 size={13} className="text-[#0EA5E9]" />
                    <select
                      aria-label="Filter by deadline"
                      value={deadlineFilter}
                      onChange={(e) => setDeadlineFilter(e.target.value as DeadlineFilter)}
                      className="bg-transparent font-semibold text-[#064E3B] outline-none"
                    >
                      <option value="All">All Deadlines</option>
                      <option value="Overdue">Overdue</option>
                      <option value="Due Today">Due Today</option>
                      <option value="Upcoming">Upcoming</option>
                    </select>
                  </div>

                  {allLabels.length > 0 && (
                    <select
                      aria-label="Filter by label"
                      value={labelFilter}
                      onChange={(e) => setLabelFilter(e.target.value)}
                      className="rounded-xl border border-emerald-200 bg-[#F0FDF4]/60 px-2.5 py-1.5 text-xs font-semibold text-[#064E3B] outline-none"
                    >
                      <option value="All">All Labels</option>
                      {allLabels.map((lbl) => (
                        <option key={lbl} value={lbl}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-[#F0FDF4]/60 px-2.5 py-1.5 text-xs">
                    <ArrowUpDown size={13} className="text-[#10B981]" />
                    <select
                      aria-label="Sort tasks"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="bg-transparent font-semibold text-[#064E3B] outline-none"
                    >
                      <option value="position">Manual Order</option>
                      <option value="priority">Priority (Highest)</option>
                      <option value="due_date">Deadline (Earliest)</option>
                      <option value="newest">Newest First</option>
                      <option value="title">Title (A–Z)</option>
                    </select>
                  </div>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="rounded-xl px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                    >
                      Reset
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Main View Content */}
            {workspaceLoading ? (
              <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-72 animate-pulse rounded-[16px] border border-emerald-100 bg-white/80 p-4"
                  >
                    <div className="h-5 w-32 rounded-lg bg-emerald-100/70" />
                    <div className="mt-4 h-24 rounded-xl bg-emerald-50" />
                    <div className="mt-3 h-24 rounded-xl bg-emerald-50/70" />
                  </div>
                ))}
              </div>
            ) : activeView === 'activity' ? (
              <div className="mt-6">
                <ActivityHistoryView activities={activities} />
              </div>
            ) : activeView === 'list' ? (
              <div className="mt-6">
                <ListView
                  tasks={filteredAndSortedTasks}
                  columns={columns}
                  completedColumnIds={completedColumnIds}
                  hasActiveFilters={hasActiveFilters}
                  onOpenDetail={openEditTaskModal}
                  onMoveToColumn={handleMoveTaskToColumn}
                  onDuplicate={handleDuplicateTask}
                  onDelete={handleDeleteTask}
                  onCreateTask={() => openNewTaskModal()}
                  onClearFilters={clearAllFilters}
                />
              </div>
            ) : (
              <div className="mt-6 flex items-start gap-5 overflow-x-auto pb-4">
                {columns.map((column) => {
                  const colTasks = filteredAndSortedTasks.filter((t) => t.column_id === column.id)
                  const colorMeta = COLUMN_COLOR_META[column.color] ?? COLUMN_COLOR_META.emerald
                  const isDropTarget = dragOverColumnId === column.id

                  return (
                    <section
                      key={column.id}
                      onDragOver={(e) => handleColumnDragOver(e, column.id)}
                      onDragLeave={() => {
                        if (dragOverColumnId === column.id) setDragOverColumnId(null)
                      }}
                      onDrop={(e) => handleColumnDrop(e, column.id)}
                      className={`flex w-[320px] shrink-0 flex-col rounded-[16px] border bg-white/85 p-3.5 shadow-[0_10px_30px_-14px_rgba(6,78,59,0.10)] backdrop-blur-sm transition-all sm:w-[340px] lg:min-w-[320px] lg:flex-1 ${
                        isDropTarget
                          ? `ring-2 ${colorMeta.ring} bg-white`
                          : 'border-emerald-500/15'
                      }`}
                    >
                      <div className="mb-3 flex items-center justify-between gap-2 px-1">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${colorMeta.dot}`} />
                          <h2 className="truncate text-sm font-bold text-[#0F172A]">
                            {column.title}
                          </h2>
                          <span
                            className={`grid h-5 min-w-[22px] place-items-center rounded-md px-1.5 text-[11px] font-bold ${colorMeta.count}`}
                          >
                            {colTasks.length}
                          </span>
                        </div>

                        <div className="relative flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Add task to ${column.title}`}
                            onClick={() => openNewTaskModal(column.id)}
                            className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 transition hover:bg-emerald-50 hover:text-[#10B981]"
                          >
                            <Plus size={16} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Column menu for ${column.title}`}
                            onClick={() =>
                              setOpenColumnMenuId((prev) => (prev === column.id ? null : column.id))
                            }
                            className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 transition hover:bg-emerald-50 hover:text-[#064E3B]"
                          >
                            <Ellipsis size={16} />
                          </button>

                          {openColumnMenuId === column.id && (
                            <div
                              className="absolute right-0 top-8 z-30 w-44 rounded-xl border border-emerald-100 bg-white p-1.5 shadow-[0_16px_40px_-10px_rgba(6,78,59,0.2)]"
                              onMouseLeave={() => setOpenColumnMenuId(null)}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenColumnMenuId(null)
                                  setEditingColumn(column)
                                  setColumnModalOpen(true)
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-[#064E3B]"
                              >
                                <Pencil size={13} /> Rename / Color
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenColumnMenuId(null)
                                  openNewTaskModal(column.id)
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-[#064E3B]"
                              >
                                <Plus size={13} /> Add task here
                              </button>
                              <div className="my-1 border-t border-slate-100" />
                              <button
                                type="button"
                                onClick={() => handleDeleteColumn(column)}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 size={13} /> Delete column
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div
                        className={`flex min-h-[160px] flex-1 flex-col gap-3 rounded-xl p-2 transition-colors ${
                          isDropTarget ? 'bg-emerald-50/90' : colorMeta.surface
                        }`}
                      >
                        {colTasks.map((task) => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            columns={columns}
                            completedColumnIds={completedColumnIds}
                            isDragging={draggedTaskId === task.id}
                            onDragStart={handleDragStart}
                            onDragEnd={handleDragEnd}
                            onOpenDetail={openEditTaskModal}
                            onDuplicate={handleDuplicateTask}
                            onDelete={handleDeleteTask}
                            onMoveToColumn={handleMoveTaskToColumn}
                          />
                        ))}

                        {colTasks.length === 0 && (
                          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-emerald-200/90 bg-white/60 px-4 py-10 text-center">
                            <p className="text-xs font-semibold text-slate-500">
                              {hasActiveFilters
                                ? 'No matching tasks in this column'
                                : `No tasks in ${column.title} yet`}
                            </p>
                            {!hasActiveFilters ? (
                              <button
                                type="button"
                                onClick={() => openNewTaskModal(column.id)}
                                className="mt-2 inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#064E3B] transition hover:bg-emerald-100"
                              >
                                <Plus size={13} /> Add task
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={clearAllFilters}
                                className="mt-2 text-xs font-semibold text-[#0EA5E9] hover:underline"
                              >
                                Clear filters
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => openNewTaskModal(column.id)}
                        className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-slate-500 transition hover:bg-emerald-50 hover:text-[#064E3B]"
                      >
                        <Plus size={14} /> Add task
                      </button>
                    </section>
                  )
                })}

                <button
                  type="button"
                  onClick={() => {
                    setEditingColumn(null)
                    setColumnModalOpen(true)
                  }}
                  className="flex h-36 w-64 shrink-0 flex-col items-center justify-center gap-2 rounded-[16px] border-2 border-dashed border-emerald-300/70 bg-white/50 p-4 text-sm font-semibold text-[#064E3B] transition hover:border-[#10B981] hover:bg-white"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-[#10B981]">
                    <Plus size={18} />
                  </span>
                  Add Custom Column
                </button>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Create / Edit Task Detail Modal */}
      <TaskModal
        open={taskModalOpen}
        task={editingTask}
        defaultColumnId={defaultModalColumnId}
        defaultAssignee={displayName}
        columns={columns}
        busy={taskBusy}
        onClose={() => {
          if (!taskBusy) setTaskModalOpen(false)
        }}
        onSave={handleSaveTask}
        onDuplicate={handleDuplicateTask}
        onDelete={handleDeleteTask}
      />

      {/* Create / Rename Column Modal */}
      <ColumnModal
        open={columnModalOpen}
        column={editingColumn}
        busy={columnBusy}
        onClose={() => {
          if (!columnBusy) setColumnModalOpen(false)
        }}
        onSave={handleSaveColumn}
      />
    </div>
  )
}

function StatCard({
  icon,
  label,
  value,
  accent,
  active = false,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  value: number
  accent: string
  active?: boolean
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-3.5 rounded-[16px] border bg-white p-4 text-left transition hover:-translate-y-0.5 ${
        active
          ? 'border-[#10B981] shadow-[0_12px_28px_-10px_rgba(16,185,129,0.28)] ring-2 ring-[#10B981]/20'
          : 'border-emerald-500/15 shadow-[0_6px_20px_-10px_rgba(6,78,59,0.08)] hover:border-emerald-300'
      }`}
    >
      <span
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-sm`}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-0.5 text-2xl font-bold leading-none text-[#0F172A]">{value}</p>
      </div>
    </button>
  )
}
