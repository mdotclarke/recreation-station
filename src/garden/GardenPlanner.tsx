import { useMemo, useState } from 'react'
import type { Bed } from '../lib/types'
import { fmt, MONTHS } from '../lib/dates'
import { BedView, type Dropped } from './BedView'
import { monthAt } from './care'
import { PlantSheet } from './Catalogue'
import { Stepper } from './controls'
import { FEATURES, featureName } from './FeatureShape'
import { BedEditor, SettingsEditor } from './editors'
import { fitBeds, LAYOUTS, nextName, plotOf, type Fitted, type LayoutId } from './gardenLayouts'
import { GardenPlan } from './GardenPlan'
import { LayoutPicker } from './LayoutPicker'
import { harvestMonths, type Window } from './forecast'
import { PlantPic } from './PlantPic'
import { PlantTray, type Carried } from './PlantTray'
import { YIELD } from './menu/yields'
import { CROPS, cropOf } from './plants'
import { looksOn } from './svg'
import { GARDEN } from './suggested'
import { bedSun, inHills, raysOn, shady, sunAt } from './sun'
import { footprint, isMeasured, roomFor, type Feature, type FeatureKind, type GardenStore, type Plant } from './types'
import { batchesOf, plantName, type GardenYear } from './year'

const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']

export function GardenPlanner({ store, year, canEdit, planting, onPlanting, bedId, onBed, openPlant, onOpenPlant, onForage, onDish }: {
  store: GardenStore; year: GardenYear; canEdit: boolean
  /** A plant chosen on another page, waiting for its place. */
  planting: string | null; onPlanting: (key: string | null) => void
  bedId: string | null; onBed: (id: string) => void; openPlant: string | null; onOpenPlant: (id: string | null) => void; onForage: (key: string) => void; onDish: (id: string) => void
}) {
  const { beds, plants, settings, features } = store
  const [editBed, setEditBed] = useState<Bed | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [mode, setMode] = useState<'view' | 'edit' | 'layout'>('view')
  const [trial, setTrial] = useState<{ id: LayoutId; fitted: Fitted } | null>(null)
  const [space, setSpace] = useState<{ w: number; h: number } | null>(null)
  const [undo, setUndo] = useState<{ beds: Bed[]; plants: Plant[] } | { feature: Feature | null; id: string } | null>(null)
  const [featureId, setFeatureId] = useState<string | null>(null)
  const [shade, setShade] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** Months ahead to look at, or null for everything that is planted or planned. */
  const [ahead, setAhead] = useState<number | null>(null)
  const [carried, setCarried] = useState<Carried & { over: string | null } | null>(null)
  /** The planting season of the open set, if it has one. */
  const [span, setSpan] = useState<Window | null>(null)
  const [dropped, setDropped] = useState<Dropped | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [drafting, setDrafting] = useState(false)
  const [hint, setHint] = useState<string | null>(null)
  /** Is one bed open, in the place of the whole garden? */
  const [close, setClose] = useState(() => !!openPlant || (!!planting && beds.filter(isMeasured).length === 1))
  const plot = space ?? plotOf(settings, beds)
  const measured = beds.filter(isMeasured), unmeasured = beds.filter(b => !isMeasured(b))
  const shown = trial ? trial.fitted.beds.filter(isMeasured) : measured
  const bed = measured.find(b => b.id === bedId) ?? measured[0]
  const [y, m] = year.start.split('-').map(Number)
  const date = ahead === null ? year.now : ahead === 0 ? year.now : `${y + Math.floor((m - 1 + ahead) / 12)}-${String((m - 1 + ahead) % 12 + 1).padStart(2, '0')}-15`
  const within = useMemo(() => ahead === null ? null : monthAt(year.start, ahead), [ahead, year.start])
  const shadeFor = useMemo(() => ({ date, settings }), [date, settings])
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
    if ('id' in undo) { const err = undo.feature ? await store.saveFeature(undo.feature) : await store.removeFeature(undo.id); setError(err); if (!err) setUndo(null); return }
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
  const feature = features.find(f => f.id === featureId)
  const keepFeature = async (f: Feature | null, id: string) => {
    const before = features.find(x => x.id === id) ?? null, err = f ? await store.saveFeature(f) : await store.removeFeature(id)
    setError(err)
    if (!err) setUndo({ feature: before, id })
    return !err
  }
  const changeFeature = (id: string, patch: Partial<Feature>) => { const f = features.find(x => x.id === id); if (f) keepFeature({ ...f, ...patch }, id) }
  /** Puts something new in the first clear spot, or the middle when there is none. */
  const addFeature = async (kind: FeatureKind) => {
    const k = FEATURES[kind], w = Math.min(k.w, plot.w), h = Math.min(k.h, plot.h), r = (n: number) => Math.round(n * 10) / 10
    const taken = [...measured.map(b => { const g = footprint(b); return { x: b.x_m, y: b.y_m, ...g } }), ...features.map(f => ({ x: f.x_m, y: f.y_m, w: f.w_m, h: f.h_m }))]
    let at = { x: (plot.w - w) / 2, y: (plot.h - h) / 2 }
    search: for (let y = 0; y + h <= plot.h + 0.01; y += 0.2) for (let x = 0; x + w <= plot.w + 0.01; x += 0.2)
      if (taken.every(t => x >= t.x + t.w + 0.1 || x + w + 0.1 <= t.x || y >= t.y + t.h + 0.1 || y + h + 0.1 <= t.y)) { at = { x, y }; break search }
    const id = crypto.randomUUID()
    if (await keepFeature({ id, kind, name: null, x_m: r(at.x), y_m: r(at.y), w_m: w, h_m: h, tall_m: k.tall }, id)) setFeatureId(id)
  }
  const choose = (id: string) => {
    setFeatureId(null); onBed(id); onOpenPlant(null); setHint(null)
    if (mode === 'view') setClose(true)
  }
  const pick = (key: string) => {
    setHint(null); onPlanting(key)
    if (measured.length === 1) { onBed(measured[0].id); setClose(true) }
  }
  /** The bed under a point on the screen. */
  const bedAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest('[data-bed]')?.getAttribute('data-bed') ?? null
  const drop = (c: Carried) => {
    const id = bedAt(c.x, c.y)
    if (!id) { setHint(measured.length ? 'Let go of the plant over a bed to put it there.' : 'Add a bed first, then drag a plant onto it.'); return }
    setHint(null)
    // On an open bed the plant goes right where it lands. On the whole garden it fills the free part of that bed.
    if (close) setDropped({ ...c, n: (dropped?.n ?? 0) + 1 })
    else { setDropped(null); onBed(id); onPlanting(c.key); setClose(true) }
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
  const casts = shady(features).length > 0, lit = casts || inHills(settings)
  const inWay = measured.flatMap(b => { const g = footprint(b); return features.filter(f => f.x_m + 0.05 < b.x_m + g.w && f.x_m + f.w_m > b.x_m + 0.05 && f.y_m + 0.05 < b.y_m + g.h && f.y_m + f.h_m > b.y_m + 0.05 && f.kind !== 'tree').map(f => `${b.name} and the ${featureName(f).toLowerCase()}`) })
  return <>
    <div className={`bench ${canEdit && mode === 'view' ? '' : 'solo'}`}>
    {canEdit && mode === 'view' && <PlantTray store={store} year={year} bed={close && bed ? plants.filter(p => p.bed_id === bed.id && !p.finished_on).map(p => p.crop) : null} within={within} held={planting}
      folded={drafting} onSpan={setSpan} onPick={pick} onCarry={c => setCarried(c && { ...c, over: bedAt(c.x, c.y) })} onDrop={drop} onInfo={setInfo} />}
    <div className="bench-main">
    {planting && !(close && bed) && <div className="notice planting"><PlantPic crop={cropOf(planting)} size={36} /><span>{measured.length ? <>Now tap the bed for your <strong>{cropOf(planting).name.toLowerCase()}</strong>.</> : 'Add a bed first, then place your plant.'}</span>
      <button className="btn small" onClick={() => onPlanting(null)}>Cancel</button></div>}
    {hint && <p className="notice small" role="status">{hint}</p>}
    {close && bed && mode === 'view' ? <BedView onDish={onDish} key={bed.id} bed={bed} store={store} year={year} sun={lit ? { today: bedSun(bed, features, settings, year.now), june: bedSun(bed, features, settings, `${y}-06-21`), december: bedSun(bed, features, settings, `${y}-12-21`) } : null} looks={looks.filter(l => l.plant.bed_id === bed.id)} canEdit={canEdit} onEditBed={() => setEditBed(bed)}
      openId={openPlant} onOpen={onOpenPlant} crop={planting} onChosen={onPlanting} dropped={dropped} within={within ?? span} onDrafting={setDrafting} nav={<div className="bed-nav"><button className="btn small" onClick={() => { setClose(false); setDropped(null); onPlanting(null); onOpenPlant(null) }}>← Whole garden</button>
        {measured.length > 1 && <div className="bed-tabs" role="group" aria-label="Beds">{measured.map(b => <button key={b.id} className={b.id === bed.id ? 'on' : ''} aria-pressed={b.id === bed.id} onClick={() => { setDropped(null); onPlanting(null); choose(b.id) }}>{b.name}</button>)}</div>}</div>} /> :
    <section className="card plan-card">
      <div className="card-head"><div><h2>Garden plan</h2><span className="muted small">{measured.length} {measured.length === 1 ? 'bed' : 'beds'} in {plot.w} × {plot.h} m</span></div>
        <div className="row-gap">
          <button className="btn small" onClick={() => setSettingsOpen(true)}>Zone {settings.zone}</button>
          {canEdit && mode === 'view' && <><button className="btn small" onClick={() => setMode('layout')}>Choose a layout</button>
            {measured.length > 0 && <button className="btn small" onClick={() => setMode('edit')}>Edit plan</button>}</>}
          {canEdit && mode !== 'layout' && <button className="btn small primary" onClick={() => addBed()}>Add bed</button>}
          {mode === 'edit' && <button className="btn small primary" onClick={() => { setMode('view'); setFeatureId(null) }}>Done</button>}
        </div></div>
      {mode === 'layout' && <LayoutPicker plot={plot} chosen={trial?.id ?? null} onPlot={(w, h) => setSpace({ w, h })}
        onChoose={(id, slots) => setTrial({ id, fitted: fitBeds(slots, beds, plants) })} onKeep={() => closeLayout(true)} onCancel={() => { if (trial) { setTrial(null); setSpace(null); setMode('view') } else closeLayout(false) }}
        problem={homeless ? `There's no room for ${homeless} of your plantings in this layout. Try wider beds, a bigger space or another layout.` : null}
        summary={trial && !homeless ? `${LAYOUTS.find(l => l.id === trial.id)!.name}. ${!plants.some(p => !p.finished_on) ? 'You can undo it afterwards.' : moved ? 'All your plants fit, and some move to a new spot.' : 'All your plants stay where they are in their beds.'}` : null} />}
      {mode === 'view' && measured.length > 0 && <div className="month-row" role="group" aria-label="See the garden in">
        <button className={ahead === null ? 'on' : ''} aria-pressed={ahead === null} onClick={() => setAhead(null)}>All plans</button>
        {year.months.map((mo, i) => <button key={i} className={ahead === i ? 'on' : ''} aria-pressed={ahead === i} onClick={() => setAhead(i)}>{i === 0 ? 'Now' : MONTHS[mo]}</button>)}</div>}

      <GardenPlan plot={plot} beds={shown} looks={tried} selected={trial ? undefined : bed?.id} onSelect={choose} editing={mode === 'edit'} onChange={change} waiting={mode === 'view' && (!!planting || !!carried)} over={carried?.over}
        room={id => roomFor(plants.filter(p => p.bed_id === id))} features={features} feature={featureId} onFeature={setFeatureId} onFeatureChange={changeFeature} shade={shade && lit && mode !== 'layout' ? shadeFor : null} />
      {lit && mode !== 'layout' && <div className="shade-bar"><button className={`toggle ${shade ? 'on' : ''}`} aria-pressed={shade} onClick={() => setShade(!shade)}>Show shade</button>
        {shade && <span className="legend small"><span><i className="sun-key dim" /> 3 to 6 hours of sun</span><span><i className="sun-key dark" /> Under 3 hours</span><span>{date === year.now ? 'Today, ' : 'Around '}{fmt(date, { day: 'numeric', month: 'long' })}: about {Math.round(sunAt(0, 0, [], raysOn(date, settings)))} hours of direct sun in the open{inHills(settings) ? `, counting the hills around ${GARDEN.name}` : ', without hills around the garden'}</span></span>}</div>}

      {mode === 'edit' && <div className="feature-add"><span className="small">Add</span>{(Object.keys(FEATURES) as FeatureKind[]).map(k => <button key={k} className="toggle" onClick={() => addFeature(k)}>{FEATURES[k].name}</button>)}</div>}
      {mode === 'edit' && feature && <div className="edit-bar">
        <strong>{featureName(feature)}</strong>
        <div className="steppers">
          <Stepper label="Width" value={feature.w_m} min={0.2} max={plot.w} step={0.1} onChange={w_m => changeFeature(feature.id, { w_m })} />
          <Stepper label="Depth" value={feature.h_m} min={0.2} max={plot.h} step={0.1} onChange={h_m => changeFeature(feature.id, { h_m })} />
          {FEATURES[feature.kind].shade && <Stepper label="Height" value={feature.tall_m} min={0.5} max={30} step={0.5} onChange={tall_m => changeFeature(feature.id, { tall_m })} />}
        </div>
        <div className="toggles">
          <button className="btn small" onClick={() => changeFeature(feature.id, { w_m: feature.h_m, h_m: feature.w_m, x_m: Math.max(0, Math.min(feature.x_m, plot.w - feature.h_m)), y_m: Math.max(0, Math.min(feature.y_m, plot.h - feature.w_m)) })}>Turn</button>
          {(feature.kind === 'tree' || feature.kind === 'hedge') && <select className="feature-crop" aria-label="What it gives" value={feature.crop ?? ''} onChange={e => changeFeature(feature.id, { crop: e.target.value || null, name: feature.name || (e.target.value ? cropOf(e.target.value).name : null) })}>
            <option value="">Nothing to eat</option>{CROPS.filter(c => c.noBed && YIELD[c.key]).map(c => <option key={c.key} value={c.key}>{c.name}</option>)}</select>}
          <input className="feature-name" aria-label="Name" placeholder="Name (optional)" key={`${feature.id}${feature.crop ?? ''}`} defaultValue={feature.name ?? ''} onBlur={e => { const name = e.target.value.trim() || null; if (name !== feature.name) changeFeature(feature.id, { name }) }} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} />
          <button className="btn small danger" onClick={async () => { if (await keepFeature(null, feature.id)) setFeatureId(null) }}>Remove</button></div>
        <p className="muted small">Drag it to move it, or its corner to resize it.</p></div>}
      {mode === 'edit' && casts && <label className="north small">The top of the plan faces <select value={String(settings.north)} onChange={async e => setError(await store.saveSettings({ ...settings, north: Number(e.target.value) }))}>{COMPASS.map((c, i) => <option key={c} value={i * 45}>{c}</option>)}</select> <span className="muted">This decides where the shade falls.</span></label>}

      {mode === 'edit' && !feature && bed && f && <div className="edit-bar">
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
      {inWay.length > 0 && mode !== 'layout' && <p className="small warn">On top of each other: {inWay.join(', ')}.</p>}
      {undo && mode !== 'layout' && <div className="undo small"><span>Plan saved.</span><button className="link-btn" onClick={takeBack}>Undo the last change</button></div>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {unmeasured.length > 0 && <p className="small muted unmeasured">Not measured yet: {unmeasured.map(b =>
        canEdit ? <button key={b.id} className="btn small" onClick={() => setEditBed(b)}>{b.name}</button> : <span key={b.id}> {b.name}</span>)}</p>}
    </section>}
    {!close && mode === 'view' && measured.length > 0 && <section className="card"><h3>In your beds</h3><ul className="plain bed-list">{measured.map(b => { const mine = year.batches.filter(x => x.first.bed_id === b.id), kinds = [...new Map(mine.map(x => [plantName(x.first), x.first.crop])).entries()]
      return <li key={b.id}><button className="up-row" onClick={() => choose(b.id)}><span className="rot-pics">{kinds.slice(0, 5).map(([n, k]) => <PlantPic key={n} crop={cropOf(k)} size={38} />)}</span><span><strong>{b.name}</strong><span className="muted small up-text">{kinds.length ? kinds.map(([n], i) => i ? n.toLowerCase() : n).join(', ') : 'Empty'}</span></span></button></li> })}</ul></section>}
    </div></div>

    {carried && <div className="carried" style={{ left: carried.x, top: carried.y }} aria-hidden="true"><PlantPic crop={cropOf(carried.key)} size={58} /></div>}
    {info && <PlantSheet crop={cropOf(info)} batches={year.batches.filter(b => b.first.crop === info)} months={harvestMonths(cropOf(info), settings)} store={store} canEdit={canEdit} onClose={() => setInfo(null)} onPair={setInfo} onForage={() => onForage(info)} onDish={onDish}
      onBatch={b => { setInfo(null); onBed(b.first.bed_id); setClose(true); onOpenPlant(b.first.id) }} onSave={async () => setError(await store.setPick(info, !store.picks.includes(info)))} onPlant={() => { const k = info; setInfo(null); pick(k) }} />}
    {editBed && <BedEditor bed={editBed} store={store} onClose={() => setEditBed(null)} onSaved={id => id && onBed(id)} />}
    {settingsOpen && <SettingsEditor store={store} canEdit={canEdit} onClose={() => setSettingsOpen(false)} />}
  </>
}
