import { useMemo, useState } from 'react'
import { addDays, fmt, MONTHS, today } from '../lib/dates'
import { TYPES, type Filters } from './Catalogue'
import type { Crop, Info } from './crops'
import { CropIcon } from './CropIcon'
import { harvestMonths, harvestsBetween, nextWindow, type Window } from './forecast'
import { plantName } from './GardenPlanner'
import { CROPS, cropOf } from './plants'
import type { GardenSettings, GardenStore } from './types'

/** Fewer different crops than this to pick fresh in a month counts as a gap. */
const ENOUGH = 3
type Row = { key: string; name: string; crop: Crop; fresh: Set<number>; stored: Set<number>; saved?: boolean }

const pad = (n: number) => String(n).padStart(2, '0')
/** Which of the next 12 months (0 = this month) these stretches touch for more than a few days. */
function slots(spans: Window[], start: string): Set<number> {
  const y = Number(start.slice(0, 4)), m = Number(start.slice(5, 7)) - 1, out = new Set<number>()
  for (let i = 0; i < 12; i++) {
    const first = `${y + Math.floor((m + i) / 12)}-${pad((m + i) % 12 + 1)}-01`, last = addDays(first, 27)
    // A window only a few days long still counts in the month where it falls.
    if (spans.some(w => w.from <= last && w.to >= addDays(first, 3)) || spans.some(w => w.from >= first && w.to <= last)) out.add(i)
  }
  return out
}

export function useHarvestYear(store: GardenStore, withSaved: boolean) {
  const { plants, settings, picks } = store
  return useMemo(() => {
    const now = today(), start = `${now.slice(0, 7)}-01`, y = Number(start.slice(0, 4)), m = Number(start.slice(5, 7)) - 1
    const end = addDays(`${y + 1}-${pad(m + 1)}-01`, -1)
    const rows = new Map<string, Row>()
    const seen = new Set<string>()
    for (const p of plants) {
      const crop = cropOf(p.crop), key = p.crop === 'other' ? `other:${p.variety}` : p.crop
      const batch = [key, p.planted_on, p.method, p.packet_days].join('|')
      if (p.finished_on || seen.has(batch)) continue
      seen.add(batch)
      const row = rows.get(key) ?? { key, name: plantName(p), crop, fresh: new Set<number>(), stored: new Set<number>() }
      const spans = harvestsBetween(p, settings, addDays(start, -300), end)
      for (const i of slots(spans.map(w => ({ from: w.from < start ? start : w.from, to: w.to })).filter(w => w.to >= now), start)) row.fresh.add(i)
      if (crop.stores) for (const i of slots(spans.map(w => ({ from: w.to, to: addDays(w.to, crop.stores! * 30) })), start)) row.stored.add(i)
      rows.set(key, row)
    }
    if (withSaved) for (const key of picks) if (!rows.has(key)) {
      const crop = cropOf(key)
      rows.set(key, { key, name: crop.name, crop, stored: new Set(), saved: true, fresh: new Set([...comingMonths(crop, settings, now)]) })
    }
    for (const r of rows.values()) for (const i of r.fresh) r.stored.delete(i)
    const list = [...rows.values()].sort((a, b) => Number(!!a.saved) - Number(!!b.saved) || Math.min(12, ...a.fresh, ...a.stored) - Math.min(12, ...b.fresh, ...b.stored) || a.name.localeCompare(b.name))
    const counts = Array.from({ length: 12 }, (_, i) => list.filter(r => r.fresh.has(i)).length)
    return { list, counts, months: counts.map((_, i) => (m + i) % 12), now }
  }, [plants, settings, picks, withSaved])
}

/** Months of the next 12 in which this crop could be picked if it went in at its next good dates. */
function comingMonths(crop: Crop, s: GardenSettings, now: string): Set<number> {
  const w = nextWindow(crop, crop.from, null, s, now)
  if (!w) return new Set()
  const start = `${now.slice(0, 7)}-01`, out = new Set<number>()
  const open = w.from > now ? w.from : now
  for (let d = open; d <= w.to; d = addDays(d, 28))
    for (const i of slots(harvestsBetween({ crop: crop.key, method: crop.from, planted_on: d, packet_days: null }, s, start, addDays(start, 364)), start)) out.add(i)
  return out
}

