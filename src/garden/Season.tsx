import { useMemo, useState } from 'react'
import { addDays, fmt, MONTHS, parse } from '../lib/dates'
import { lasting } from './crops'
import { FORAGE, monthsOf, photosOf, photoUrl, seasonLength } from './forage'
import { nextWindow } from './forecast'
import { PlantPic } from './PlantPic'
import { cropOf } from './plants'
import type { GardenStore } from './types'
import { ENOUGH, jobsOf, plantName, type Batch, type GardenYear } from './year'

export const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** One month across the whole garden: what to do, what to pick, what to start, and what grows wild. */
export function Season({ store, year, onPlanting, onPlant, onWild, onBeds, canEdit }: {
  store: GardenStore; year: GardenYear; canEdit: boolean
  onPlanting: (b: Batch) => void; onPlant: (key: string) => void; onWild: (key: string) => void; onBeds: () => void
}) {
  const [at, setAt] = useState(0)
  const month = year.months[at]
  const [y, m] = year.start.split('-').map(Number)
  const first = `${y + Math.floor((m - 1 + at) / 12)}-${String((m - 1 + at) % 12 + 1).padStart(2, '0')}-01`, last = addDays(first, new Date(parse(first).getFullYear(), month + 1, 0).getDate() - 1)
  const jobs = useMemo(() => jobsOf(year.batches, year.now, addDays(year.start, 365)), [year])
  const now = jobs.filter(j => j.date >= first && j.date <= last)
  const later = at === 0 ? jobs.filter(j => j.date > last).slice(0, 3) : []
  const picks = year.rows.filter(r => r.fresh.has(at)), run = year.runs.find(r => r.slots.includes(at))
  const wild = FORAGE.filter(f => monthsOf(f.season).has(month) && photosOf(f.key).length).sort((a, b) => seasonLength(a) - seasonLength(b) || a.name.localeCompare(b.name))
  const have = new Set(year.rows.map(r => r.key))
  /** Saved plants whose good planting dates fall in this month and that aren't in a bed yet. */
  const start = store.picks.filter(k => !have.has(k)).map(cropOf).filter(c => {
    if (c.noBed) return false
    const w = nextWindow(c, c.from, null, store.settings, first > year.now ? first : year.now)
    return w && w.from <= last && w.to >= first
  })
  const bedName = (b: Batch) => store.beds.find(x => x.id === b.first.bed_id)?.name
  const row = (j: typeof jobs[number], i: number) => <li key={i}><button className="up-row" onClick={() => onPlanting(j.batch)}>
    <PlantPic crop={cropOf(j.batch.first.crop)} size={44} />
    <span><strong>{j.kind}: {plantName(j.batch.first)}</strong><span className="muted small up-text">{bedName(j.batch)}. {j.text}</span></span><span className="up-date">{fmt(j.date)}</span></button></li>

  return <>
    <section className="card">
      <div className="card-head"><h2>{FULL[month]} in the garden</h2></div>
      <div className="month-row" role="group" aria-label="Month">{year.months.map((mo, i) => <button key={i} className={at === i ? 'on' : ''} aria-pressed={at === i} onClick={() => setAt(i)}>{MONTHS[mo]}</button>)}</div>
      <div className="season">
        <div><h3>To do</h3>
          {now.length ? <ul className="plain">{now.map(row)}</ul> : <p className="muted">{year.batches.length ? 'Nothing the beds need this month.' : <>Nothing is planted yet. <button className="link-btn" onClick={onBeds}>Plan your beds</button> and the jobs appear here.</>}</p>}
          {later.length > 0 && <><h4>Coming up</h4><ul className="plain">{later.map(row)}</ul></>}</div>
        <div><h3>To pick</h3>
          {picks.length ? <ul className="plain">{picks.map(r => <li key={r.key}><button className="up-row" onClick={() => onPlanting(r.batches[0])}><PlantPic crop={r.crop} size={44} />
            <span><strong>{r.name}</strong><span className="muted small up-text">{[...new Set(r.batches.map(bedName))].join(', ')}</span></span></button></li>)}</ul> : <p className="muted">Nothing fresh from the beds.</p>}
          {picks.length < ENOUGH && run && <div className="gap-note"><strong>{picks.length ? 'A thin month' : 'An empty month'}</strong>
            <p className="small">{run.later ? 'Too late to change for this year, but these would fill it next time.' : 'Plant one of these in time and it fills up.'}</p>
            <div className="toggles">{run.plants.slice(0, 4).map(c => <button key={c.key} className="toggle" disabled={!canEdit} onClick={() => onPlant(c.key)}><PlantPic crop={c} size={26} />{c.name}</button>)}</div></div>}</div>
      </div>
      {start.length > 0 && <><h3>Saved plants to start now</h3><div className="toggles">{start.map(c => <button key={c.key} className="toggle" disabled={!canEdit} onClick={() => onPlant(c.key)}><PlantPic crop={c} size={26} />{c.name}{lasting(c) && <span className="muted small">stays for years</span>}</button>)}</div></>}
    </section>
    <section className="card">
      <h2>Growing wild in {FULL[month]}</h2>
      <div className="wild-strip">{wild.slice(0, 8).map(f => <button key={f.key} onClick={() => onWild(f.key)}><img src={photoUrl(photosOf(f.key)[0])} alt="" loading="lazy" /><strong>{f.name}</strong><span className="muted small">{f.fr}</span></button>)}</div>
    </section>
  </>
}
