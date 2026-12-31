import { useMemo, useState } from 'react'
import { addDays, fmt, MONTHS } from '../lib/dates'
import { monthAt, routinesOf, stepsOf, troubleWith, type Routine, type Step } from './care'
import { daysBetween, harvestsBetween } from './forecast'
import { AlertsCard } from './AlertsCard'
import { useJobs } from './Jobs'
import { overdue, tickOf } from './log'
import { PlantPic } from './PlantPic'
import { cropOf } from './plants'
import { Kind, TONE } from './Timeline'
import type { GardenStore } from './types'
import { RAIN_TEXT } from './water'
import type { Weather } from './weather'
import { plantName, type Batch, type GardenYear } from './year'

const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const LEGEND = [['start', 'Sow or plant'], ['feed', 'Feed'], ['tend', 'Tend'], ['guard', 'Protect']] as const

/**
 * The year ahead for what is in the beds. Every line comes from a planting and its date, so an empty
 * bed means an empty calendar.
 */
export function Calendar({ store, year, canEdit, weather, onPlanting, onBeds }: { store: GardenStore; year: GardenYear; canEdit: boolean; weather?: Weather; onPlanting: (b: Batch) => void; onBeds: () => void }) {
  const [at, setAt] = useState(0)
  const [bed, setBed] = useState('')
  const [error, setError] = useState<string | null>(null)
  const { now, start, months } = year, end = monthAt(start, 11).to, days = daysBetween(start, end) + 1
  const bedName = (id: string) => store.beds.find(b => b.id === id)?.name ?? ''
  const batches = useMemo(() => year.batches.filter(b => !bed || b.first.bed_id === bed), [year.batches, bed])
  const lines = useMemo(() => batches.map(batch => ({ batch, steps: stepsOf(batch, store.settings, end), picks: harvestsBetween(batch.first, store.settings, start, end) }))
    .sort((a, b) => a.batch.first.planted_on.localeCompare(b.batch.first.planted_on)), [batches, store.settings, start, end])
  const month = monthAt(start, at)
  const { tick, after } = useJobs(store, year, canEdit), all = lines.flatMap(l => l.steps), ticks = year.ticks
  const jobs = all.filter(j => j.date >= (at ? month.from : now) && j.date <= month.to && !tickOf(ticks, j)).sort((a, b) => a.date.localeCompare(b.date))
  const late = at ? [] : overdue(all, ticks, now).sort((a, b) => a.date.localeCompare(b.date))
  // Ticked jobs stay in the month they were due, and early ones show in the month they were done.
  const done = all.filter(j => { const e = tickOf(ticks, j); return e && [j.date, e.on_date].some(d => d >= month.from && d <= month.to) })
  const routines = useMemo(() => batches.flatMap(b => routinesOf(b, store.settings, at ? month.from : now, month.to)), [batches, store.settings, at, month.from, month.to, now])
  const next = at || jobs.length ? [] : all.filter(j => j.date > month.to && !tickOf(ticks, j)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3)
  const inUse = store.beds.filter(b => year.batches.some(x => x.first.bed_id === b.id))

  if (!year.batches.length) return <section className="card"><h2>Your garden calendar</h2>
    <div className="empty">The calendar fills in from your beds. Plant something with a date, and its feeding, watering, care and harvest appear here.</div>
    <button className="btn primary" onClick={onBeds}>Plan the beds</button></section>

  const x = (d: string) => Math.min(100, Math.max(0, daysBetween(start, d) / days * 100))
  const who = (b: Batch) => <span className="muted small">{bedName(b.first.bed_id)}</span>
  const job = (j: Step) => <li key={j.batch.id + j.key} className={tickOf(ticks, j) ? 'done' : ''}>{tick(j)}<button className="up-row" onClick={() => onPlanting(j.batch)}>
    <time className="day" dateTime={j.date}><strong>{Number(j.date.slice(8))}</strong>{MONTHS[Number(j.date.slice(5, 7)) - 1]}</time><PlantPic crop={cropOf(j.batch.first.crop)} size={44} />
    <span><strong>{plantName(j.batch.first)}</strong> {who(j.batch)}<span className="up-text"><Kind kind={j.kind} /> {j.what}</span>{j.why && <span className="muted small up-text">{j.why}</span>}</span></button></li>
  const part = (r: Routine) => (r.from > month.from && r.from !== now) || r.to < month.to ? `${fmt(r.from)} to ${fmt(r.to)}` : ''
  const group = (title: string, kinds: Routine['kind'][]) => {
    const list = routines.filter(r => kinds.includes(r.kind) && r.often !== RAIN_TEXT)
    return list.length > 0 && <><h4>{title}</h4><ul className="plain">{list.map(r => <li key={r.batch.id + r.key}><button className="up-row" onClick={() => onPlanting(r.batch)}><PlantPic crop={cropOf(r.batch.first.crop)} size={36} />
      <span><strong>{plantName(r.batch.first)}</strong> {who(r.batch)}<span className="up-text">{r.often}{part(r) && <span className="muted small"> ({part(r)})</span>}</span></span></button></li>)}</ul></>
  }
  const rainy = routines.filter(r => r.often === RAIN_TEXT)
  const troubles = batches.map(b => ({ b, t: troubleWith(b, store.settings, now) })).filter(q => q.t)
  const monthButtons = months.map((m, i) => <button key={i} className={at === i ? 'on' : ''} aria-pressed={at === i} onClick={() => setAt(i)}>{MONTHS[m]}</button>)

  return <>
    <AlertsCard store={store} year={year} canEdit={canEdit} weather={weather} />
    {troubles.length > 0 && <section className="card trouble"><h3>Check these dates</h3><ul className="plain">{troubles.map(({ b, t }) => <li key={b.id}><PlantPic crop={cropOf(b.first.crop)} size={40} />
      <span><strong>{plantName(b.first)}</strong> {who(b)}<span className="small up-text">{b.first.planted_on >= now ? 'Going in' : 'Planted'} {fmt(b.first.planted_on)}. {t!.text}</span></span>
      {canEdit && t!.better && t!.better !== b.first.planted_on && <button className="btn small" onClick={async () => setError(await store.updatePlants(b.plants.map(p => p.id), { planted_on: t!.better! }))}>Move to {fmt(t!.better)}</button>}</li>)}</ul></section>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <section className="card">
      <div className="card-head"><div><h2>Your garden calendar</h2><span className="muted small">Only what is in your beds, timed from each planting date</span></div>
        {inUse.length > 1 && <select aria-label="Bed" value={bed} onChange={e => setBed(e.target.value)}><option value="">All beds</option>{inUse.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select>}</div>
      <div className="crop-grid-wrap"><div className="gantt">
        <div className="gantt-months"><span /><div>{monthButtons}</div></div>
        {lines.map(({ batch, steps, picks }) => { const p = batch.first, from = p.planted_on, to = picks[0]?.from ?? batch.forecast.from ?? end
          return <button key={batch.id} className="gantt-row" onClick={() => onPlanting(batch)} aria-label={`${plantName(p)}, ${bedName(p.bed_id)}, ${from > now ? 'going in' : 'planted'} ${fmt(from)}${batch.forecast.from ? `, harvest from ${fmt(batch.forecast.from)}` : ''}`}>
            <span className="gantt-name"><PlantPic crop={cropOf(p.crop)} size={34} /><span><strong>{plantName(p)}</strong><small className="muted">{bedName(p.bed_id)}</small></span></span>
            <span className="gantt-bar"><i className="shade" style={{ left: `${at / 12 * 100}%` }} />
              {from <= end && <i className="grow" style={{ left: `${x(from)}%`, width: `${Math.max(0, x(to) - x(from))}%` }} />}
              {picks.map(w => <i key={w.from} className="pick" style={{ left: `${x(w.from)}%`, width: `${Math.max(1, x(addDays(w.to, 1)) - x(w.from))}%` }} />)}
              {steps.filter(s => s.date >= start && !['pick', 'soil'].includes(TONE[s.kind])).map(s => <i key={s.key} className={`mark ${TONE[s.kind]}`} style={{ left: `${x(s.date)}%` }} />)}</span></button> })}
      </div></div>
      <div className="legend small"><span><i className="grow" /> Growing</span><span><i className="pick" /> Picking</span>{LEGEND.map(([c, t]) => <span key={c}><i className={`mark ${c}`} /> {t}</span>)}</div>
    </section>
    <section className="card">
      <h2>{FULL[months[at]]} {month.from.slice(0, 4)}</h2>
      <div className="month-row" role="group" aria-label="Month">{monthButtons}</div>
      <div className="season">
        <div>{late.length > 0 && <div className="late"><h3>Still to do</h3><ul className="plain jobs">{late.map(job)}</ul></div>}
          <h3>Jobs</h3>
          {jobs.length ? <ul className="plain jobs">{jobs.map(job)}</ul> : <p className="muted">No dated jobs {at ? 'this month' : 'for the rest of this month'}.</p>}
          {next.length > 0 && <><h4>Next</h4><ul className="plain jobs">{next.map(job)}</ul></>}
          {done.length > 0 && <details className="fold done-jobs"><summary>Done ({done.length})</summary><ul className="plain jobs">{done.map(job)}</ul></details>}
          {after}</div>
        <div><h3>Through the month</h3>
          {routines.length ? <>{group('To pick', ['Pick'])}{group('Watering', ['Water'])}{rainy.length > 0 && <p className="small rain-line"><Kind kind="Water" /> Rain usually covers {[...new Set(rainy.map(r => plantName(r.batch.first).toLowerCase()))].join(', ')}. Water only if the soil is dry 5 cm down.</p>}{group('Keep up with', ['Protect', 'Tend'])}</> : <p className="muted">Nothing in the ground needs regular care.</p>}</div>
      </div>
      <p className="muted small">Dates are forecasts for zone {store.settings.zone}. {canEdit && 'Tick a job when it is done. '}Watering is for dry spells in ordinary garden soil. Sandy soil needs less at a time and more often.</p>
    </section>
  </>
}
