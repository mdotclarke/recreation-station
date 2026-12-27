import { useState } from 'react'
import { Field, Modal } from '../components/ui'
import { fmt, MONTHS, today } from '../lib/dates'
import { GARDEN, HEIGHTS, PLACE } from './suggested'
import type { Bed } from '../lib/types'
import { cropOf } from './plants'
import { PlantPic } from './PlantPic'
import { Choice } from './controls'
import { forecast, nextWindow } from './forecast'
import { isMeasured, roomFor, settingsFor, type GardenStore } from './types'
import { ZONES, zoneOf } from './zones'

const num = (s: string) => Number(s.replace(',', '.'))

export function BedEditor({ bed, store, onClose, onSaved }: { bed: Bed | null; store: GardenStore; onClose: () => void; onSaved: (id: string | null) => void }) {
  const [d, setD] = useState({
    name: bed?.name ?? '', length: bed?.length_m ? String(bed.length_m) : '', width: bed?.width_m ? String(bed.width_m) : '1.2',
    rotated: bed?.rotated ?? false, shape: bed?.shape ?? 'rect', edging: bed?.edging ?? 'wood', location: bed?.location ?? '', notes: bed?.notes ?? '',
  })
  const [error, setError] = useState<string | null>(null)
  const [removing, setRemoving] = useState(false)
  const set = (patch: Partial<typeof d>) => { setD(x => ({ ...x, ...patch })); setError(null) }
  const living = bed ? store.plants.filter(p => p.bed_id === bed.id && !p.finished_on) : []

  const save = async () => {
    const length_m = num(d.length), width_m = num(d.width)
    if (!d.name.trim()) return setError('Give the bed a name.')
    if (!(length_m >= 0.3 && length_m <= 50)) return setError('Length should be between 0.3 and 50 metres.')
    if (!(width_m >= 0.3 && width_m <= 50)) return setError('Width should be between 0.3 and 50 metres.')
    const lost = living.filter(p => { const r = roomFor([p]); return r.length > length_m + 0.05 || r.width > width_m + 0.05 }).length
    if (lost) return setError(`${lost} ${lost === 1 ? 'plant' : 'plants'} would fall outside the bed. Move or clear them first.`)
    const row = { name: d.name.trim(), length_m, width_m, rotated: d.rotated, shape: d.shape, edging: d.edging, location: d.location.trim() || null, notes: d.notes.trim() || null }
    // A bed drawn for the first time goes below the others on the plan.
    const placed = store.beds.filter(isMeasured).map(b => b.y_m + (b.rotated ? b.length_m : b.width_m))
    const pos = bed && isMeasured(bed) ? {} : { x_m: 0.5, y_m: placed.length ? Math.ceil((Math.max(...placed) + 0.6) * 2) / 2 : 0.5 }
    const err = bed ? await store.updateBed(bed.id, { ...row, ...pos })
      : await store.addBed({ ...row, x_m: 0.5, y_m: 0.5, ...pos, size: null, sort: Math.max(0, ...store.beds.map(b => b.sort)) + 1 })
    if (err) return setError(err)
    onSaved(bed?.id ?? null); onClose()
  }
  const remove = async () => {
    const err = await store.removeBed(bed!.id)
    if (err) setError(err); else onClose()
  }
  return (
    <Modal title={bed ? bed.name : 'New bed'} onClose={onClose} footer={removing ? <>
      <span className="small" style={{ flex: 1 }}>Delete this bed{living.length > 0 && ` and its ${living.length} plantings`}?</span>
      <button className="btn ghost" onClick={() => setRemoving(false)}>Keep</button><button className="btn danger" onClick={remove}>Delete</button></> : <>
      {bed && <button className="btn danger ghost" onClick={() => setRemoving(true)}>Delete</button>}<span style={{ flex: 1 }} />
      <button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Save</button></>}>
      <div className="form">
        <Field label="Name"><input value={d.name} onChange={e => set({ name: e.target.value })} placeholder="e.g. Top terrace 1" /></Field>
        <div className="grid2 keep">
          <Field label="Length (m)"><input inputMode="decimal" value={d.length} onChange={e => set({ length: e.target.value })} placeholder="e.g. 10" /></Field>
          <Field label="Width (m)"><input inputMode="decimal" value={d.width} onChange={e => set({ width: e.target.value })} /></Field>
        </div>
        <Choice label="Shape" value={d.shape} options={[['rect', 'Straight'], ['round', 'Round']]} onChange={shape => set({ shape })} />
        <Choice label="Edging" value={d.edging} options={[['wood', 'Wood'], ['stone', 'Stone'], ['none', 'None']]} onChange={edging => set({ edging })} />
        <label className="checkbox"><input type="checkbox" checked={d.rotated} onChange={e => set({ rotated: e.target.checked })} /> Runs up and down on the garden plan</label>
        <Field label="Where"><input value={d.location} onChange={e => set({ location: e.target.value })} /></Field>
        <Field label="Notes"><textarea rows={2} value={d.notes} onChange={e => set({ notes: e.target.value })} placeholder="Soil, sun, water" /></Field>
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>
    </Modal>
  )
}

