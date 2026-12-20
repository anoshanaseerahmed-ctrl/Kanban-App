import { supabase } from './supabase'

export type Priority = 'Low' | 'Medium' | 'High' | 'Urgent'
export type ColumnColor = 'emerald' | 'ocean' | 'teal' | 'amber' | 'rose' | 'slate'

export type BoardColumn = {
  id: string
  user_id: string
  title: string
  color: ColumnColor
  position: number
  is_completed: boolean
  created_at: string
}

export type KanbanTask = {
  id: string
  column_id: string
  user_id: string
  title: string
  description: string
  priority: Priority
  due_date: string | null
  labels: string[]
  assignee: string
  position: number
  created_at: string
  updated_at: string
}

export type TaskActivity = {
  id: string
  user_id: string
  task_id: string | null
  action: string
  details: string
  created_at: string
}

export type WorkspaceLoadResult = {
  columns: BoardColumn[]
  tasks: KanbanTask[]
  activities: TaskActivity[]
  error: string | null
}

type RawRow = Record<string, unknown>

type SupabaseErr = {
  code?: string
  message?: string
  details?: string | null
} | null

const inFlightLoads = new Map<string, Promise<WorkspaceLoadResult>>()

// Remember schema variations discovered per table during runtime so subsequent calls succeed immediately
const tableShapeCache = {
  columnsTitleKey: 'title' as 'title' | 'name',
  columnsPosKey: 'position' as 'position' | 'sort_order' | 'order_index' | null,
  columnsHasColor: true,
  columnsHasIsCompleted: true,
  tasksPosKey: 'position' as 'position' | 'sort_order' | 'order_index' | null,
  tasksDueKey: 'due_date' as 'due_date' | 'deadline' | null,
  tasksLabelsMode: 'array' as 'array' | 'single_label' | 'none',
  tasksHasAssignee: true,
  tasksHasDescription: true,
  tasksHasUpdatedAt: true,
  tasksUsesStatusInsteadOfColumnId: false,
  activityDetailsKey: 'details' as 'details' | 'description' | 'message',
  activityHasTaskId: true,
}

function extractMissingColumn(error: SupabaseErr): string | null {
  if (!error) return null
  const msg = `${error.message ?? ''} ${error.details ?? ''}`
  const pgrstMatch = msg.match(/Could not find the '([^']+)' column/i)
  if (pgrstMatch?.[1]) return pgrstMatch[1]
  const pgMatch = msg.match(/column\s+(?:[a-z0-9_]+\.)?"?([a-z0-9_]+)"?\s+does not exist/i)
  if (pgMatch?.[1]) return pgMatch[1]
  return null
}

function normalizeColor(value: unknown): ColumnColor {
  if (
    value === 'emerald' ||
    value === 'ocean' ||
    value === 'teal' ||
    value === 'amber' ||
    value === 'rose' ||
    value === 'slate'
  ) {
    return value
  }
  return 'emerald'
}

function defaultColorForTitle(title: string): ColumnColor {
  const lower = title.trim().toLowerCase()
  if (lower === 'completed' || lower === 'done') return 'emerald'
  if (lower === 'in progress' || lower === 'doing') return 'ocean'
  if (lower === 'to do' || lower === 'todo' || lower === 'backlog') return 'slate'
  return 'teal'
}

function normalizePriority(value: unknown): Priority {
  if (value === 'Low' || value === 'Medium' || value === 'High' || value === 'Urgent') {
    return value
  }
  return 'Medium'
}

function normalizeLabels(row: RawRow): string[] {
  const raw = row.labels ?? row.label
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean)
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  }
  return []
}

function mapColumnRow(row: RawRow, fallbackUserId: string, index: number): BoardColumn {
  const title = String(row.title ?? row.name ?? 'Untitled')
  const posRaw = row.position ?? row.sort_order ?? row.order_index ?? index
  const position = typeof posRaw === 'number' ? posRaw : Number(posRaw) || index
  const isCompleted =
    typeof row.is_completed === 'boolean'
      ? row.is_completed
      : typeof row.is_done === 'boolean'
        ? row.is_done
        : /^(completed|done)$/i.test(title.trim())

  return {
    id: String(row.id),
    user_id: String(row.user_id ?? fallbackUserId),
    title,
    color: row.color ? normalizeColor(row.color) : defaultColorForTitle(title),
    position,
    is_completed: isCompleted,
    created_at: String(row.created_at ?? new Date().toISOString()),
  }
}

