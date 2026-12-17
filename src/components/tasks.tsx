import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useData } from '../lib/data'
import { fmt, fmtLong, today } from '../lib/dates'
import type { Comment, Status, Task } from '../lib/types'
import { AreaChip, Avatar, Field, Modal, PersonName, STATUS_LABEL, StatusPill, clean, fail } from './ui'

const NEXT: Record<Status, Status> = { todo: 'doing', doing: 'done', blocked: 'doing', done: 'todo' }

export function TaskRow({ task, onOpen, showArea = true }: { task: Task; onOpen: (t: Task) => void; showArea?: boolean }) {
  const { reload, me, canEditArea } = useData()
  const overdue = task.due_date && task.status !== 'done' && task.due_date < today()
  const canEdit = me && (canEditArea(task.area_id) || task.owner_id === me.id || task.created_by === me.id)
  const toggle = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!canEdit) return
    const next = task.status === 'done' ? 'todo' : 'done'
    if (!fail((await supabase.from('tasks').update({ status: next }).eq('id', task.id)).error)) reload()
  }
  return (
    <div className={`task-row ${task.status === 'done' ? 'done' : ''}`} onClick={() => onOpen(task)}>
      <button className={`check ${task.status === 'done' ? 'on' : ''}`} onClick={toggle} disabled={!canEdit}
        aria-label={task.status === 'done' ? 'Mark not done' : 'Mark done'}>{task.status === 'done' ? '✓' : ''}</button>
      <div className="task-main">
        <div className="task-title">{task.is_milestone && <span className="milestone" title="Milestone">◆</span>}{task.title}</div>
        <div className="task-meta">
          {task.due_date && <span className={overdue ? 'overdue' : ''}>{fmt(task.due_date)}</span>}
          {showArea && <AreaChip id={task.area_id} />}
          {task.status !== 'todo' && task.status !== 'done' && <StatusPill status={task.status} />}
        </div>
      </div>
      <Avatar id={task.owner_id} />
    </div>
  )
}

export function TaskList({ tasks, onOpen, empty = 'Nothing here yet.', showArea }: {
  tasks: Task[]; onOpen: (t: Task) => void; empty?: string; showArea?: boolean
}) {
  if (!tasks.length) return <div className="empty">{empty}</div>
  return <div className="task-list">{tasks.map(t => <TaskRow key={t.id} task={t} onOpen={onOpen} showArea={showArea} />)}</div>
}

type Draft = Partial<Task> & { title: string }

