import { useMemo, useState } from 'react'
import { Field, Modal } from '../components/ui'
import { addDays, fmt, today } from '../lib/dates'
import { canStart, lasting, OTHER, type Crop, type Method } from './crops'
import { CROPS, cropOf } from './plants'
import { CropIcon } from './CropIcon'
import { forecast, inWindow, nextWindow } from './forecast'
import { plantName } from './GardenPlanner'
import { crowding, perSpot, spreadOut, type Spot } from './layout'
import type { GardenSettings, GardenStore, MeasuredBed, Plant } from './types'

export type Draft = { crop: string; variety: string; method: Method; planted_on: string; packet: string; notes: string }
export const draftRow = (d: Draft) => ({
  crop: d.crop, variety: d.variety.trim() || null, method: d.method, planted_on: d.planted_on,
  packet_days: d.packet ? Math.round(Number(d.packet)) : null, notes: d.notes.trim() || null,
})
export function draftError(d: Draft): string | null {
  if (!d.planted_on) return 'Choose the planting date.'
  if (d.crop === 'other' && !d.variety.trim()) return 'Write what the plant is.'
  const n = Number(d.packet)
  if (d.packet && !(n >= 1 && n <= 730)) return 'Days to harvest should be between 1 and 730.'
  return null
}

export function PlantFields({ d, set, settings }: { d: Draft; set: (patch: Partial<Draft>) => void; settings: GardenSettings }) {
  const crop = cropOf(d.crop), future = d.planted_on > today()
  const packet = Number(d.packet) || null
  const open = d.crop === 'other' && !packet ? null : nextWindow(crop, d.method, packet, settings, today())
  const go = open && (open.from > today() ? open.from : today())
  return <>
    {(open || d.crop !== 'other') && <div className="window"><div><strong>{open ? `${d.method === 'seed' ? 'Sow' : 'Plant'} outside ${fmt(open.from)} to ${fmt(open.to)}` : 'Too cold to grow outside'}</strong>
      <div className="muted small">{open ? 'Best dates for' : 'Needs a greenhouse or tunnel in'} zone {settings.zone}{open && d.method === 'plant' && crop.nursery && `. Start seed indoors around ${fmt(addDays(open.from, -crop.nursery))}`}</div></div>
      {go && go !== d.planted_on && <button type="button" className="btn small" onClick={() => set({ planted_on: go })}>Use {fmt(go)}</button>}</div>}
    <div className="grid2">
      <Field label={d.crop === 'other' ? 'Plant name' : 'Variety (optional)'}><input value={d.variety} onChange={e => set({ variety: e.target.value })} /></Field>
      <Field label={future ? 'Planting date (planned)' : 'Planted on'}><input type="date" value={d.planted_on} onChange={e => set({ planted_on: e.target.value })} /></Field>
      <Field label="How it starts here"><select value={d.method} onChange={e => set({ method: e.target.value as Method })}>
        {canStart(crop, 'seed') && <option value="seed">Sown as seed in the bed</option>}
        {canStart(crop, 'plant') && <option value="plant">{crop.nursery != null || lasting(crop) || crop.key === 'other' ? 'Planted out as a young plant' : 'Planted (bulb, tuber or runner)'}</option>}
      </select></Field>
      <Field label="Days to harvest on the packet" hint="Optional. Replaces the typical figure for the crop.">
        <input type="number" inputMode="numeric" min={1} max={730} value={d.packet} onChange={e => set({ packet: e.target.value })} /></Field>
    </div>
    <Field label="Notes"><textarea rows={2} value={d.notes} onChange={e => set({ notes: e.target.value })} /></Field>
  </>
}

