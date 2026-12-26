import { useMemo, useRef, useState } from 'react'
import type { Bed } from '../lib/types'
import { fmt, MONTHS } from '../lib/dates'
import { BedView } from './BedView'
import { Stepper } from './controls'
import { BedEditor, SettingsEditor } from './editors'
import { fitBeds, LAYOUTS, nextName, plotOf, type Fitted, type LayoutId } from './gardenLayouts'
import { GardenPlan } from './GardenPlan'
import { LayoutPicker } from './LayoutPicker'
import { PlantPic } from './PlantPic'
import { cropOf } from './plants'
import { looksOn } from './svg'
import { footprint, isMeasured, roomFor, type GardenStore, type Plant } from './types'
import { batchesOf, type GardenYear } from './year'

export function GardenPlanner({ store, year, canEdit, planting, onPlanting, bedId, onBed, openPlant, onOpenPlant }: {
  store: GardenStore; year: GardenYear; canEdit: boolean
  /** A plant chosen on another page, waiting for its place. */
  planting: string | null; onPlanting: (key: string | null) => void
  bedId: string | null; onBed: (id: string) => void; openPlant: string | null; onOpenPlant: (id: string | null) => void
}) {
  const [editBed, setEditBed] = useState<Bed | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [mode, setMode] = useState<'view' | 'edit' | 'layout'>('view')
  const [trial, setTrial] = useState<{ id: LayoutId; fitted: Fitted } | null>(null)
  const [space, setSpace] = useState<{ w: number; h: number } | null>(null)
  const [undo, setUndo] = useState<{ beds: Bed[]; plants: Plant[] } | null>(null)
  const [error, setError] = useState<string | null>(null)
  /** Months ahead to look at, or null for everything that is planted or planned. */
  const [ahead, setAhead] = useState<number | null>(null)
  const below = useRef<HTMLDivElement>(null)
  const { beds, plants, settings } = store
  const plot = space ?? plotOf(settings, beds)
  const measured = beds.filter(isMeasured), unmeasured = beds.filter(b => !isMeasured(b))
  const shown = trial ? trial.fitted.beds.filter(isMeasured) : measured
  const bed = measured.find(b => b.id === bedId) ?? measured[0]
  const [y, m] = year.start.split('-').map(Number)
  const date = ahead === null ? year.now : ahead === 0 ? year.now : `${y + Math.floor((m - 1 + ahead) / 12)}-${String((m - 1 + ahead) % 12 + 1).padStart(2, '0')}-15`
  const looks = useMemo(() => looksOn(ahead ? batchesOf(plants, settings, date) : year.batches, date, ahead === null), [ahead, plants, settings, date, year])

  /** Every change to the plan can be taken back once. */
  const arrange = async (next: Bed[], remove: string[] = [], moved: Plant[] = []) => {
    const before = { beds, plants: plants.filter(p => moved.some(q => q.id === p.id)) }
    const err = await store.arrangeBeds(next, remove, moved)
    setError(err)
    if (!err) setUndo(before)
    return !err
  }
  const change = (id: string, patch: Partial<Bed>) => { const b = beds.find(x => x.id === id); if (b) arrange([{ ...b, ...patch }]) }
  const takeBack = async () => {
    if (!undo) return
    // Plants removed since stay removed, and a new bed that has been planted stays.
    const back = undo.plants.filter(p => plants.some(q => q.id === p.id))
    const gone = beds.filter(b => !undo.beds.some(u => u.id === b.id) && !plants.some(p => p.bed_id === b.id && !back.some(q => q.id === p.id))).map(b => b.id)
    const err = await store.arrangeBeds(undo.beds, gone, back)
    setError(err)
    if (!err) setUndo(null)
  }
  /** Puts a new bed in the first gap that takes it with a path around it. */
  const addBed = async (like?: Bed) => {
    const size = { length_m: like?.length_m ?? 2.4, width_m: like?.width_m ?? 1.2, rotated: like?.rotated ?? false }, f = footprint(size)
    let at = { x: Math.max(0, Math.min(0.4, plot.w - f.w)), y: Math.max(0, Math.min(0.4, plot.h - f.h)) }
    search: for (let py = 0.4; py + f.h <= plot.h + 0.01; py += 0.2) for (let x = 0.4; x + f.w <= plot.w + 0.01; x += 0.2)
      if (measured.every(b => { const g = footprint(b); return x >= b.x_m + g.w + 0.4 || x + f.w + 0.4 <= b.x_m || py >= b.y_m + g.h + 0.4 || py + f.h + 0.4 <= b.y_m })) { at = { x, y: py }; break search }
    const id = crypto.randomUUID(), r = (n: number) => Math.round(n * 10) / 10
    const ok = await arrange([{ id, name: nextName(beds), location: null, size: null, notes: null, sort: Math.max(0, ...beds.map(b => b.sort)) + 1, ...size, x_m: r(at.x), y_m: r(at.y), shape: like?.shape ?? 'rect', edging: like?.edging ?? 'wood' }])
    if (ok) { onBed(id); setMode('edit') }
  }
  const choose = (id: string) => {
    onBed(id); onOpenPlant(null)
    if (mode === 'view') setTimeout(() => below.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 30)
  }
  const keepSpace = async () => {
    if (!space) return true
    const err = await store.saveSettings({ ...settings, plot_w: space.w, plot_h: space.h })
    setError(err); return !err
  }
  const closeLayout = async (keep: boolean) => {
    if (keep || !trial) { if (!await keepSpace()) return }
    if (keep && trial && !await arrange(trial.fitted.beds, trial.fitted.remove, trial.fitted.moved)) return
    setTrial(null); setSpace(null); setMode('view')
  }

  if (store.error) return <section className="card"><h3>Bed planner</h3>
    <p className="muted">The planner's tables aren't in the database yet. Run <code>supabase/garden-planner.sql</code> (see SETUP.md), then reload.</p>
    <p className="muted small">{store.error}</p></section>

  const homeless = trial?.fitted.homeless ?? 0, moved = trial?.fitted.moved.filter(p => !p.finished_on).length ?? 0
  const tried = trial ? looks.map(l => ({ ...l, plant: trial.fitted.moved.find(p => p.id === l.plant.id) ?? l.plant })) : looks
  const f = bed && footprint(bed)
  const outside = measured.filter(b => { const g = footprint(b); return b.x_m + g.w > plot.w + 0.05 || b.y_m + g.h > plot.h + 0.05 })
  return <>
    {planting && <div className="notice planting"><PlantPic crop={cropOf(planting)} size={36} /><span>{bed ? <>Placing <strong>{cropOf(planting).name.toLowerCase()}</strong> in {bed.name}. Tap another bed to use that one.</> : 'Add a bed first, then place your plant.'}</span>
      <button className="btn small" onClick={() => onPlanting(null)}>Cancel</button></div>}
    <section className="card plan-card">
      <div className="card-head"><div><h2>Garden plan</h2><span className="muted small">{measured.length} {measured.length === 1 ? 'bed' : 'beds'} in {plot.w} × {plot.h} m</span></div>
        <div className="row-gap">
          <button className="btn small" onClick={() => setSettingsOpen(true)}>Zone {settings.zone}</button>
          {canEdit && mode === 'view' && <><button className="btn small" onClick={() => setMode('layout')}>Choose a layout</button>
            {measured.length > 0 && <button className="btn small" onClick={() => setMode('edit')}>Edit beds</button>}</>}
          {canEdit && mode !== 'layout' && <button className="btn small primary" onClick={() => addBed()}>Add bed</button>}
          {mode === 'edit' && <button className="btn small primary" onClick={() => setMode('view')}>Done</button>}
        </div></div>
      {mode === 'layout' && <LayoutPicker plot={plot} chosen={trial?.id ?? null} onPlot={(w, h) => setSpace({ w, h })}
        onChoose={(id, slots) => setTrial({ id, fitted: fitBeds(slots, beds, plants) })} onKeep={() => closeLayout(true)} onCancel={() => { if (trial) { setTrial(null); setSpace(null); setMode('view') } else closeLayout(false) }}
        problem={homeless ? `There's no room for ${homeless} of your plantings in this layout. Try wider beds, a bigger space or another layout.` : null}
        summary={trial && !homeless ? `${LAYOUTS.find(l => l.id === trial.id)!.name}. ${!plants.some(p => !p.finished_on) ? 'You can undo it afterwards.' : moved ? 'All your plants fit, and some move to a new spot.' : 'All your plants stay where they are in their beds.'}` : null} />}
      {mode === 'view' && measured.length > 0 && <div className="month-row" role="group" aria-label="See the garden in">
        <button className={ahead === null ? 'on' : ''} aria-pressed={ahead === null} onClick={() => setAhead(null)}>All plans</button>
        {year.months.map((mo, i) => <button key={i} className={ahead === i ? 'on' : ''} aria-pressed={ahead === i} onClick={() => setAhead(i)}>{i === 0 ? 'Now' : MONTHS[mo]}</button>)}</div>}

      <GardenPlan plot={plot} beds={shown} looks={tried} selected={trial ? undefined : bed?.id} onSelect={choose} editing={mode === 'edit'} onChange={change}
        room={id => roomFor(plants.filter(p => p.bed_id === id))} />

      {mode === 'edit' && bed && f && <div className="edit-bar">
        <strong>{bed.name}</strong>
        <div className="steppers">
          <Stepper label="Length" value={bed.length_m} min={Math.ceil(roomFor(plants.filter(p => p.bed_id === bed.id)).length * 10) / 10} max={50} step={0.1} onChange={length_m => change(bed.id, { length_m })} />
          <Stepper label="Width" value={bed.width_m} min={Math.ceil(roomFor(plants.filter(p => p.bed_id === bed.id)).width * 10) / 10} max={50} step={0.1} onChange={width_m => change(bed.id, { width_m })} />
        </div>
        <div className="toggles">
          <button className="btn small" onClick={() => change(bed.id, { rotated: !bed.rotated, x_m: Math.max(0, Math.min(bed.x_m, plot.w - f.h)), y_m: Math.max(0, Math.min(bed.y_m, plot.h - f.w)) })}>Turn</button>
          <button className="btn small" onClick={() => change(bed.id, { shape: bed.shape === 'round' ? 'rect' : 'round' })}>{bed.shape === 'round' ? 'Make straight' : 'Make round'}</button>
          <button className="btn small" onClick={() => addBed(bed)}>Copy</button>
          <button className="btn small" onClick={() => setEditBed(bed)}>Name and details</button></div>
        <p className="muted small">Drag a bed to move it, or its corner to resize it. It lines up with its neighbours.</p></div>}
      {mode === 'view' && !measured.length && <div className="empty">No beds yet. Choose a layout for the whole space, or add one bed at a time.</div>}
      {mode === 'view' && ahead !== null && ahead > 0 && !looks.length && <p className="muted small">Nothing in the ground in {MONTHS[year.months[ahead]]} yet.</p>}
      {mode !== 'layout' && outside.length > 0 && <p className="small warn">{outside.map(b => b.name).join(', ')} {outside.length === 1 ? 'sticks' : 'stick'} out of the growing space.</p>}
      {undo && mode !== 'layout' && <div className="undo small"><span>Plan saved.</span><button className="link-btn" onClick={takeBack}>Undo the last change</button></div>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {unmeasured.length > 0 && <p className="small muted unmeasured">Not measured yet: {unmeasured.map(b =>
        canEdit ? <button key={b.id} className="btn small" onClick={() => setEditBed(b)}>{b.name}</button> : <span key={b.id}> {b.name}</span>)}</p>}
    </section>

    <div ref={below} className="below">{bed && mode !== 'layout' && <BedView key={bed.id} bed={bed} store={store} year={year} looks={looks.filter(l => l.plant.bed_id === bed.id)} canEdit={canEdit} onEditBed={() => setEditBed(bed)}
      openId={openPlant} onOpen={onOpenPlant} crop={planting} onChosen={onPlanting} />}</div>
    {ahead !== null && ahead > 0 && <p className="muted small">Showing the beds around {fmt(date, { day: 'numeric', month: 'long', year: 'numeric' })}.</p>}

    {editBed && <BedEditor bed={editBed} store={store} onClose={() => setEditBed(null)} onSaved={id => id && choose(id)} />}
    {settingsOpen && <SettingsEditor store={store} canEdit={canEdit} onClose={() => setSettingsOpen(false)} />}
  </>
}
