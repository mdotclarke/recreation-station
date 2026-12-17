import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useData, useRows } from '../lib/data'
import { fmt, today } from '../lib/dates'
import type { OnboardingDone, OnboardingItem, Person } from '../lib/types'
import { TaskList, useTaskEditor } from '../components/tasks'
import { AreaChip, Avatar, Field, Modal, Section, clean, fail } from '../components/ui'

function areasOf(id: string, data: ReturnType<typeof useData>) {
  return data.areas.filter(a => a.lead_id === id || data.members.some(m => m.area_id === a.id && m.person_id === id))
}

export function TeamPage() {
  const data = useData()
  const { people, me } = data
  const [adding, setAdding] = useState(false)
  const t0 = today()
  return (
    <div className="page">
      <header className="page-head">
        <div><h1>Team</h1><p className="muted">Everyone who can sign in to Recreation Station.</p></div>
        {me?.is_admin && <button className="btn primary" onClick={() => setAdding(true)}>+ Add person</button>}
      </header>
      <div className="people-grid">
        {people.map(p => {
          const here = p.on_site_from && p.on_site_from <= t0 && (!p.on_site_to || p.on_site_to >= t0)
          return (
            <Link key={p.id} to={`/team/${p.id}`} className="person-card">
              <Avatar id={p.id} size={44} />
              <div>
                <strong>{p.full_name}</strong>{p.is_admin && <span className="tag">admin</span>}{here && <span className="tag green">on site</span>}
                <div className="muted small">{p.role_title}</div>
                <div className="chips">{areasOf(p.id, data).map(a => <AreaChip key={a.id} id={a.id} link={false} />)}</div>
                {(p.on_site_from || p.on_site_to) && <div className="muted small">On site {fmt(p.on_site_from) || '?'} – {fmt(p.on_site_to) || '?'}</div>}
                {!p.user_id && <div className="muted small">Hasn't signed in yet</div>}
              </div>
            </Link>
          )
        })}
      </div>
      {me?.is_admin && <OnboardingAdmin />}
      {adding && <PersonEditor person={null} onClose={() => setAdding(false)} />}
    </div>
  )
}

export function PersonPage() {
  const { id } = useParams()
  const data = useData()
  const { person, tasks, me } = data
  const p = person(id ?? null)
  const [editing, setEditing] = useState(false)
  const { editor, openTask, newTask } = useTaskEditor({ owner_id: id })
  if (!p) return <div className="page"><p>Person not found. <Link to="/team">Back to team</Link></p></div>
  const canEdit = me?.is_admin || me?.id === p.id
  const mine = tasks.filter(t => t.owner_id === p.id && t.status !== 'done')
  return (
    <div className="page">
      <header className="page-head">
        <div className="row-gap"><Avatar id={p.id} size={56} />
          <div><Link to="/team" className="small muted">← Team</Link><h1>{p.full_name}</h1><p className="muted">{p.role_title}</p></div></div>
        <div className="row-gap">
          {canEdit && <button className="btn" onClick={() => setEditing(true)}>Edit profile</button>}
          {me?.id === p.id && <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Sign out</button>}
        </div>
      </header>
      <div className="cols">
        <div className="col">
          <Section title="Open tasks" action={<button className="btn small" onClick={newTask}>+ Task</button>}>
            <TaskList tasks={mine} onOpen={openTask} empty="No open tasks." />
          </Section>
          <Onboarding person={p} />
        </div>
        <div className="col narrow">
          <Section title="Details">
            <dl className="details">
              <dt>Email</dt><dd><a href={`mailto:${p.email}`}>{p.email}</a></dd>
              {p.phone && <><dt>Phone</dt><dd><a href={`tel:${p.phone}`}>{p.phone}</a></dd></>}
              <dt>On site</dt><dd>{p.on_site_from || p.on_site_to ? `${fmt(p.on_site_from) || '?'} – ${fmt(p.on_site_to) || '?'}` : 'Not set'}</dd>
              <dt>Areas</dt><dd className="chips">{areasOf(p.id, data).map(a => <AreaChip key={a.id} id={a.id} />)}</dd>
            </dl>
            {p.notes && <p className="small">{p.notes}</p>}
          </Section>
        </div>
      </div>
      {editor}
      {editing && <PersonEditor person={p} onClose={() => setEditing(false)} />}
    </div>
  )
}

function Onboarding({ person }: { person: Person }) {
  const data = useData()
  const items = useRows<OnboardingItem>('onboarding_items', 'sort')
  const done = useRows<OnboardingDone>('onboarding_done')
  const areaIds = areasOf(person.id, data).map(a => a.id)
  const list = items.rows.filter(i => !i.area_id || areaIds.includes(i.area_id))
  const isDone = (i: string) => done.rows.some(d => d.person_id === person.id && d.item_id === i)
  const canTick = data.me?.is_admin || data.me?.id === person.id
  const toggle = async (i: string) => {
    if (!canTick) return
    const res = isDone(i)
      ? await supabase.from('onboarding_done').delete().eq('person_id', person.id).eq('item_id', i)
      : await supabase.from('onboarding_done').insert({ person_id: person.id, item_id: i })
    if (!fail(res.error)) done.reload()
  }
  const n = list.filter(i => isDone(i.id)).length
  return (
    <Section title={`Onboarding (${n}/${list.length})`}>
      {list.length ? <div className="task-list">{list.map(i => (
        <div key={i.id} className={`task-row ${isDone(i.id) ? 'done' : ''}`} onClick={() => toggle(i.id)}>
          <button className={`check ${isDone(i.id) ? 'on' : ''}`} disabled={!canTick}>{isDone(i.id) ? '✓' : ''}</button>
          <div className="task-main"><div className="task-title">{i.title}</div>
            {i.area_id && <div className="task-meta"><AreaChip id={i.area_id} /></div>}</div>
        </div>))}</div> : <div className="empty">No onboarding steps yet.</div>}
    </Section>
  )
}

function OnboardingAdmin() {
  const { areas } = useData()
  const items = useRows<OnboardingItem>('onboarding_items', 'sort')
  const [title, setTitle] = useState('')
  const [area, setArea] = useState('')
  const add = async () => {
    if (!title.trim()) return
    if (!fail((await supabase.from('onboarding_items').insert({ title: title.trim(), area_id: area || null, sort: items.rows.length + 1 })).error)) {
      setTitle(''); items.reload()
    }
  }
  const remove = async (i: OnboardingItem) => {
    if (!confirm(`Remove "${i.title}" from onboarding?`)) return
    if (!fail((await supabase.from('onboarding_items').delete().eq('id', i.id)).error)) items.reload()
  }
  return (
    <Section title="Onboarding checklist (admins)">
      <p className="muted small">Steps with no area apply to everyone. Area steps apply to that area's lead and team.</p>
      <ul className="plain">{items.rows.map(i => (
        <li key={i.id} className="row-gap">{i.area_id ? <AreaChip id={i.area_id} /> : <span className="tag">everyone</span>}
          <span style={{ flex: 1 }}>{i.title}</span><button className="icon-btn" onClick={() => remove(i)} aria-label="Remove">×</button></li>))}</ul>
      <div className="comment-add">
        <input placeholder="New onboarding step…" value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') add() }} />
        <select value={area} onChange={e => setArea(e.target.value)}><option value="">Everyone</option>
          {areas.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
        <button className="btn" onClick={add}>Add</button>
      </div>
    </Section>
  )
}

function PersonEditor({ person, onClose }: { person: Person | null; onClose: () => void }) {
  const { me, reload } = useData()
  const navigate = useNavigate()
  const [d, setD] = useState<Partial<Person>>(person ?? { full_name: '', email: '', is_admin: false })
  const set = (k: keyof Person, v: unknown) => setD(x => ({ ...x, [k]: v }))
  const save = async () => {
    if (!d.full_name?.trim() || !d.email?.trim()) return alert('Name and email are needed')
    const row = clean({
      full_name: d.full_name.trim(), email: d.email.trim().toLowerCase(), role_title: d.role_title ?? null,
      phone: d.phone ?? null, on_site_from: d.on_site_from ?? null, on_site_to: d.on_site_to ?? null,
      notes: d.notes ?? null, is_admin: !!d.is_admin,
    })
    const res = person ? await supabase.from('people').update(row).eq('id', person.id).select().single()
      : await supabase.from('people').insert(row).select().single()
    if (fail(res.error)) return
    await reload(); onClose()
    if (!person && res.data) navigate(`/team/${res.data.id}`)
  }
  const remove = async () => {
    if (!person || !confirm(`Remove ${person.full_name}? They will no longer be able to sign in.`)) return
    if (!fail((await supabase.from('people').delete().eq('id', person.id)).error)) { await reload(); onClose(); navigate('/team') }
  }
  return (
    <Modal title={person ? `Edit ${person.full_name}` : 'Add a person'} onClose={onClose} footer={<>
      {person && me?.is_admin && person.id !== me.id && <button className="btn danger ghost" onClick={remove}>Remove</button>}<span style={{ flex: 1 }} />
      <button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>{person ? 'Save' : 'Add'}</button></>}>
      <div className="form">
        {!person && <p className="notice small">Adding someone lets them sign in with this email. Send them the site link; they choose "Email me a sign-in link". Add them to areas from each area's Edit page.</p>}
        <div className="grid2">
          <Field label="Name"><input value={d.full_name ?? ''} onChange={e => set('full_name', e.target.value)} /></Field>
          <Field label="Email"><input type="email" value={d.email ?? ''} onChange={e => set('email', e.target.value)} disabled={!me?.is_admin} /></Field>
          <Field label="Role"><input value={d.role_title ?? ''} onChange={e => set('role_title', e.target.value)} placeholder="e.g. Chef, Gardener, Educator" /></Field>
          <Field label="Phone"><input value={d.phone ?? ''} onChange={e => set('phone', e.target.value)} /></Field>
          <Field label="On site from"><input type="date" value={d.on_site_from ?? ''} onChange={e => set('on_site_from', e.target.value)} /></Field>
          <Field label="On site until"><input type="date" value={d.on_site_to ?? ''} onChange={e => set('on_site_to', e.target.value)} /></Field>
        </div>
        <Field label="Notes"><textarea rows={3} value={d.notes ?? ''} onChange={e => set('notes', e.target.value)} placeholder="Dietary needs, skills, availability…" /></Field>
        {me?.is_admin && <label className="checkbox"><input type="checkbox" checked={!!d.is_admin} onChange={e => set('is_admin', e.target.checked)} /> Admin (can edit everything)</label>}
      </div>
    </Modal>
  )
}