export function PlantForm({ bed, spots, store, crop: chosen, onClose, onSaved }: {
  bed: MeasuredBed; spots: Spot[]; store: GardenStore; crop?: string | null; onClose: () => void; onSaved: () => void
}) {
  const [d, setD] = useState<Draft>({ crop: chosen ?? '', variety: '', method: chosen ? cropOf(chosen).from : 'plant', planted_on: today(), packet: '', notes: '' })
  const [find, setFind] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const set = (patch: Partial<Draft>) => { setD(x => ({ ...x, ...patch })); setError(null) }
  const saved = (c: Crop) => store.picks.includes(c.key)
  const list = [...CROPS.filter(saved), ...CROPS.filter(c => !saved(c)), OTHER]
    .filter(c => c === OTHER || (!c.noBed && `${c.name} ${c.fr}`.toLowerCase().includes(find.trim().toLowerCase())))

  const crop = cropOf(d.crop)
  const use = useMemo(() => spreadOut(spots, crop), [spots, crop])
  const inBed = store.plants.filter(p => p.bed_id === bed.id)
  const close = d.crop ? crowding(use, crop, inBed.filter(p => !p.finished_on)) : []
  const names = (l: Plant[]) => [...new Set(l.map(plantName))].join(', ')
  const before = crop.family === 'Other' ? [] : inBed.filter(p => p.finished_on && cropOf(p.crop).family === crop.family && Number(d.planted_on.slice(0, 4)) - Number(p.finished_on.slice(0, 4)) <= 3)
  const f = d.crop && d.planted_on ? forecast({ ...draftRow(d) }, store.settings) : null
  const long = { day: 'numeric', month: 'short', year: 'numeric' } as const

  const windowText = (c: Crop) => {
    const w = nextWindow(c, c.from, null, store.settings, today())
    return w ? `${fmt(w.from)} to ${fmt(w.to)}` : 'Under cover'
  }

  const save = async () => {
    const bad = draftError(d)
    if (bad) return setError(bad)
    setSaving(true)
    const err = await store.addPlants(use.map(s => ({ ...draftRow(d), bed_id: bed.id, col: s.col, row: s.row, finished_on: null })))
    setSaving(false)
    if (err) setError(err); else onSaved()
  }

  return (
    <Modal title={d.crop ? `Plant in ${bed.name}` : 'What are you planting?'} onClose={onClose} footer={d.crop ? <>
      <button className="btn ghost" onClick={() => set({ crop: '' })}>Back</button><span style={{ flex: 1 }} />
      <button className="btn primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : `Plant ${use.length * perSpot(crop)}`}</button></> : undefined}>
      {!d.crop ? <>
        <p className="muted small">{store.picks.length > 0 && 'Your saved plants come first. '}Dates show when each one can go outside in zone {store.settings.zone}.</p>
        <input className="search" placeholder="Find a crop" aria-label="Find a crop" value={find} onChange={e => setFind(e.target.value)} />
        <div className="crop-pick">{list.map(c => (
          <button key={c.key} className={saved(c) ? 'saved' : ''} onClick={() => set({ crop: c.key, method: c.from })}><CropIcon crop={c} size={34} /><span>{c.name}</span>{c !== OTHER && <small>{windowText(c)}</small>}</button>))}</div>
      </> : <div className="form">
        <div className="crop-head"><CropIcon crop={crop} size={40} /><div><strong>{crop.name}</strong>
          <div className="muted small">{perSpot(crop) > 1 ? `${perSpot(crop)} plants to a square, ${crop.spacing} cm apart` : `${crop.spacing} cm apart`}</div></div></div>
        {use.length < spots.length && <p className="notice small">This needs {crop.spacing} cm between plants, so it will use {use.length} of your {spots.length} squares.</p>}
        <PlantFields d={d} set={set} settings={store.settings} />
        {f && <div className="notice"><strong>{f.from && f.to ? `First harvest about ${fmt(f.from, long)} to ${fmt(f.to, long)}` : 'Not expected to reach harvest'}</strong>
          {f.warnings.map(w => <p key={w} className="small warn">{w}</p>)}
          {!f.warnings.length && d.crop !== 'other' && !inWindow(crop, draftRow(d), store.settings) && <p className="small warn">Outside the best dates for zone {store.settings.zone}.</p>}
          {close.length > 0 && <p className="small warn">Close to {names(close)}, so they may crowd each other.</p>}
          {before.length > 0 && <p className="small warn">{names(before)} from the same family ({crop.family.toLowerCase()}) grew in this bed recently. Another bed lowers the risk of disease.</p>}
        </div>}
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>}
    </Modal>
  )
}
