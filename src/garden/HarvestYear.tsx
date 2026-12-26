import { useMemo, useState } from 'react'
import { addDays, fmt, MONTHS } from '../lib/dates'
import { TYPES, type Filters } from './Catalogue'
import type { Info } from './crops'
import { stageOf } from './forecast'
import { perSpot } from './layout'
import { PlantPic } from './PlantPic'
import { cropOf } from './plants'
import type { GardenStore } from './types'
import { comingMonths, ENOUGH, type Batch, type GardenYear } from './year'

type Line = { key: string; name: string; fresh: Set<number>; stored: Set<number>; batches: Batch[] }

/** The next 12 months of harvests from what is in the beds, and what would fill the thin ones. */
export function HarvestYear({ store, year, canEdit, onCatalogue, onBrowse, onPlant, onBatch, onBeds }: {
  store: GardenStore; year: GardenYear; canEdit: boolean; onCatalogue: (key: string) => void; onBrowse: (f: Partial<Filters>) => void
  onPlant: (key: string) => void; onBatch: (b: Batch) => void; onBeds: () => void
}) {
  const [withSaved, setWithSaved] = useState(false)
  const [bed, setBed] = useState('')
  const { rows, counts, months, now, runs, batches } = year
  const bedName = (id: string) => store.beds.find(b => b.id === id)?.name ?? ''
  const inUse = store.beds.filter(b => batches.some(x => x.first.bed_id === b.id))
  const list: Line[] = rows.filter(r => !bed || r.batches.some(b => b.first.bed_id === bed))
  const saved = useMemo<Line[]>(() => !withSaved ? [] : store.picks.filter(k => !rows.some(r => r.key === k))
    .map(k => ({ key: k, name: cropOf(k).name, batches: [], stored: new Set<number>(), fresh: comingMonths(cropOf(k), store.settings, now) })), [withSaved, store.picks, store.settings, rows, now])
  const families = new Map<string, string[]>()
  for (const r of rows) if (r.crop.family !== 'Other') families.set(r.crop.family, [...families.get(r.crop.family) ?? [], r.name])
  const big = [...families].sort((a, b) => b[1].length - a[1].length)[0]
  const kinds = (['vegetable', 'salad', 'herb', 'fruit', 'flower'] as Info['type'][]).map(t => ({ t, n: rows.filter(r => r.crop.type === t).length }))
  const next = batches.filter(b => b.forecast.from && ['ready', 'growing', 'planned'].includes(stageOf(b.first.planted_on, b.forecast, now)))
    .sort((a, b) => a.forecast.from!.localeCompare(b.forecast.from!)).slice(0, 4)
  const line = (r: Line, idea: boolean) => <tr key={r.key}>
    <th scope="row"><button className="link-btn" onClick={() => r.batches.length ? onBatch(r.batches.find(b => !bed || b.first.bed_id === bed)!) : onCatalogue(r.key)}><PlantPic crop={cropOf(r.key.split(':')[0])} size={32} />
      <span>{r.name}<small className="muted">{idea ? 'saved, not planted' : [...new Set(r.batches.map(b => bedName(b.first.bed_id)))].join(', ')}</small></span></button></th>
    {months.map((m, i) => <td key={i}>{r.fresh.has(i) ? <span className={`cell fresh ${idea ? 'idea' : ''}`}><i>Pick in {MONTHS[m]}</i></span> : r.stored.has(i) ? <span className="cell stored"><i>From store in {MONTHS[m]}</i></span> : null}</td>)}</tr>

  if (!rows.length) return <section className="card"><h2>Your harvest year</h2><div className="empty">This page fills in from your beds. Plant something and its harvest months appear here.</div>
    <button className="btn primary" onClick={onBeds}>Plan the beds</button></section>
  return <>
    <section className="card">
      <div className="card-head"><div><h2>Your harvest year</h2><span className="muted small">Worked out from what is in the beds</span></div>
        <div className="row-gap">{inUse.length > 1 && <select aria-label="Bed" value={bed} onChange={e => setBed(e.target.value)}><option value="">All beds</option>{inUse.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select>}</div></div>
      <div className="next-picks">{next.map(b => { const c = cropOf(b.first.crop), ready = b.forecast.from! <= now
        return <button key={b.id} onClick={() => onBatch(b)}><PlantPic crop={c} size={64} /><strong>{b.first.crop === 'other' ? b.first.variety : c.name}</strong>
          <span className={ready ? 'stage ready' : 'small'}>{ready ? 'Ready to pick' : `From ${fmt(b.forecast.from)}`}</span><span className="muted small">{bedName(b.first.bed_id)}, {b.plants.length * perSpot(c)} {b.plants.length * perSpot(c) === 1 ? 'plant' : 'plants'}</span></button> })}</div>
      <div className="crop-grid-wrap"><table className="year">
        <thead><tr><th scope="col">Crop</th>{months.map((m, i) => <th scope="col" key={i} className={!bed && counts[i] < ENOUGH ? 'gap' : ''}>{MONTHS[m]}</th>)}</tr>
          <tr className="count"><th scope="row">Crops to pick</th>{months.map((_, i) => { const n = bed ? list.filter(r => r.batches.some(b => b.first.bed_id === bed) && r.fresh.has(i)).length : counts[i]; return <td key={i} className={!bed && n < ENOUGH ? 'gap' : ''}>{n}</td> })}</tr></thead>
        <tbody>{list.map(r => line(r, false))}{saved.map(r => line(r, true))}</tbody>
      </table></div>
      <div className="legend small"><span><span className="cell fresh" /> Pick fresh</span><span><span className="cell stored" /> From store</span>
        {store.picks.length > 0 && <label className="checkbox"><input type="checkbox" checked={withSaved} onChange={e => setWithSaved(e.target.checked)} /> Show saved plants too</label>}</div>
    </section>

    {runs.length > 0 && <section className="card">
      <h2>Fill the gaps</h2>
      <p className="muted small">Months with fewer than {ENOUGH} different crops to pick fresh. Tap a plant to place it in a bed.</p>
      <ul className="plain gaps">{runs.map(r => {
        const first = MONTHS[months[r.slots[0]]], last = MONTHS[months[r.slots[r.slots.length - 1]]]
        return <li key={r.slots[0]}><div><strong>{first === last ? first : `${first} to ${last}`}</strong>{r.later && <span className="muted small"> too late for this year, so plan ahead for the next</span>}</div>
          <div className="gap-plants">{r.plants.map(c => <button key={c.key} className="toggle" onClick={() => canEdit ? onPlant(c.key) : onCatalogue(c.key)}><PlantPic crop={c} size={28} /> {c.name}</button>)}</div>
          <p className="small">See everything for {r.slots.map((i, n) => <span key={i}>{n > 0 && ', '}<button className="link-btn" onClick={() => onBrowse({ month: String(months[i]) })}>{MONTHS[months[i]]}</button></span>)}</p></li>
      })}</ul>
    </section>}
    {!runs.length && <section className="card"><h2>No gaps</h2><p>There are at least {ENOUGH} different crops to pick in every month until {fmt(addDays(now, 334), { month: 'long', year: 'numeric' })}.</p></section>}

    <section className="card">
      <h2>Diversity</h2>
      <p>{rows.length} {rows.length === 1 ? 'crop' : 'different crops'} from {families.size} plant {families.size === 1 ? 'family' : 'families'}.{big && rows.length >= 5 && big[1].length / rows.length >= 0.35 && ` ${big[1].length} of them are from the ${big[0].toLowerCase()} family, so one pest or disease could hit them all.`}</p>
      <div className="kinds">{kinds.map(({ t, n }) => <button key={t} className={n ? '' : 'none'} onClick={() => onBrowse({ type: t })}><strong>{n}</strong><span>{TYPES[t]}</span></button>)}</div>
      <ul className="plain families">{[...families].sort((a, b) => b[1].length - a[1].length).map(([f, names]) => <li key={f}><strong>{f}</strong> <span className="muted">{names.join(', ')}</span></li>)}</ul>
      <p className="muted small">Forecast for zone {store.settings.zone} from {fmt(now, { day: 'numeric', month: 'long' })}. Weather will shift it.</p>
    </section>
  </>
}
