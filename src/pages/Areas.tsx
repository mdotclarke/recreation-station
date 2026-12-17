import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useData } from '../lib/data'
import type { Area } from '../lib/types'
import { TaskList, useTaskEditor } from '../components/tasks'
import { DocList } from '../components/docs'
import { Avatar, Field, Modal, PersonName, Section, fail } from '../components/ui'

export function AreasPage() {
  const { areas, tasks, person, me } = useData()
  const [adding, setAdding] = useState(false)
  return (
    <div className="page">
      <header className="page-head">
        <div><h1>Areas</h1><p className="muted">Who owns what. Each area has a lead, a team and its own tasks and docs.</p></div>
        {me?.is_admin && <button className="btn" onClick={() => setAdding(true)}>+ New area</button>}
      </header>
      <div className="area-grid">
        {areas.map(a => {
          const open = tasks.filter(t => t.area_id === a.id && t.status !== 'done').length
          return (
            <Link key={a.id} to={`/areas/${a.id}`} className="area-card" style={{ '--c': a.color } as React.CSSProperties}>
              <h3>{a.name}</h3>
              <p className="muted small">{a.summary}</p>
              <div className="area-foot"><span className="person-name"><Avatar id={a.lead_id} />{person(a.lead_id)?.full_name ?? 'Lead to find'}</span>
                <span className="muted small">{open} open</span></div>
            </Link>
          )
        })}
      </div>
      {adding && <AreaEditor area={null} onClose={() => setAdding(false)} />}
    </div>
  )
}

export function AreaPage() {
  const { id } = useParams()
  const { area, tasks, members, canEditArea } = useData()
  const a = area(id ?? null)
  const [showDone, setShowDone] = useState(false)
  const [editing, setEditing] = useState(false)
  const { editor, openTask, newTask } = useTaskEditor({ area_id: id })
  if (!a) return <div className="page"><p>Area not found. <Link to="/areas">Back to areas</Link></p></div>
  const list = tasks.filter(t => t.area_id === a.id && (showDone || t.status !== 'done'))
  const team = members.filter(m => m.area_id === a.id)
  return (
    <div className="page">
      <header className="page-head area-head" style={{ '--c': a.color } as React.CSSProperties}>
        <div><Link to="/areas" className="small muted">← Areas</Link><h1>{a.name}</h1><p>{a.summary}</p></div>
        {canEditArea(a.id) && <button className="btn" onClick={() => setEditing(true)}>Edit area</button>}
      </header>
      <div className="cols">
        <div className="col">
          <Section title="Tasks" action={<div className="row-gap">
            <label className="checkbox small"><input type="checkbox" checked={showDone} onChange={e => setShowDone(e.target.checked)} /> Show done</label>
            <button className="btn small" onClick={newTask}>+ Task</button></div>}>
            <TaskList tasks={list} onOpen={openTask} showArea={false} empty="No open tasks in this area." />
          </Section>
          <DocList areaId={a.id} />
        </div>
        <div className="col narrow">
          <Section title="People">
            <p className="small muted">Lead</p><PersonName id={a.lead_id} />
            <p className="small muted" style={{ marginTop: 12 }}>Team</p>
            {team.length ? <div className="people-col">{team.map(m => <PersonName key={m.person_id} id={m.person_id} />)}</div>
              : <p className="muted small">Nobody else yet.</p>}
          </Section>
          <Section title="Responsibilities">
            {a.responsibilities.length ? <ul className="bullets">{a.responsibilities.map((r, i) => <li key={i}>{r}</li>)}</ul>
              : <p className="muted">None listed yet.</p>}
          </Section>
        </div>
      </div>
      {editor}
      {editing && <AreaEditor area={a} onClose={() => setEditing(false)} />}
    </div>
  )
}

function AreaEditor({ area, onClose }: { area: Area | null; onClose: () => void }) {
  const { people, members, reload, me, areas } = useData()
  const navigate = useNavigate()
  const [d, setD] = useState({
    name: area?.name ?? '', summary: area?.summary ?? '', lead_id: area?.lead_id ?? '',
    color: area?.color ?? '#4a6b4f', resp: (area?.responsibilities ?? []).join('\n'),
  })
  const [team, setTeam] = useState<string[]>(members.filter(m => m.area_id === area?.id).map(m => m.person_id))
  const save = async () => {
    if (!d.name.trim()) return alert('Name the area')
    const row = {
      name: d.name.trim(), summary: d.summary || null, lead_id: d.lead_id || null, color: d.color,
      responsibilities: d.resp.split('\n').map(s => s.trim()).filter(Boolean),
    }
    let id = area?.id
    if (area) {
      if (fail((await supabase.from('areas').update(row).eq('id', area.id)).error)) return
    } else {
      id = d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      if (fail((await supabase.from('areas').insert({ ...row, id, sort: areas.length + 1 })).error)) return
    }
    const before = members.filter(m => m.area_id === id).map(m => m.person_id)
    const add = team.filter(p => !before.includes(p)).map(person_id => ({ area_id: id, person_id }))
    const del = before.filter(p => !team.includes(p))
    if (add.length && fail((await supabase.from('area_members').insert(add)).error)) return
    if (del.length && fail((await supabase.from('area_members').delete().eq('area_id', id!).in('person_id', del)).error)) return
    await reload(); onClose()
    if (!area) navigate(`/areas/${id}`)
  }
  const remove = async () => {
    if (!area || !confirm(`Delete the area "${area.name}"? Its tasks and docs stay, without an area.`)) return
    if (!fail((await supabase.from('areas').delete().eq('id', area.id)).error)) { await reload(); onClose(); navigate('/areas') }
  }
  return (
    <Modal title={area ? `Edit ${area.name}` : 'New area'} onClose={onClose} footer={<>
      {area && me?.is_admin && <button className="btn danger ghost" onClick={remove}>Delete</button>}<span style={{ flex: 1 }} />
      <button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Save</button></>}>
      <div className="form">
        <div className="grid2">
          <Field label="Name"><input value={d.name} onChange={e => setD({ ...d, name: e.target.value })} /></Field>
          <Field label="Colour"><input type="color" value={d.color} onChange={e => setD({ ...d, color: e.target.value })} /></Field>
        </div>
        <Field label="Summary"><textarea rows={3} value={d.summary} onChange={e => setD({ ...d, summary: e.target.value })} /></Field>
        <Field label="Lead"><select value={d.lead_id} onChange={e => setD({ ...d, lead_id: e.target.value })} disabled={!me?.is_admin}>
          <option value="">To find</option>{people.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select></Field>
        <Field label="Responsibilities" hint="One per line"><textarea rows={6} value={d.resp} onChange={e => setD({ ...d, resp: e.target.value })} /></Field>
        <div className="field"><span>Team (can edit this area's tasks and docs)</span>
          <div className="check-grid">{people.map(p => <label key={p.id} className="checkbox">
            <input type="checkbox" checked={team.includes(p.id)} onChange={e => setTeam(e.target.checked ? [...team, p.id] : team.filter(x => x !== p.id))} />
            {p.full_name}</label>)}</div></div>
      </div>
    </Modal>
  )
}