function mapTaskRow(row: RawRow, columns: BoardColumn[], fallbackUserId: string, index: number): KanbanTask {
  let columnId = row.column_id ? String(row.column_id) : ''
  if (!columnId && row.status) {
    const statusText = String(row.status).trim().toLowerCase()
    const match = columns.find((c) => c.title.trim().toLowerCase() === statusText)
    if (match) columnId = match.id
  }
  if (!columnId && columns[0]) {
    columnId = columns[0].id
  }

  const posRaw = row.position ?? row.sort_order ?? row.order_index ?? index
  const position = typeof posRaw === 'number' ? posRaw : Number(posRaw) || index
  const dueRaw = row.due_date ?? row.deadline ?? null
  const dueDate = dueRaw ? String(dueRaw).slice(0, 10) : null
  const now = new Date().toISOString()

  return {
    id: String(row.id),
    column_id: columnId,
    user_id: String(row.user_id ?? fallbackUserId),
    title: String(row.title ?? row.name ?? 'Untitled Task'),
    description: typeof row.description === 'string' ? row.description : '',
    priority: normalizePriority(row.priority),
    due_date: dueDate,
    labels: normalizeLabels(row),
    assignee: typeof row.assignee === 'string' ? row.assignee : '',
    position,
    created_at: String(row.created_at ?? now),
    updated_at: String(row.updated_at ?? row.created_at ?? now),
  }
}

function mapActivityRow(row: RawRow, fallbackUserId: string): TaskActivity {
  return {
    id: String(row.id),
    user_id: String(row.user_id ?? fallbackUserId),
    task_id: row.task_id ? String(row.task_id) : null,
    action: String(row.action ?? row.event_type ?? 'activity'),
    details: String(row.details ?? row.description ?? row.message ?? ''),
    created_at: String(row.created_at ?? new Date().toISOString()),
  }
}

function learnColumnShape(rows: RawRow[]) {
  if (rows.length === 0) return
  const sample = rows[0]
  if ('name' in sample && !('title' in sample)) tableShapeCache.columnsTitleKey = 'name'
  if ('position' in sample) tableShapeCache.columnsPosKey = 'position'
  else if ('sort_order' in sample) tableShapeCache.columnsPosKey = 'sort_order'
  else if ('order_index' in sample) tableShapeCache.columnsPosKey = 'order_index'
  if (!('color' in sample)) tableShapeCache.columnsHasColor = false
  if (!('is_completed' in sample)) tableShapeCache.columnsHasIsCompleted = false
}

function learnTaskShape(rows: RawRow[]) {
  if (rows.length === 0) return
  const sample = rows[0]
  if ('position' in sample) tableShapeCache.tasksPosKey = 'position'
  else if ('sort_order' in sample) tableShapeCache.tasksPosKey = 'sort_order'
  else if ('order_index' in sample) tableShapeCache.tasksPosKey = 'order_index'
  if ('deadline' in sample && !('due_date' in sample)) tableShapeCache.tasksDueKey = 'deadline'
  if ('label' in sample && !('labels' in sample)) tableShapeCache.tasksLabelsMode = 'single_label'
  if (!('assignee' in sample)) tableShapeCache.tasksHasAssignee = false
  if (!('description' in sample)) tableShapeCache.tasksHasDescription = false
  if (!('updated_at' in sample)) tableShapeCache.tasksHasUpdatedAt = false
  if (!('column_id' in sample) && 'status' in sample) tableShapeCache.tasksUsesStatusInsteadOfColumnId = true
}