export function TaskEditor({ task, defaults, onClose }: { task: Task | null; defaults?: Partial<Task>; onClose: () => void }) {
  const { areas, people, phases, me, reload, canEditArea } = useData()
  const isNew = !task
  const [d, setD] = useState<Draft>(task ?? { title: '', status: 'todo', is_milestone: false, ...defaults })
  const [saving, setSaving] = useState(false)
  const canEdit = isNew || !!me && (canEditArea(task!.area_id) || task!.owner_id === me.id || task!.created_by === me.id)
  const set = (k: keyof Task, v: unknown) => setD(x => ({ ...x, [k]: v }))

  const save = async () => {
    if (!d.title.trim()) return alert('Give the task a title')
    setSaving(true)
    const row = clean({
      title: d.title.trim(), details: d.details ?? null, area_id: d.area_id ?? null, phase_id: d.phase_id ?? null,
      owner_id: d.owner_id ?? null, start_date: d.start_date ?? null, due_date: d.due_date ?? null,
      status: d.status ?? 'todo', is_milestone: !!d.is_milestone,
    })
    const res = isNew
      ? await supabase.from('tasks').insert({ ...row, created_by: me?.id })
      : await supabase.from('tasks').update(row).eq('id', task!.id)
    setSaving(false)
    if (!fail(res.error)) { await reload(); onClose() }
  }
  const remove = async () => {
    if (!task || !confirm(`Delete "${task.title}"?`)) return
    if (!fail((await supabase.from('tasks').delete().eq('id', task.id)).error)) { await reload(); onClose() }
  }

  return (
    <Modal title={isNew ? 'New task' : canEdit ? 'Edit task' : 'Task'} onClose={onClose} footer={canEdit ? <>
      {!isNew && <button className="btn danger ghost" onClick={remove}>Delete</button>}
      <span style={{ flex: 1 }} />
      <button className="btn ghost" onClick={onClose}>Cancel</button>
      <button className="btn primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
    </> : undefined}>
      <fieldset disabled={!canEdit} className="form">
        <Field label="Title"><input autoFocus={isNew} value={d.title} onChange={e => set('title', e.target.value)} /></Field>
        <Field label="Details"><textarea rows={3} value={d.details ?? ''} onChange={e => set('details', e.target.value)} /></Field>
        <div className="grid2">
          <Field label="Area">
            <select value={d.area_id ?? ''} onChange={e => set('area_id', e.target.value)}>
              <option value="">None</option>
              {areas.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          <Field label="Owner">
            <select value={d.owner_id ?? ''} onChange={e => set('owner_id', e.target.value)}>
              <option value="">Unassigned</option>
              {people.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
            </select>
          </Field>
          <Field label="Start"><input type="date" value={d.start_date ?? ''} onChange={e => set('start_date', e.target.value)} /></Field>
          <Field label="Due"><input type="date" value={d.due_date ?? ''} onChange={e => set('due_date', e.target.value)} /></Field>
          <Field label="Status">
            <select value={d.status} onChange={e => set('status', e.target.value)}>
              {(Object.keys(STATUS_LABEL) as Status[]).map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </Field>
          <Field label="Phase">
            <select value={d.phase_id ?? ''} onChange={e => set('phase_id', e.target.value)}>
              <option value="">None</option>
              {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
        </div>
        <label className="checkbox"><input type="checkbox" checked={!!d.is_milestone} onChange={e => set('is_milestone', e.target.checked)} /> Key date (milestone)</label>
      </fieldset>
      {!canEdit && <p className="muted small">Only the owner, the area's team or an admin can change this task. You can still comment.</p>}
      {task && <Comments taskId={task.id} />}
    </Modal>
  )
}

function Comments({ taskId }: { taskId: string }) {
  const { me } = useData()
  const [rows, setRows] = useState<Comment[]>([])
  const [body, setBody] = useState('')
  const load = async () => {
    const { data } = await supabase.from('task_comments').select('*').eq('task_id', taskId).order('created_at')
    setRows((data ?? []) as Comment[])
  }
  useEffect(() => { load() }, [taskId]) // eslint-disable-line react-hooks/exhaustive-deps
  const add = async () => {
    if (!body.trim()) return
    if (!fail((await supabase.from('task_comments').insert({ task_id: taskId, author_id: me?.id, body: body.trim() })).error)) {
      setBody(''); load()
    }
  }
  return (
    <div className="comments">
      <h4>Comments</h4>
      {rows.map(c => (
        <div key={c.id} className="comment">
          <PersonName id={c.author_id} /><span className="muted small"> · {fmtLong(c.created_at.slice(0, 10))}</span>
          <p>{c.body}</p>
        </div>
      ))}
      <div className="comment-add">
        <input placeholder="Add a comment or update…" value={body} onChange={e => setBody(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') add() }} />
        <button className="btn" onClick={add}>Post</button>
      </div>
    </div>
  )
}

/** Shared state for opening the task editor from any page. */
export function useTaskEditor(defaults?: Partial<Task>) {
  const [open, setOpen] = useState<{ task: Task | null } | null>(null)
  const editor = open ? <TaskEditor task={open.task} defaults={defaults} onClose={() => setOpen(null)} /> : null
  return { editor, openTask: (t: Task) => setOpen({ task: t }), newTask: () => setOpen({ task: null }) }
}

export function cycleStatus(s: Status): Status { return NEXT[s] }