function DayMonth({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [m, day] = value.split('-')
  const days = new Date(2001, Number(m), 0).getDate()
  const pad = (n: number) => String(n).padStart(2, '0')
  return <div className="field"><span>{label}</span><div className="row-gap">
    <select aria-label={`${label}, day`} value={Number(day)} onChange={e => onChange(`${m}-${pad(Number(e.target.value))}`)}>{Array.from({ length: days }, (_, i) => <option key={i}>{i + 1}</option>)}</select>
    <select aria-label={`${label}, month`} value={m} onChange={e => onChange(`${e.target.value}-${pad(Math.min(Number(day), 28))}`)}>{MONTHS.map((n, i) => <option key={n} value={pad(i + 1)}>{n}</option>)}</select>
  </div></div>
}

export function SettingsEditor({ store, canEdit, onClose }: { store: GardenStore; canEdit: boolean; onClose: () => void }) {
  const [s, setS] = useState(store.settings)
  const [error, setError] = useState<string | null>(null)
  const zone = zoneOf(s.zone), now = today()
  const custom = s.last_frost !== zone.last_frost || s.first_frost !== zone.first_frost
  const save = async () => { const err = await store.saveSettings({ ...store.settings, zone: s.zone, last_frost: s.last_frost, first_frost: s.first_frost }); if (err) setError(err); else onClose() }
  const examples = ['tomato', 'squash', 'carrot'].map(cropOf).map(crop => {
    const w = nextWindow(crop, crop.from, null, s, now)
    const planted_on = w && (w.from > now ? w.from : now)
    return { crop, planted_on, f: planted_on ? forecast({ crop: crop.key, method: crop.from, planted_on, packet_days: null }, s) : null }
  })
  return (
    <Modal title="Growing zone" onClose={onClose} footer={canEdit ? <><span style={{ flex: 1 }} /><button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Save</button></> : undefined}>
      <fieldset className="form" disabled={!canEdit}>
        <div className="zones" role="group" aria-label="Hardiness zone">{ZONES.map(z =>
          <button key={z.id} type="button" className={z.id === s.zone ? 'on' : ''} aria-pressed={z.id === s.zone} onClick={() => setS(settingsFor(z.id))}>{z.id}</button>)}</div>
        <div><strong className="small">How high is the garden in {PLACE.name}?</strong><div className="toggles heights">{HEIGHTS.map(h =>
          <button key={h.zone} type="button" className={`toggle ${h.zone === s.zone ? 'on' : ''}`} aria-pressed={h.zone === s.zone} onClick={() => setS(settingsFor(h.zone))}>{h.label}</button>)}</div>
          <p className="muted small">{GARDEN.name} is at about 375 m and the village at 550 m. {GARDEN.name} lies on a valley floor, where cold air settles, so frosts can come later in spring than the height suggests.</p></div>
        <div><strong>{zone.place}</strong><div className="muted small">Coldest winter nights of {zone.coldest}</div></div>
        <div className="notice"><ul className="plain zone-eg">{examples.map(({ crop, planted_on, f }) => <li key={crop.key}><PlantPic crop={crop} size={34} />
          <span><strong>{crop.name}</strong> <span className="small">{planted_on ? <>{crop.from === 'seed' ? 'sow' : 'plant'} outside from {fmt(planted_on)}{f?.from && `, harvest from ${fmt(f.from)}`}</> : 'too cold outside, needs cover'}</span></span></li>)}</ul></div>
        <DayMonth label="Average last spring frost" value={s.last_frost} onChange={v => setS({ ...s, last_frost: v })} />
        <DayMonth label="Average first autumn frost" value={s.first_frost} onChange={v => setS({ ...s, first_frost: v })} />
        <p className="muted small">{custom ? 'You\'ve set your own frost dates. Choosing a zone again puts its usual dates back.' : 'Changing the zone fills in its usual frost dates. If you know the real ones for the garden, set them here.'} Zones are matched to the Ardèche, so the same number in another country can behave differently.</p>
        {error && <p className="form-error" role="alert">{error}</p>}
      </fieldset>
    </Modal>
  )
}