function learnActivityShape(rows: RawRow[]) {
  if (rows.length === 0) return
  const sample = rows[0]
  if ('details' in sample) tableShapeCache.activityDetailsKey = 'details'
  else if ('description' in sample) tableShapeCache.activityDetailsKey = 'description'
  else if ('message' in sample) tableShapeCache.activityDetailsKey = 'message'
  if (!('task_id' in sample)) tableShapeCache.activityHasTaskId = false
}

function adaptColumnPayload(payload: RawRow, missingCol: string): boolean {
  if (missingCol === 'title' && 'title' in payload) {
    payload.name = payload.title
    delete payload.title
    tableShapeCache.columnsTitleKey = 'name'
    return true
  }
  if (missingCol === 'position' && 'position' in payload) {
    payload.sort_order = payload.position
    delete payload.position
    tableShapeCache.columnsPosKey = 'sort_order'
    return true
  }
  if (missingCol === 'sort_order' && 'sort_order' in payload) {
    payload.order_index = payload.sort_order
    delete payload.sort_order
    tableShapeCache.columnsPosKey = 'order_index'
    return true
  }
  if (missingCol === 'order_index' && 'order_index' in payload) {
    delete payload.order_index
    tableShapeCache.columnsPosKey = null
    return true
  }
  if (missingCol === 'color' && 'color' in payload) {
    delete payload.color
    tableShapeCache.columnsHasColor = false
    return true
  }
  if (missingCol === 'is_completed' && 'is_completed' in payload) {
    delete payload.is_completed
    tableShapeCache.columnsHasIsCompleted = false
    return true
  }
  if (missingCol in payload) {
    delete payload[missingCol]
    return true
  }
  return false
}

function adaptTaskPayload(payload: RawRow, missingCol: string, columnTitle?: string): boolean {
  if (missingCol === 'position' && 'position' in payload) {
    payload.sort_order = payload.position
    delete payload.position
    tableShapeCache.tasksPosKey = 'sort_order'
    return true
  }
  if (missingCol === 'sort_order' && 'sort_order' in payload) {
    payload.order_index = payload.sort_order
    delete payload.sort_order
    tableShapeCache.tasksPosKey = 'order_index'
    return true
  }
  if (missingCol === 'order_index' && 'order_index' in payload) {
    delete payload.order_index
    tableShapeCache.tasksPosKey = null
    return true
  }
  if (missingCol === 'due_date' && 'due_date' in payload) {
    payload.deadline = payload.due_date
    delete payload.due_date
    tableShapeCache.tasksDueKey = 'deadline'
    return true
  }
  if (missingCol === 'deadline' && 'deadline' in payload) {
    delete payload.deadline
    tableShapeCache.tasksDueKey = null
    return true
  }
  if (missingCol === 'labels' && 'labels' in payload) {
    const arr = Array.isArray(payload.labels) ? (payload.labels as string[]) : []
    payload.label = arr.join(', ')
    delete payload.labels
    tableShapeCache.tasksLabelsMode = 'single_label'
    return true
  }
  if (missingCol === 'label' && 'label' in payload) {
    delete payload.label
    tableShapeCache.tasksLabelsMode = 'none'
    return true
  }
  if (missingCol === 'assignee' && 'assignee' in payload) {
    delete payload.assignee
    tableShapeCache.tasksHasAssignee = false
    return true
  }
  if (missingCol === 'description' && 'description' in payload) {
    delete payload.description
    tableShapeCache.tasksHasDescription = false
    return true
  }
  if (missingCol === 'updated_at' && 'updated_at' in payload) {
    delete payload.updated_at
    tableShapeCache.tasksHasUpdatedAt = false
    return true
  }
  if (missingCol === 'column_id' && 'column_id' in payload && columnTitle) {
    payload.status = columnTitle
    delete payload.column_id
    tableShapeCache.tasksUsesStatusInsteadOfColumnId = true
    return true
  }
  if (missingCol in payload) {
    delete payload[missingCol]
    return true
  }
  return false
}

