import { Link } from 'react-router-dom'
import { useData, useRows } from '../lib/data'
import { addDays, fmt, fmtLong, monthInRange, parse, today } from '../lib/dates'
import type { Planting } from '../lib/types'
import { TaskList, useTaskEditor } from '../components/tasks'
import { Avatar, Section } from '../components/ui'

export default function Home() {
  const { me, tasks, phases, people } = useData()
  const { editor, openTask, newTask } = useTaskEditor({ owner_id: me?.id })
  const { rows: plantings } = useRows<Planting>('garden_plantings', 'crop')
  const t0 = today(), in14 = addDays(t0, 14), in60 = addDays(t0, 60)
  const month = parse(t0).getMonth() + 1

  const current = phases.find(p => p.starts_on <= t0 && p.ends_on >= t0)
  const next = phases.find(p => p.starts_on > t0)
  const open = tasks.filter(t => t.status !== 'done')
  const mine = open.filter(t => t.owner_id === me?.id && (!t.due_date || t.due_date <= in14))
    .sort((a, b) => (a.due_date ?? '9').localeCompare(b.due_date ?? '9'))
  const overdue = open.filter(t => t.due_date && t.due_date < t0)
  const thisWeek = open.filter(t => t.due_date && t.due_date >= t0 && t.due_date <= addDays(t0, 7) && t.owner_id !== me?.id)
  const keyDates = tasks.filter(t => t.is_milestone && t.due_date && t.due_date >= t0 && t.due_date <= in60)
  const onSite = people.filter(p => p.on_site_from && p.on_site_from <= t0 && (!p.on_site_to || p.on_site_to >= t0))
  const arriving = people.filter(p => p.on_site_from && p.on_site_from > t0 && p.on_site_from <= in60)
  const sow = plantings.filter(p => p.sow_month === month || p.plant_out_month === month)
  const harvest = plantings.filter(p => monthInRange(month, p.harvest_from_month, p.harvest_to_month))

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Hello{me ? `, ${me.full_name.split(' ')[0]}` : ''}</h1>
          <p className="muted">{fmtLong(t0)}</p>
        </div>
        <button className="btn primary" onClick={newTask}>+ New task</button>
      </header>

      <div className="phase-banner">
        {current ? <><span className="eyebrow">Now</span><strong>{current.name}</strong><p>{current.summary}</p></>
          : next ? <><span className="eyebrow">Coming up, from {fmt(next.starts_on)}</span><strong>{next.name}</strong><p>{next.summary}</p></>
            : <strong>No phases planned yet.</strong>}
        <Link to="/plan" className="small">See the full roadmap →</Link>
      </div>

      <div className="cols">
        <div className="col">
          <Section title="My next two weeks">
            <TaskList tasks={mine} onOpen={openTask} empty="Nothing due for you in the next two weeks." />
          </Section>
          {overdue.length > 0 && <Section title={`Overdue across the team (${overdue.length})`}>
            <TaskList tasks={overdue} onOpen={openTask} />
          </Section>}
          <Section title="Due this week for others">
            <TaskList tasks={thisWeek} onOpen={openTask} empty="Nothing else due this week." />
          </Section>
        </div>
        <div className="col narrow">
          <Section title="Key dates">
            {keyDates.length ? <ul className="plain">{keyDates.map(t =>
              <li key={t.id}><button className="link-btn" onClick={() => openTask(t)}>◆ {t.title}</button> <span className="muted">{fmt(t.due_date)}</span></li>)}</ul>
              : <p className="muted">No key dates in the next two months.</p>}
          </Section>
          <Section title="On site">
            {onSite.length ? <div className="people-row">{onSite.map(p => <Link key={p.id} to={`/team/${p.id}`} className="person-name"><Avatar id={p.id} />{p.full_name}</Link>)}</div>
              : <p className="muted">Nobody is marked on site today.</p>}
            {arriving.length > 0 && <><h4>Arriving soon</h4><ul className="plain">{arriving.map(p =>
              <li key={p.id}><Link to={`/team/${p.id}`}>{p.full_name}</Link> <span className="muted">{fmt(p.on_site_from)}</span></li>)}</ul></>}
          </Section>
          <Section title="Garden this month" action={<Link to="/garden" className="small">Garden →</Link>}>
            <p><strong>Sow or plant out:</strong> {sow.map(p => p.crop).join(', ') || 'nothing planned'}</p>
            <p><strong>Harvesting:</strong> {harvest.map(p => p.crop).join(', ') || 'nothing yet'}</p>
          </Section>
        </div>
      </div>
      {editor}
    </div>
  )
}