export function HarvestYear({ store, onCatalogue, onBrowse }: { store: GardenStore; onCatalogue: (key: string) => void; onBrowse: (f: Partial<Filters>) => void }) {
  const [withSaved, setWithSaved] = useState(true)
  const { list, counts, months, now } = useHarvestYear(store, withSaved)
  const { settings } = store
  const zone = Number.parseInt(settings.zone)
  const have = new Set(list.map(r => r.key)), families = new Map<string, string[]>()
  for (const r of list) if (r.crop.family !== 'Other') families.set(r.crop.family, [...families.get(r.crop.family) ?? [], r.name])
  const gaps = counts.map((n, i) => ({ n, i })).filter(x => x.n < ENOUGH)
  const big = [...families].sort((a, b) => b[1].length - a[1].length)[0]
  const known = have.size

  const fillers = useMemo(() => {
    const free = CROPS.filter(c => !c.noBed && !(c.hardy && zone < c.hardy))
    return new Map(free.map(c => [c.key, { crop: c, soon: comingMonths(c, settings, now), ever: harvestMonths(c, settings, now) }]))
  }, [settings, zone, now])
  /** Plants for a run of thin months: ones that cover most of it, and new families, come first. */
  const suggest = (slots: number[]) => {
    const others = [...fillers.values()].filter(x => !have.has(x.crop.key))
    const soon = (x: typeof others[number]) => slots.filter(i => x.soon.has(i)).length
    const later = !others.some(soon)
    const covers = (x: typeof others[number]) => later ? slots.filter(i => x.ever.has(months[i])).length : soon(x)
    const score = (x: typeof others[number]) => covers(x) + (families.has(x.crop.family) ? 0 : 1.5)
    const plants: Crop[] = []
    for (const x of others.filter(covers).sort((a, b) => score(b) - score(a) || a.crop.name.localeCompare(b.crop.name)))
      if (plants.length < 6 && !plants.some(c => c.family === x.crop.family)) plants.push(x.crop)
    return { plants, later }
  }
  /** Months in a row that are short, split where nothing planted now could help any more. */
  const runs: { slots: number[]; plants: Crop[]; later: boolean }[] = []
  for (const { i } of gaps) {
    const s = suggest([i]), last = runs[runs.length - 1]
    if (last && last.slots[last.slots.length - 1] === i - 1 && last.later === s.later && last.slots.length < 4) last.slots.push(i)
    else runs.push({ slots: [i], ...s })
  }
  for (const r of runs) r.plants = suggest(r.slots).plants
  const kinds = (['vegetable', 'salad', 'herb', 'fruit', 'flower'] as Info['type'][]).map(t => ({ t, n: list.filter(r => r.crop.type === t).length }))

  return <>
    <section className="card">
      <div className="card-head"><h3>What you can pick, month by month</h3>
        {store.picks.length > 0 && <label className="checkbox"><input type="checkbox" checked={withSaved} onChange={e => setWithSaved(e.target.checked)} /> Include saved plants</label>}</div>
      {!list.length ? <div className="empty">Nothing planted yet. Save some plants on the Plants page or plant a bed, and the year fills in here.</div> : <>
        <div className="crop-grid-wrap"><table className="year">
          <thead><tr><th scope="col">Crop</th>{months.map((m, i) => <th scope="col" key={i} className={counts[i] < ENOUGH ? 'gap' : ''}>{MONTHS[m]}</th>)}</tr>
            <tr className="count"><th scope="row">Crops to pick</th>{counts.map((n, i) => <td key={i} className={n < ENOUGH ? 'gap' : ''}>{n}</td>)}</tr></thead>
          <tbody>{list.map(r => <tr key={r.key}>
            <th scope="row"><button className="link-btn" disabled={r.crop.key === 'other'} onClick={() => onCatalogue(r.key)}><CropIcon crop={r.crop} size={20} /> {r.name}{r.saved && <small className="muted"> saved</small>}</button></th>
            {months.map((m, i) => <td key={i}>{r.fresh.has(i) ? <span className={`cell fresh ${r.saved ? 'idea' : ''}`}><i>Pick in {MONTHS[m]}</i></span> : r.stored.has(i) ? <span className="cell stored"><i>From store in {MONTHS[m]}</i></span> : null}</td>)}</tr>)}</tbody>
        </table></div>
        <p className="legend small"><span><span className="cell fresh" /> Pick fresh</span><span><span className="cell stored" /> From store</span>{list.some(r => r.saved) && <span><span className="cell fresh idea" /> Saved, if planted at its next good date</span>}</p>
      </>}
    </section>

    {list.length > 0 && gaps.length > 0 && <section className="card">
      <h3>Fill the gaps</h3>
      <p className="muted small">Months with fewer than {ENOUGH} different crops to pick fresh. Suggestions lean towards plant families you don't have yet.</p>
      <ul className="plain gaps">{runs.map(r => {
        const first = MONTHS[months[r.slots[0]]], last = MONTHS[months[r.slots[r.slots.length - 1]]]
        return <li key={r.slots[0]}><div><strong>{first === last ? first : `${first} to ${last}`}</strong>{r.later && <span className="muted small"> too late for this year, so plan ahead for the next</span>}</div>
          <div className="gap-plants">{r.plants.map(c => <button key={c.key} className="toggle" onClick={() => onCatalogue(c.key)}><CropIcon crop={c} size={20} /> {c.name}</button>)}</div>
          <p className="small">See everything for {r.slots.map((i, n) => <span key={i}>{n > 0 && ', '}<button className="link-btn" onClick={() => onBrowse({ month: String(months[i]) })}>{MONTHS[months[i]]}</button></span>)}</p></li>
      })}</ul>
    </section>}
    {list.length > 0 && !gaps.length && <section className="card"><h3>No gaps</h3><p>There are at least {ENOUGH} different crops to pick in every month until {fmt(addDays(now, 334), { month: 'long', year: 'numeric' })}.</p></section>}

    {list.length > 0 && <section className="card">
      <h3>Diversity</h3>
      <p>{known} {known === 1 ? 'crop' : 'different crops'} from {families.size} plant {families.size === 1 ? 'family' : 'families'}.{big && list.length >= 5 && big[1].length / list.length >= 0.35 && ` ${big[1].length} of them are from the ${big[0].toLowerCase()} family, so one pest or disease could hit them all.`}</p>
      <div className="kinds">{kinds.map(({ t, n }) => <button key={t} className={n ? '' : 'none'} onClick={() => onBrowse({ type: t })}><strong>{n}</strong><span>{TYPES[t]}</span></button>)}</div>
      <ul className="plain families">{[...families].sort((a, b) => b[1].length - a[1].length).map(([f, names]) => <li key={f}><strong>{f}</strong> <span className="muted">{names.join(', ')}</span></li>)}</ul>
      <p className="muted small">Forecast for zone {settings.zone} from {fmt(now, { day: 'numeric', month: 'long' })}. Weather will shift it.</p>
    </section>}
  </>
}