function adaptActivityPayload(payload: RawRow, missingCol: string): boolean {
  if (missingCol === 'details' && 'details' in payload) {
    payload.description = payload.details
    delete payload.details
    tableShapeCache.activityDetailsKey = 'description'
    return true
  }
  if (missingCol === 'description' && 'description' in payload) {
    payload.message = payload.description
    delete payload.description
    tableShapeCache.activityDetailsKey = 'message'
    return true
  }
  if (missingCol === 'task_id' && 'task_id' in payload) {
    delete payload.task_id
    tableShapeCache.activityHasTaskId = false
    return true
  }
  if (missingCol in payload) {
    delete payload[missingCol]
    return true
  }
  return false
}

function buildColumnWritePayload(params: {
  userId?: string
  title?: string
  color?: ColumnColor
  position?: number
  isCompleted?: boolean
}): RawRow {
  const payload: RawRow = {}
  if (params.userId !== undefined) payload.user_id = params.userId
  if (params.title !== undefined) payload[tableShapeCache.columnsTitleKey] = params.title
  if (params.color !== undefined && tableShapeCache.columnsHasColor) payload.color = params.color
  if (params.position !== undefined && tableShapeCache.columnsPosKey) {
    payload[tableShapeCache.columnsPosKey] = params.position
  }
  if (params.isCompleted !== undefined && tableShapeCache.columnsHasIsCompleted) {
    payload.is_completed = params.isCompleted
  }
  return payload
}

function buildTaskWritePayload(params: {
  userId?: string
  columnId?: string
  columnTitle?: string
  title?: string
  description?: string
  priority?: Priority
  dueDate?: string | null
  labels?: string[]
  assignee?: string
  position?: number
  updatedAt?: string
}): RawRow {
  const payload: RawRow = {}
  if (params.userId !== undefined) payload.user_id = params.userId
  if (params.columnId !== undefined) {
    if (tableShapeCache.tasksUsesStatusInsteadOfColumnId && params.columnTitle) {
      payload.status = params.columnTitle
    } else {
      payload.column_id = params.columnId
    }
  }
  if (params.title !== undefined) payload.title = params.title
  if (params.description !== undefined && tableShapeCache.tasksHasDescription) {
    payload.description = params.description
  }
  if (params.priority !== undefined) payload.priority = params.priority
  if (params.dueDate !== undefined && tableShapeCache.tasksDueKey) {
    payload[tableShapeCache.tasksDueKey] = params.dueDate || null
  }
  if (params.labels !== undefined) {
    if (tableShapeCache.tasksLabelsMode === 'array') payload.labels = params.labels
    else if (tableShapeCache.tasksLabelsMode === 'single_label') payload.label = params.labels.join(', ')
  }
  if (params.assignee !== undefined && tableShapeCache.tasksHasAssignee) {
    payload.assignee = params.assignee
  }
  if (params.position !== undefined && tableShapeCache.tasksPosKey) {
    payload[tableShapeCache.tasksPosKey] = params.position
  }
  if (params.updatedAt !== undefined && tableShapeCache.tasksHasUpdatedAt) {
    payload.updated_at = params.updatedAt
  }
  return payload
}

