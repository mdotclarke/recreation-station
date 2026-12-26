import { useState } from 'react'
import { Field, Modal } from '../components/ui'
import { MONTHS } from '../lib/dates'
import type { Bed } from '../lib/types'
import { gridOf, isMeasured, type GardenStore } from './types'

const num = (s: string) => Number(s.replace(',', '.'))

export function BedEditor({ bed, store, onClose, onSaved }: { bed: Bed | null; store: GardenStore; onClose: () => void; onSaved: (id: string | null) => void }) {
  const [d, setD] = useState({
    name: bed?.name ?? '', length: bed?.length_m ? String(bed.length_m) : '', width: bed?.width_m ? String(bed.width_m) : '1.2',
    rotated: bed?.rotated ?? false, location: bed?.location ?? '', notes: bed?.notes ?? '',
  })
  const [error, setError] = useState<string | null>(null)
  const [removing, setRemoving] = useState(false)
  const set = (patch: Partial<typeof d>) => { setD(x => ({ ...x, ...patch })); setError(null) }
  const living = bed ? store.plants.filter(p => p.bed_id === bed.id && !p.finished_on) : []

  const save = async () => {
    const length_m = num(d.length), width_m = num(d.width)
    if (!d.name.trim()) return setError('Give the bed a name.')
    if (!(length_m >= 0.3 && length_m <= 50)) return setError('Length should be between 0.3 and 50 metres.')
    if (!(width_m >= 0.3 && width_m <= 6)) return setError('Width should be between 0.3 and 6 metres.')
    const g = gridOf({ length_m, width_m })
    const lost = living.filter(p => p.col >= g.cols || p.row >= g.rows).length
    if (lost) return setError(`${lost} planted ${lost === 1 ? 'square' : 'squares'} would fall outside the bed. Move or clear them first.`)
    const row = { name: d.name.trim(), length_m, width_m, rotated: d.rotated, location: d.location.trim() || null, notes: d.notes.trim() || null }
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
      <span className="small" style={{ flex: 1 }}>Delete this bed{living.length > 0 && ` and its ${living.length} planted squares`}?</span>
      <button className="btn ghost" onClick={() => setRemoving(false)}>Keep</button><button className="btn danger" onClick={remove}>Delete</button></> : <>
      {bed && <button className="btn danger ghost" onClick={() => setRemoving(true)}>Delete</button>}<span style={{ flex: 1 }} />
      <button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Save</button></>}>
      <div className="form">
        <Field label="Name"><input value={d.name} onChange={e => set({ name: e.target.value })} placeholder="e.g. Top terrace 1" /></Field>
        <div className="grid2 keep">
          <Field label="Length (m)"><input inputMode="decimal" value={d.length} onChange={e => set({ length: e.target.value })} placeholder="e.g. 10" /></Field>
          <Field label="Width (m)"><input inputMode="decimal" value={d.width} onChange={e => set({ width: e.target.value })} /></Field>
        </div>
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
  const [s, setS] = useState({ ...store.settings, altitude: String(store.settings.altitude_m) })
  const [error, setError] = useState<string | null>(null)
  const save = async () => {
    const altitude_m = Math.round(Number(s.altitude))
    if (!s.altitude || !(altitude_m >= 0 && altitude_m <= 2500)) return setError('Altitude should be between 0 and 2500 metres.')
    const err = await store.saveSettings({ altitude_m, last_frost: s.last_frost, first_frost: s.first_frost })
    if (err) setError(err); else onClose()
  }
  return (
    <Modal title="Garden climate" onClose={onClose} footer={canEdit ? <><span style={{ flex: 1 }} /><button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Save</button></> : undefined}>
      <fieldset className="form" disabled={!canEdit}>
        <p className="muted small">These drive the harvest forecasts and frost warnings. They start as estimates for an Ardèche mountain valley, so ask neighbours or Justin for the real frost dates.</p>
        <Field label="Altitude (m)" hint="Higher gardens are cooler, so crops take longer."><input inputMode="numeric" value={s.altitude} onChange={e => { setS({ ...s, altitude: e.target.value }); setError(null) }} /></Field>
        <DayMonth label="Average last spring frost" value={s.last_frost} onChange={v => setS({ ...s, last_frost: v })} />
        <DayMonth label="Average first autumn frost" value={s.first_frost} onChange={v => setS({ ...s, first_frost: v })} />
        {error && <p className="form-error" role="alert">{error}</p>}
      </fieldset>
    </Modal>
  )
}
