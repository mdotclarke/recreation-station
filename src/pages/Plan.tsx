import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useData } from '../lib/data'
import { fmt, iso, parse, today } from '../lib/dates'
import type { Phase, Task } from '../lib/types'
import { MonthCalendar } from '../components/Calendar'
import { TaskEditor, TaskList } from '../components/tasks'
import { Field, Modal, clean, fail } from '../components/ui'

export default function Plan() {
  const { tasks, phases, areas, people, me } = useData()
  const [params, setParams] = useSearchParams()
  const view = params.get('view') ?? 'list'
  const areaF = params.get('area') ?? ''
  const ownerF = params.get('owner') ?? ''
  const showDone = params.get('done') === '1'
  const [month, setMonth] = useState(today())
  const [edit, setEdit] = useState<{ task: Task | null; defaults?: Partial<Task> } | null>(null)
  const [editPhase, setEditPhase] = useState<Phase | 'new' | null>(null)

  const setParam = (k: string, v: string) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); setParams(p, { replace: true }) }
  const filtered = tasks.filter(t =>
    (!areaF || t.area_id === areaF) &&
    (!ownerF || (ownerF === 'me' ? t.owner_id === me?.id : t.owner_id === ownerF)) &&
    (showDone || view === 'calendar' || t.status !== 'done'))
  const shiftMonth = (n: number) => { const d = parse(month); d.setDate(1); d.setMonth(d.getMonth() + n); setMonth(iso(d)) }
  const t0 = today()

  return (
    <div className="page">
      <header className="page-head">
        <div><h1>Roadmap</h1><p className="muted">Every task and key date, from January prep to pack-down.</p></div>
        <button className="btn primary" onClick={() => setEdit({ task: null, defaults: { area_id: areaF || null } })}>+ New task</button>
      </header>

      <div className="timeline">
        {phases.map(p => {
          const done = tasks.filter(t => t.phase_id === p.id)
          const pct = done.length ? Math.round(100 * done.filter(t => t.status === 'done').length / done.length) : 0
          const now = p.starts_on <= t0 && p.ends_on >= t0
          return (
            <button key={p.id} className={`phase ${now ? 'now' : ''}`} onClick={() => me?.is_admin ? setEditPhase(p) : undefined}
              title={p.summary ?? ''}>
              <span className="eyebrow">{fmt(p.starts_on)} – {fmt(p.ends_on)}</span>
              <strong>{p.name}</strong>
              <span className="bar"><span style={{ width: `${pct}%` }} /></span>
              <span className="small muted">{pct}% of {done.length} tasks done</span>
            </button>
          )
        })}
        {me?.is_admin && <button className="phase add" onClick={() => setEditPhase('new')}>+ Add phase</button>}
      </div>

      <div className="toolbar">
        <div className="seg">
          <button className={view === 'list' ? 'on' : ''} onClick={() => setParam('view', '')}>List</button>
          <button className={view === 'calendar' ? 'on' : ''} onClick={() => setParam('view', 'calendar')}>Calendar</button>
        </div>
        <select value={areaF} onChange={e => setParam('area', e.target.value)}>
          <option value="">All areas</option>
          {areas.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select value={ownerF} onChange={e => setParam('owner', e.target.value)}>
          <option value="">Everyone</option>
          <option value="me">Just me</option>
          {people.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
        </select>
        {view === 'list' && <label className="checkbox"><input type="checkbox" checked={showDone} onChange={e => setParam('done', e.target.checked ? '1' : '')} /> Show done</label>}
      </div>

      {view === 'calendar' ? <>
        <div className="cal-head">
          <button className="btn ghost" onClick={() => shiftMonth(-1)}>←</button>
          <h2>{parse(month).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2>
          <button className="btn ghost" onClick={() => shiftMonth(1)}>→</button>
          <button className="btn ghost small" onClick={() => setMonth(today())}>Today</button>
        </div>
        <MonthCalendar month={month} tasks={filtered} onOpen={t => setEdit({ task: t })}
          onNew={d => setEdit({ task: null, defaults: { due_date: d, area_id: areaF || null } })} />
      </> : <>
        {phases.map(p => {
          const list = filtered.filter(t => t.phase_id === p.id)
          if (!list.length) return null
          return <section key={p.id} className="card"><div className="card-head"><h3>{p.name}</h3><span className="muted small">{fmt(p.starts_on)} – {fmt(p.ends_on)}</span></div>
            <TaskList tasks={list} onOpen={t => setEdit({ task: t })} /></section>
        })}
        {filtered.some(t => !t.phase_id) && <section className="card"><div className="card-head"><h3>Not in a phase</h3></div>
          <TaskList tasks={filtered.filter(t => !t.phase_id)} onOpen={t => setEdit({ task: t })} /></section>}
        {!filtered.length && <div className="empty">No tasks match these filters.</div>}
      </>}

      {edit && <TaskEditor task={edit.task} defaults={edit.defaults} onClose={() => setEdit(null)} />}
      {editPhase && <PhaseEditor phase={editPhase === 'new' ? null : editPhase} onClose={() => setEditPhase(null)} />}
    </div>
  )
}

function PhaseEditor({ phase, onClose }: { phase: Phase | null; onClose: () => void }) {
  const { reload, phases } = useData()
  const [d, setD] = useState<Partial<Phase>>(phase ?? { name: '', sort: phases.length + 1 })
  const save = async () => {
    if (!d.name || !d.starts_on || !d.ends_on) return alert('Name, start and end are needed')
    const row = clean({ name: d.name, starts_on: d.starts_on, ends_on: d.ends_on, summary: d.summary ?? null, sort: d.sort ?? 0 })
    const res = phase ? await supabase.from('phases').update(row).eq('id', phase.id) : await supabase.from('phases').insert(row)
    if (!fail(res.error)) { await reload(); onClose() }
  }
  const remove = async () => {
    if (!phase || !confirm(`Delete phase "${phase.name}"? Its tasks stay, without a phase.`)) return
    if (!fail((await supabase.from('phases').delete().eq('id', phase.id)).error)) { await reload(); onClose() }
  }
  return (
    <Modal title={phase ? 'Edit phase' : 'New phase'} onClose={onClose} footer={<>
      {phase && <button className="btn danger ghost" onClick={remove}>Delete</button>}<span style={{ flex: 1 }} />
      <button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Save</button></>}>
      <div className="form">
        <Field label="Name"><input value={d.name ?? ''} onChange={e => setD({ ...d, name: e.target.value })} /></Field>
        <div className="grid2">
          <Field label="Starts"><input type="date" value={d.starts_on ?? ''} onChange={e => setD({ ...d, starts_on: e.target.value })} /></Field>
          <Field label="Ends"><input type="date" value={d.ends_on ?? ''} onChange={e => setD({ ...d, ends_on: e.target.value })} /></Field>
        </div>
        <Field label="Summary"><textarea rows={3} value={d.summary ?? ''} onChange={e => setD({ ...d, summary: e.target.value })} /></Field>
      </div>
    </Modal>
  )
}