export async function loadOrInitBoardWorkspace(userId: string): Promise<WorkspaceLoadResult> {
  const existing = inFlightLoads.get(userId)
  if (existing) return existing

  const promise = (async (): Promise<WorkspaceLoadResult> => {
    const [columnsRes, tasksRes, activitiesRes] = await Promise.all([
      supabase.from('kanban_columns').select('*').eq('user_id', userId),
      supabase.from('kanban_tasks').select('*').eq('user_id', userId),
      supabase
        .from('kanban_activity')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100),
    ])

    if (columnsRes.error) {
      return {
        columns: [],
        tasks: [],
        activities: [],
        error: columnsRes.error.message,
      }
    }

    const rawColumns = (columnsRes.data ?? []) as RawRow[]
    learnColumnShape(rawColumns)

    let columns = rawColumns
      .map((row, idx) => mapColumnRow(row, userId, idx))
      .sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at))

    if (columns.length === 0) {
      const defaultSeeds = [
        { title: 'To Do', color: 'slate' as ColumnColor, position: 0, isCompleted: false },
        { title: 'In Progress', color: 'ocean' as ColumnColor, position: 1, isCompleted: false },
        { title: 'Completed', color: 'emerald' as ColumnColor, position: 2, isCompleted: true },
      ]

      const seeded: BoardColumn[] = []
      for (const seed of defaultSeeds) {
        const res = await dbCreateColumn({
          userId,
          title: seed.title,
          color: seed.color,
          position: seed.position,
          isCompleted: seed.isCompleted,
        })
        if (res.error) {
          return {
            columns: seeded,
            tasks: [],
            activities: [],
            error: res.error.message ?? 'Unable to initialize default columns.',
          }
        }
        if (res.data) seeded.push(res.data)
      }
      columns = seeded
    }

    if (tasksRes.error) {
      return {
        columns,
        tasks: [],
        activities: [],
        error: tasksRes.error.message,
      }
    }

    const rawTasks = (tasksRes.data ?? []) as RawRow[]
    learnTaskShape(rawTasks)
    const tasks = rawTasks
      .map((row, idx) => mapTaskRow(row, columns, userId, idx))
      .sort((a, b) => a.position - b.position || b.created_at.localeCompare(a.created_at))

    const rawActivities = (activitiesRes.data ?? []) as RawRow[]
    learnActivityShape(rawActivities)
    const activities = activitiesRes.error
      ? []
      : rawActivities
          .map((row) => mapActivityRow(row, userId))
          .sort((a, b) => b.created_at.localeCompare(a.created_at))

    return {
      columns,
      tasks,
      activities,
      error: null,
    }
  })()

  inFlightLoads.set(userId, promise)
  try {
    return await promise
  } finally {
    inFlightLoads.delete(userId)
  }
}

export async function dbCreateColumn(params: {
  userId: string
  title: string
  color: ColumnColor
  position: number
  isCompleted?: boolean
}): Promise<{ data: BoardColumn | null; error: SupabaseErr }> {
  const payload = buildColumnWritePayload({
    userId: params.userId,
    title: params.title,
    color: params.color,
    position: params.position,
    isCompleted: params.isCompleted ?? false,
  })

  for (let attempt = 0; attempt < 6; attempt++) {
    const { data, error } = await supabase
      .from('kanban_columns')
      .insert(payload)
      .select('*')
      .single()

    if (!error && data) {
      const row = data as RawRow
      learnColumnShape([row])
      return { data: mapColumnRow(row, params.userId, params.position), error: null }
    }

    const missing = extractMissingColumn(error)
    if (missing && adaptColumnPayload(payload, missing)) {
      continue
    }
    return { data: null, error }
  }

  return { data: null, error: { message: 'Unable to create column in kanban_columns.' } }
}

export async function dbRenameColumn(
  columnId: string,
  userId: string,
  title: string,
  color?: ColumnColor,
): Promise<{ data: BoardColumn | null; error: SupabaseErr }> {
  const isCompleted = /^(completed|done)$/i.test(title.trim()) ? true : undefined
  const payload = buildColumnWritePayload({ title, color, isCompleted })

  for (let attempt = 0; attempt < 6; attempt++) {
    const { data, error } = await supabase
      .from('kanban_columns')
      .update(payload)
      .eq('id', columnId)
      .eq('user_id', userId)
      .select('*')
      .single()

    if (!error && data) {
      const row = data as RawRow
      return { data: mapColumnRow(row, userId, 0), error: null }
    }

    const missing = extractMissingColumn(error)
    if (missing && adaptColumnPayload(payload, missing)) {
      continue
    }
    return { data: null, error }
  }

  return { data: null, error: { message: 'Unable to update column in kanban_columns.' } }
}

export async function dbDeleteColumn(columnId: string, userId: string, columnTitle?: string) {
  if (tableShapeCache.tasksUsesStatusInsteadOfColumnId && columnTitle) {
    await supabase.from('kanban_tasks').delete().eq('status', columnTitle).eq('user_id', userId)
  } else {
    await supabase.from('kanban_tasks').delete().eq('column_id', columnId).eq('user_id', userId)
  }
  return supabase.from('kanban_columns').delete().eq('id', columnId).eq('user_id', userId)
}

