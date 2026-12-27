import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { fmt, MONTHS, parse } from '../lib/dates'
import { TYPES } from './Catalogue'
import { goodFor } from './companions'
import { OTHER, type Crop, type Info } from './crops'
import { goesIn, nextWindow, type Window } from './forecast'
import { PlantPic } from './PlantPic'
import { CROPS } from './plants'
import { SetBar } from './SetBar'
import { spanOf, SUGGESTED, timeFor } from './suggested'
import type { GardenStore, PlantSet } from './types'
import type { GardenYear } from './year'

/** A plant on its way from the list to a bed, and where the pointer is. */
export type Carried = { key: string; x: number; y: number }
type Only = 'good' | 'time' | 'thin' | 'saved'
/** Pointer travel, in pixels, before a press becomes a drag. */
const START = 8

/**
 * The plants to choose from, beside the plan on a wide screen and in a tray under it on a phone.
 * Drag one onto a bed, or tap it and then tap the bed. In the phone's sideways row a plant lifts out upwards, so
 * swiping along the row still scrolls it.
 */
export function PlantTray({ store, year, bed, within, held, folded, onSpan, onPick, onCarry, onDrop, onInfo }: {
  store: GardenStore; year: GardenYear
  /** What grows in the open bed, or null when the whole garden shows. */
  bed: string[] | null
  /** The month being looked at. */
  within: Window | null
  held: string | null
  /** Out of the way on a phone, while a planting is being set up. */
  folded: boolean
  /** The planting season of the open set, when it has one, so that plants from it get a date that fits. */
  onSpan: (w: Window | null) => void
  onPick: (key: string) => void; onCarry: (c: Carried | null) => void; onDrop: (c: Carried) => void; onInfo: (key: string) => void
}) {
  const [find, setFind] = useState(''), [type, setType] = useState<'' | Info['type']>(''), [only, setOnly] = useState<Only | null>(null)
  const [open, setOpen] = useState(false)
  const [setId, setSetId] = useState<string | null>(null)
  /** The set being filled, with changes that may still be saving. */
  const [filling, showFilling] = useState<PlantSet | null>(null)
  const latest = useRef<PlantSet | null>(null)
  const setFilling = (s: PlantSet | null) => { latest.current = s; showFilling(s) }
  const [overSet, setOverSet] = useState<string | null>(null), [error, setError] = useState<string | null>(null)
  const press = useRef<{ key: string; x: number; y: number; moving: boolean } | null>(null)
  const dragged = useRef(false)
  const { settings, picks } = store, now = year.now
  const all = useMemo(() => CROPS.filter(c => !c.noBed).sort((a, b) => a.name.localeCompare(b.name)), [])
  const span = within ?? { from: now, to: now }
  const when = useMemo(() => new Map(all.map(c => [c.key, { next: nextWindow(c, c.from, null, settings, now), fits: !!goesIn(c, settings, { from: span.from, to: span.to }) }])), [all, settings, now, span.from, span.to])
  const run = year.runs.find(r => !r.later && r.plants.length)
  const advice = SUGGESTED.find(s => s.id === setId) ?? null
  const set = store.sets.find(s => s.id === setId) ?? null, shown = set ?? advice
  const good = useMemo(() => bed?.length ? goodFor(bed, Number.parseInt(settings.zone)).map(p => p.crop.key) : [], [bed?.join(), settings.zone]) // eslint-disable-line react-hooks/exhaustive-deps
  const on = only === 'good' && !good.length ? null : only
  const q = find.trim().toLowerCase()
  const list = all.filter(c => (!q || `${c.name} ${c.fr} ${c.latin}`.toLowerCase().includes(q)) && (!type || c.type === type) && (!shown || !!filling || shown.crops.includes(c.key))
    && (on !== 'good' || good.includes(c.key)) && (on !== 'time' || when.get(c.key)!.fits) && (on !== 'saved' || picks.includes(c.key)) && (on !== 'thin' || run?.plants.some(p => p.key === c.key)))
  // The best companions come first when that is what was asked for.
  if (on === 'good') list.sort((a, b) => good.indexOf(a.key) - good.indexOf(b.key))
  // A suggested set runs in planting order.
  if (advice && on !== 'good') list.sort((a, b) => advice.crops.indexOf(a.key) - advice.crops.indexOf(b.key))
  const chip = (k: Only, label: string) => <button className={`toggle ${on === k ? 'on' : ''}`} aria-pressed={on === k} onClick={() => setOnly(on === k ? null : k)}>{label}</button>
  const month = within ? MONTHS[parse(within.from).getMonth()] : null

  const openSet = (id: string | null) => { const s = SUGGESTED.find(x => x.id === id); setSetId(id); setFilling(null); onSpan(s ? spanOf(s, now) : null) }
  const fill = async (key: string) => {
    const f = latest.current
    if (!f) return
    const next = { ...f, crops: f.crops.includes(key) ? f.crops.filter(k => k !== key) : [...f.crops, key] }
    setFilling(next); setError(await store.saveSet(next))
  }
  /** The set whose name is under a point on the screen. */
  const setAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest('[data-set]')?.getAttribute('data-set') ?? null

  const down = (e: PointerEvent, key: string) => { dragged.current = false; if (e.button === 0 && !filling) press.current = { key, x: e.clientX, y: e.clientY, moving: false } }
  const move = (e: PointerEvent) => {
    const p = press.current
    if (!p) return
    if (!p.moving && Math.hypot(e.clientX - p.x, e.clientY - p.y) > START) { p.moving = true; dragged.current = true; e.currentTarget.setPointerCapture(e.pointerId); setOpen(false) }
    if (p.moving) { onCarry({ key: p.key, x: e.clientX, y: e.clientY }); setOverSet(setAt(e.clientX, e.clientY)) }
  }
  const end = async (e: PointerEvent) => {
    const p = press.current
    press.current = null
    if (!p?.moving) return
    onCarry(null); setOverSet(null)
    const into = store.sets.find(s => s.id === setAt(e.clientX, e.clientY))
    if (!into) onDrop({ key: p.key, x: e.clientX, y: e.clientY })
    else if (p.key !== OTHER.key && !into.crops.includes(p.key)) setError(await store.saveSet({ ...into, crops: [...into.crops, p.key] }))
  }
  const cancel = () => { press.current = null; onCarry(null); setOverSet(null) }
  const tile = (c: Crop) => { const w = when.get(c.key), inSet = filling?.crops.includes(c.key), due = advice && !within ? timeFor(advice, c.key, settings, now) : null
    const dates = due && `${fmt(due.from)} to ${fmt(due.to)}`
    return <li key={c.key} className={held === c.key ? 'held' : ''}>
      <button className="tray-plant" aria-pressed={filling ? inSet : held === c.key} onClick={() => { if (filling) { fill(c.key); return } if (dragged.current) { dragged.current = false; return } setOpen(false); onPick(c.key) }}
        onPointerDown={e => down(e, c.key)} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel} onDragStart={e => e.preventDefault()} onContextMenu={e => { if (press.current) e.preventDefault() }}>
        <PlantPic crop={c} size={46} /><span><strong>{c.name}</strong>{advice && !within ? <small>{dates ?? 'Needs cover'}</small> : c !== OTHER && <small className={w?.fits ? 'fits' : ''}>{w?.fits ? within ? `Plant in ${month}` : 'Goes in now' : w?.next ? `From ${fmt(w.next.from)}` : 'Needs cover'}</small>}</span></button>
      {filling ? <span className={`check ${inSet ? 'on' : ''}`} aria-hidden="true">{inSet ? '✓' : ''}</span> : c !== OTHER && <button className="tray-info" aria-label={`About ${c.name.toLowerCase()}`} onClick={() => onInfo(c.key)}>i</button>}</li> }

  return <aside className={`tray ${open ? 'open' : ''} ${folded ? 'folded' : ''}`} aria-label="Plants to choose from">
    <div className="tray-head"><h3>Plants</h3><button className="btn small tray-more" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close' : 'See all'}</button>
      <input type="search" placeholder="Find a plant" aria-label="Find a plant" value={find} onChange={e => setFind(e.target.value)} />
      <select aria-label="Kind of plant" value={type} onChange={e => setType(e.target.value as typeof type)}><option value="">All kinds</option>{Object.entries(TYPES).filter(([k]) => all.some(c => c.type === k)).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
    <SetBar store={store} set={set} advice={advice} filling={filling} over={overSet} onOpen={openSet} onError={setError}
      onFill={s => { setFilling(s); if (s) { setFind(''); setType(''); setOnly(null); setSetId(s.id) } setOpen(!!s) }} />
    {error && <p className="form-error small" role="alert">{error}</p>}
    <div className="tray-chips">{good.length > 0 && chip('good', 'Good in this bed')}{chip('time', within ? `Plant in ${month}` : 'Goes in now')}{picks.length > 0 && chip('saved', 'Saved')}{run && year.rows.length > 0 && chip('thin', `Fills ${run.slots.map(i => MONTHS[year.months[i]]).join(', ')}`)}</div>
    <ul className="tray-list">{list.map(tile)}{!on && !type && !shown && tile(OTHER)}</ul>
    {!list.length && set && !set.crops.length ? <p className="muted small">Nothing in {set.name} yet. <button className="link-btn" onClick={() => { setFilling(set); setOpen(true) }}>Choose its plants</button></p> : !list.length && <p className="muted small">No plant matches that. <button className="link-btn" onClick={() => { setFind(''); setType(''); setOnly(null); openSet(null) }}>Show all</button></p>}
    <p className="tray-hint muted small">Drag a plant onto a bed, or tap it and then the bed.{store.sets.length > 0 && ' Drag it onto a set to keep it there.'}</p>
  </aside>
}