export async function dbCreateTask(
  params: {
    userId: string
    columnId: string
    columnTitle?: string
    title: string
    description: string
    priority: Priority
    dueDate: string | null
    labels: string[]
    assignee: string
    position: number
  },
  columns: BoardColumn[],
): Promise<{ data: KanbanTask | null; error: SupabaseErr }> {
  const payload = buildTaskWritePayload({
    userId: params.userId,
    columnId: params.columnId,
    columnTitle: params.columnTitle,
    title: params.title,
    description: params.description,
    priority: params.priority,
    dueDate: params.dueDate,
    labels: params.labels,
    assignee: params.assignee,
    position: params.position,
  })

  for (let attempt = 0; attempt < 8; attempt++) {
    const { data, error } = await supabase
      .from('kanban_tasks')
      .insert(payload)
      .select('*')
      .single()

    if (!error && data) {
      const row = data as RawRow
      learnTaskShape([row])
      return { data: mapTaskRow(row, columns, params.userId, params.position), error: null }
    }

    const missing = extractMissingColumn(error)
    if (missing && adaptTaskPayload(payload, missing, params.columnTitle)) {
      continue
    }
    return { data: null, error }
  }

  return { data: null, error: { message: 'Unable to create task in kanban_tasks.' } }
}

export async function dbUpdateTask(
  taskId: string,
  userId: string,
  updates: Partial<{
    column_id: string
    columnTitle: string
    title: string
    description: string
    priority: Priority
    due_date: string | null
    labels: string[]
    assignee: string
    position: number
  }>,
  columns: BoardColumn[],
): Promise<{ data: KanbanTask | null; error: SupabaseErr }> {
  const payload = buildTaskWritePayload({
    columnId: updates.column_id,
    columnTitle: updates.columnTitle,
    title: updates.title,
    description: updates.description,
    priority: updates.priority,
    dueDate: updates.due_date,
    labels: updates.labels,
    assignee: updates.assignee,
    position: updates.position,
    updatedAt: new Date().toISOString(),
  })

  for (let attempt = 0; attempt < 8; attempt++) {
    if (Object.keys(payload).length === 0) {
      return { data: null, error: { message: 'No matching columns to update on kanban_tasks.' } }
    }

    const { data, error } = await supabase
      .from('kanban_tasks')
      .update(payload)
      .eq('id', taskId)
      .eq('user_id', userId)
      .select('*')
      .single()

    if (!error && data) {
      const row = data as RawRow
      return { data: mapTaskRow(row, columns, userId, 0), error: null }
    }

    const missing = extractMissingColumn(error)
    if (missing && adaptTaskPayload(payload, missing, updates.columnTitle)) {
      continue
    }
    return { data: null, error }
  }

  return { data: null, error: { message: 'Unable to update task in kanban_tasks.' } }
}

export async function dbDeleteTask(taskId: string, userId: string) {
  return supabase.from('kanban_tasks').delete().eq('id', taskId).eq('user_id', userId)
}

export async function dbRecordActivity(params: {
  userId: string
  taskId?: string | null
  action: string
  details: string
}): Promise<{ data: TaskActivity | null; error: SupabaseErr }> {
  const payload: RawRow = {
    user_id: params.userId,
    action: params.action,
    [tableShapeCache.activityDetailsKey]: params.details,
  }
  if (tableShapeCache.activityHasTaskId && params.taskId) {
    payload.task_id = params.taskId
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await supabase
      .from('kanban_activity')
      .insert(payload)
      .select('*')
      .single()

    if (!error && data) {
      const row = data as RawRow
      learnActivityShape([row])
      return { data: mapActivityRow(row, params.userId), error: null }
    }

    const missing = extractMissingColumn(error)
    if (missing && adaptActivityPayload(payload, missing)) {
      continue
    }
    return { data: null, error }
  }

  return { data: null, error: { message: 'Unable to record activity in kanban_activity.' } }
}
