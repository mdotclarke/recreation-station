import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { fmt, MONTHS, today } from '../lib/dates'
import { BedShape, GroundDefs } from './BedShape'
import { neighbours } from './companions'
import { Choice, Stepper } from './controls'
import { lasting } from './crops'
import { forecast, inWindow, stageOf, type Window } from './forecast'
import { arrange, crowding, freeArea, insideBed, PATTERNS, perSpot, roomOf, spotOf, type Area, type Pattern, type Spot } from './layout'
import { MonthStrip } from './MonthStrip'
import { Why } from './Neighbours'
import { PlantDetails } from './PlantDetails'
import { draftError, draftRow, newDraft, PlantFields, type Draft } from './PlantFields'
import { PlantPic } from './PlantPic'
import { cropOf } from './plants'
import { Timeline } from './Timeline'
import { PlantTop, TopDefs, turnOf } from './PlantTop'
import { sunWord, tooDark, toWater } from './sun'
import { pointIn, useWidth, type Look } from './svg'
import { spotAt, type GardenStore, type MeasuredBed, type Plant } from './types'
import { batchesOf, ENOUGH, pickingSlots, plantName, type GardenYear } from './year'

const PAD = 26
const spotId = (s: Spot) => `${s.col},${s.row}`
const long = { day: 'numeric', month: 'short', year: 'numeric' } as const
const names = (l: Plant[]) => [...new Set(l.map(plantName))].join(', ')
const list = (l: string[]) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`

export type Dropped = { key: string; x: number; y: number; n: number }

/** One bed close up: set the date and layout for the chosen plant, or tap a plant for its details. */
export function BedView({ bed, store, year, sun: hours, looks, canEdit, onEditBed, openId, onOpen, crop: chosen, onChosen, dropped, within, nav, onDrafting, onDish }: {
  onDish: (id: string) => void
  bed: MeasuredBed; store: GardenStore; year: GardenYear; looks: Look[]; canEdit: boolean; onEditBed: () => void
  /** Hours of direct sun, once hills or something on the plan cast shade. */
  sun: { today: number; june: number; december: number } | null
  openId: string | null; onOpen: (id: string | null) => void
  /** Chosen on another page and waiting for a place. */
  crop: string | null; onChosen: (key: string | null) => void
  /** A plant let go over this bed, at a point on the screen. It goes in right there. */
  dropped: Dropped | null
  /** The month chosen on the plan, for the planting date. */
  within: Window | null
  /** The way back to the whole garden, and to the other beds. */
  nav: ReactNode; onDrafting: (on: boolean) => void
}) {
  const id = useId().replace(/\W/g, '')
  const svg = useRef<SVGSVGElement>(null)
  const card = useRef<HTMLElement>(null)
  const [wrap, width] = useWidth<HTMLDivElement>()
  const [zoom, setZoom] = useState(1)
  const [moving, setMoving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const size = useMemo(() => ({ w: Math.round(bed.length_m * 100), h: Math.round(bed.width_m * 100), shape: bed.shape }), [bed.length_m, bed.width_m, bed.shape])
  const here = store.plants.filter(p => p.bed_id === bed.id), growing = here.filter(p => !p.finished_on)
  const batches = year.batches.filter(b => b.first.bed_id === bed.id)

  // Planting: a draft, a pattern over part of the bed, and any changes made by hand.
  const [d, setD] = useState<Draft | null>(null)
  const [pattern, setPattern] = useState<Pattern>('rows')
  const [ease, setEase] = useState<'0.8' | '1' | '1.25'>('1')
  const [area, setArea] = useState<Area>({ x: 0, y: 0, w: size.w, h: size.h })
  const [added, setAdded] = useState<Spot[]>([])
  const [taken, setTaken] = useState<Set<string>>(new Set())
  /** How many spots to fill, or null for as many as fit. */
  const [count, setCount] = useState<number | null>(null)
  const fresh = () => { setAdded([]); setTaken(new Set()); setCount(null) }
  const start = (key: string, free = freeArea(size, growing)) => { setD(newDraft(key, store.settings, within)); setArea(free); setPattern('rows'); setEase('1'); fresh(); setMoving(false); setError(null); show() }
  /** Brings the drawing back on screen when the settings or a long list have pushed it off. */
  const show = () => requestAnimationFrame(() => {
    const r = svg.current?.getBoundingClientRect()
    if (r && (r.top < 60 || r.bottom > window.innerHeight - 140)) card.current?.scrollIntoView({ block: 'start' })
  })
  useEffect(() => { show() }, [])
  const stop = () => { setD(null); setError(null); onChosen(null) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!chosen || chosen === d?.crop) return
    const free = freeArea(size, growing); start(chosen, free)
    // A long bed runs off a phone's screen, so bring the part being filled into sight.
    requestAnimationFrame(() => { const box = svg.current?.parentElement; if (box && svg.current) box.scrollLeft = (free.x + free.w / 2 + PAD) / (size.w + 2 * PAD) * svg.current.clientWidth - box.clientWidth / 2 })
  }, [chosen, bed.id])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { onDrafting(!!d); return () => onDrafting(false) }, [!!d])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (dropped) dropAt(dropped) }, [dropped?.n])
  const set = (patch: Partial<Draft>) => { setD(x => x && { ...x, ...patch }); setError(null) }

  const crop = cropOf(d?.crop ?? '')
  const planned = useMemo(() => d ? arrange(pattern, crop, area, size, Number(ease), growing) : [], [d?.crop, pattern, area, size, ease, store.plants]) // eslint-disable-line react-hooks/exhaustive-deps
  const fitted = planned.filter(s => !taken.has(spotId(s))), spots = [...fitted.slice(0, count ?? fitted.length), ...added]
  const f = d?.planted_on ? forecast(draftRow(d), store.settings) : null
  const preview = d?.planted_on ? batchesOf([{ ...draftRow(d), id: 'draft', bed_id: bed.id, col: 0, row: 0, finished_on: null }], store.settings, year.now)[0] : null
  const picking = d?.planted_on ? pickingSlots(draftRow(d), store.settings, year.start, year.now) : null
  const fills = picking ? [...picking.fresh].filter(i => year.counts[i] < ENOUGH).sort((a, b) => a - b) : []
  const close = d ? crowding(spots, crop, growing) : []
  const before = !d || crop.family === 'Other' ? [] : here.filter(p => p.finished_on && cropOf(p.crop).family === crop.family && Number(d.planted_on.slice(0, 4)) - Number(p.finished_on.slice(0, 4)) <= 3)

  const plant = async () => {
    if (!d) return
    const bad = draftError(d) ?? (spots.length ? null : 'Tap the bed to place at least one plant.')
    if (bad) return setError(bad)
    setSaving(true)
    const err = await store.addPlants(spots.map(s => ({ ...draftRow(d), bed_id: bed.id, col: Math.max(0, s.col), row: Math.max(0, s.row), finished_on: null })))
    setSaving(false)
    if (err) setError(err); else { stop(); show() }
  }

  // Drawing
  const vw = size.w + 2 * PAD, vh = size.h + 2 * PAD
  const px = Math.min(3.2, Math.max(1.15, Math.min(width / vw, 560 / vh))) * zoom
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; moved: boolean } | null>(null)
  const keep = (x: number, y: number) => ({ x: Math.max(15, Math.min(size.w - 15, Math.round(x / 5) * 5)), y: Math.max(15, Math.min(size.h - 15, Math.round(y / 5) * 5)) })
  const move = async (pid: string, x: number, y: number) => { const s = spotOf(x / 100, y / 100); setError(await store.updatePlants([pid], { col: s.col, row: s.row })) }
  const tapSoil = (e: { clientX: number; clientY: number }) => {
    if (!d || !svg.current) return
    const p = pointIn(svg.current, e), at = keep(p.x, p.y)
    if (insideBed(at.x, at.y, size)) setAdded(l => [...l, spotOf(at.x / 100, at.y / 100)])
  }
  const dropAt = (at: Dropped) => {
    if (!svg.current) return
    const p = pointIn(svg.current, { clientX: at.x, clientY: at.y }), k = keep(p.x, p.y)
    if (!insideBed(k.x, k.y, size)) return
    const spot = spotOf(k.x / 100, k.y / 100)
    if (d?.crop === at.key && pattern === 'hand') { setAdded(l => [...l, spot]); return }
    start(at.key); setPattern('hand'); setAdded([spot]); onChosen(at.key)
  }
  const corner = (which: 'start' | 'end') => ({
    onPointerDown: (e: PointerEvent) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId) },
    onPointerMove: (e: PointerEvent) => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId) || !svg.current) return
      const p = pointIn(svg.current, e), r = (n: number) => Math.round(n / 5) * 5
      const x2 = area.x + area.w, y2 = area.y + area.h
      if (which === 'end') setArea({ ...area, w: Math.max(30, Math.min(size.w, r(p.x)) - area.x), h: Math.max(30, Math.min(size.h, r(p.y)) - area.y) })
      else { const x = Math.max(0, Math.min(x2 - 30, r(p.x))), y = Math.max(0, Math.min(y2 - 30, r(p.y))); setArea({ x, y, w: x2 - x, h: y2 - y }) }
      fresh()
    },
    onClick: (e: { stopPropagation: () => void }) => e.stopPropagation(),
  })
  const clumps = (r: number, key: string): { x: number; y: number; r: number }[] => {
    const c = cropOf(key), k = Math.min(3, Math.round(Math.sqrt(perSpot(c))))
    if (k <= 1) return [{ x: 0, y: 0, r }]
    const small = r / (c.spacing / 2) * (15 / k)
    return Array.from({ length: k * k }, (_, i) => ({ x: ((i % k) + 0.5) * 30 / k - 15, y: (Math.floor(i / k) + 0.5) * 30 / k - 15, r: small }))
  }
  const open = openId ? year.batches.find(b => b.plants.some(p => p.id === openId)) : undefined
  const months = new Set([...year.byBed.get(bed.id) ?? []].map(i => year.months[i]))
  // Companions count when they would grow within about a metre.
  const nearby = d ? growing.filter(p => spots.some(s => Math.hypot(s.col - p.col, s.row - p.row) * 30 <= 110)).map(p => p.crop) : []
  const beside = d ? neighbours(d.crop, nearby) : []
  const clashes = useMemo(() => {
    const out = new Map<string, { a: Plant; pair: ReturnType<typeof neighbours>[number] }>()
    for (const a of growing) for (const b of growing) if (a.crop < b.crop && Math.hypot(a.col - b.col, a.row - b.row) * 30 <= 110) {
      const pair = neighbours(a.crop, [b.crop])[0]
      if (pair && !pair.good) out.set(`${a.crop}|${b.crop}`, { a, pair })
    }
    return [...out.values()]
  }, [store.plants, bed.id]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Beds are judged by their midsummer sun. */
  const sun = hours && hours.june
  const water = toWater(bed, store.features), facts = [hours && `about ${Math.round(hours.today)} hours of sun today, ${Math.round(hours.june)} in June (${sunWord(hours.june)}) and ${Math.round(hours.december)} in December`, water !== null && (water < 1 ? 'water beside it' : `${Math.round(water)} m to water`)].filter(Boolean).join(' · ')
  const dark = sun === null ? [] : [...new Set(growing.filter(p => tooDark(cropOf(p.crop), sun) && p.crop !== 'other').map(plantName))]

  return (
    <section ref={card} className="card bed-card">
      {nav}
      <div className="card-head"><div><h2>{bed.name}</h2><span className="muted small">{bed.length_m} × {bed.width_m} m{bed.location ? ` · ${bed.location}` : ''}{facts && ` · ${facts}`}</span></div>
        {canEdit && !d && <div className="row-gap">
          {growing.length > 0 && <button className={`btn small ${moving ? 'primary' : ''}`} aria-pressed={moving} onClick={() => { setMoving(!moving); setError(null) }}>{moving ? 'Done' : 'Move plants'}</button>}
          <button className="btn small" onClick={onEditBed}>Bed details</button></div>}</div>

      {!d && canEdit && <p className="muted small bed-tip">{moving ? 'Drag a plant to its new place.' : growing.length ? 'Tap a plant for its forecast and care. Pick one from the list to add it here.' : 'Nothing is growing here yet. Pick a plant from the list, or drag it in.'}</p>}

      <div className="bed-scroll" ref={wrap}>
        <svg ref={svg} data-bed={bed.id} className={`bed ${d ? 'placing' : ''} ${moving ? 'moving' : ''}`} viewBox={`${-PAD} ${-PAD} ${vw} ${vh}`} width={vw * px} height={vh * px} role="group" aria-label={bed.name}>
          <GroundDefs id={id} /><TopDefs id={id} crops={[...looks.map(l => cropOf(l.plant.crop)), ...(d ? [crop] : [])]} />
          <rect x={-PAD} y={-PAD} width={vw} height={vh} fill={`url(#${id}-path)`} />
          <g onClick={tapSoil}><BedShape id={id} w={size.w} h={size.h} bed={bed} /></g>
          {looks.map(({ plant: p, r, stage, batch }) => {
            const at = drag?.id === p.id ? drag : { x: spotAt(p).along * 100, y: spotAt(p).across * 100 }, c = cropOf(p.crop)
            return <g key={p.id} className={`top ${stage}`} role="button" tabIndex={0} aria-label={`${plantName(p)}, ${(spotAt(p).along).toFixed(1)} m along, ${stage === 'ready' ? 'ready to pick' : stage === 'planned' ? 'planned' : 'growing'}`}
              transform={`translate(${at.x} ${at.y})`} style={{ pointerEvents: d ? 'none' : undefined }}
              onClick={() => { if (!moving) onOpen(p.id) }}
              onKeyDown={(e: KeyboardEvent) => {
                if (!moving && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onOpen(p.id) }
                const by = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]
                if (moving && by) { e.preventDefault(); const n = keep(at.x + by[0], at.y + by[1]); move(p.id, n.x, n.y) }
              }}
              onPointerDown={e => { if (moving) { e.currentTarget.setPointerCapture(e.pointerId); setDrag({ id: p.id, x: at.x, y: at.y, moved: false }) } }}
              onPointerMove={e => { if (drag && svg.current) { const q = pointIn(svg.current, e); setDrag({ ...drag, ...keep(q.x, q.y), moved: true }) } }}
              onPointerCancel={() => setDrag(null)}
              onPointerUp={async () => { if (drag?.moved) await move(drag.id, drag.x, drag.y); setDrag(null) }}>
              <circle r={Math.max(15, r)} fill="transparent" />{stage === 'ready' && <circle className="glow" r={Math.max(15, r) + 2} />}
              {clumps(r, p.crop).map((q, i) => <PlantTop key={i} id={id} crop={c} x={q.x} y={q.y} r={q.r} turn={turnOf(p.id + i)} />)}
              {batch.plants[Math.floor((batch.plants.length - 1) / 2)].id === p.id && !d && <text className="tag-name" fontSize={12 / px} strokeWidth={4 / px} textAnchor="middle" y={Math.max(15, r) - 1}>{plantName(p)}</text>}
            </g>
          })}
          {d && <>
            {spots.map(s => {
              const at = spotAt(s), r = Math.min(crop.spacing, 130) / 2 * 0.98
              return <g key={spotId(s)} className="ghost" role="button" tabIndex={0} aria-label={`Take out this ${crop.name.toLowerCase()}`} transform={`translate(${at.along * 100} ${at.across * 100})`}
                onClick={() => { setAdded(l => l.filter(x => x !== s)); setTaken(x => new Set(x).add(spotId(s))); if (count !== null && !added.includes(s)) setCount(count - 1) }}>
                <circle className="room" r={roomOf(crop) / 2} strokeWidth={1.5 / px} />{clumps(r, d.crop).map((q, i) => <PlantTop key={i} id={id} crop={crop} x={q.x} y={q.y} r={q.r} turn={turnOf(spotId(s) + i)} />)}</g>
            })}
            {pattern !== 'hand' && <><rect className="area" x={area.x} y={area.y} width={area.w} height={area.h} rx="8" strokeWidth={2 / px} strokeDasharray={`${7 / px} ${5 / px}`} />
              {(['start', 'end'] as const).map(w => { const x = w === 'start' ? area.x : area.x + area.w, y = w === 'start' ? area.y : area.y + area.h
                return <g key={w} className="handle" {...corner(w)}><circle cx={x} cy={y} r={22 / px} fill="transparent" /><circle className="knob" cx={x} cy={y} r={8 / px} strokeWidth={3 / px} /></g> })}</>}
          </>}
        </svg>
      </div>
      <div className="zoom"><button className="btn small" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => setZoom(zoom / 1.4)}>−</button><button className="btn small" aria-label="Zoom in" disabled={zoom >= 3} onClick={() => setZoom(zoom * 1.4)}>+</button>
        <span className="muted small">Drawn to scale. Plants grow on the plan as their harvest gets closer.</span></div>

      {d && <div className="planting-panel">
        <div className="planting-crop"><PlantPic crop={crop} size={64} /><div><strong>{d.crop === 'other' ? 'Another plant' : crop.name}</strong>
          <div className="muted small">{perSpot(crop) > 1 ? `${perSpot(crop)} in every 30 cm, ${crop.spacing} cm apart` : `${crop.spacing} cm apart`}</div>
          <span className="muted small wide-only">Pick another from the list to change it.</span></div></div>
        <div className="form"><PlantFields d={d} set={set} settings={store.settings} /></div>
        <div className="form">
          <Choice label="Layout" value={pattern} options={Object.entries(PATTERNS) as [Pattern, string][]} onChange={p => { setPattern(p); fresh() }} />
          {pattern !== 'hand' && roomOf(crop) > 30 && <Choice label="Spacing" value={ease} options={[['0.8', 'Closer'], ['1', 'Recommended'], ['1.25', 'Roomier']]} onChange={v => { setEase(v); fresh() }} />}
          {pattern !== 'hand' && fitted.length > 0 && <Stepper label={perSpot(crop) > 1 ? `Groups of ${perSpot(crop)} plants` : 'How many'} unit={`of ${fitted.length}`} value={Math.min(count ?? fitted.length, fitted.length)} min={1} max={fitted.length} step={1} onChange={setCount} />}
          <p className="muted small">{pattern === 'hand' ? 'Tap the soil to add a plant. Tap one again to take it out.' : 'Drag the corners to plant part of the bed. Tap to add or take out single plants.'}</p></div>
      </div>}

      {d && <>
        {f && <div className="harvest"><span className="small">First harvest forecast</span><strong>{f.from && f.to ? `${fmt(f.from)} to ${fmt(f.to, long)}` : 'Not expected to reach harvest'}</strong>
          {fills.length > 0 && <span className="small">Helps fill {list(fills.map(i => MONTHS[year.months[i]]))}, when the beds have little to pick.</span>}</div>}
        {f?.warnings.map(w => <p key={w} className="small warn">{w}</p>)}
        {f && !f.warnings.length && d.crop !== 'other' && !inWindow(crop, draftRow(d), store.settings) && <p className="small warn">Outside the best dates for zone {store.settings.zone}.</p>}
        {preview && <details className="fold adds"><summary>What this adds to your calendar</summary><Timeline batch={preview} settings={store.settings} now={year.now} /></details>}
        {beside.length > 0 && <ul className="plain pairs">{beside.map(p => <li key={p.crop.key} className={p.good ? 'yes' : 'no'}><PlantPic crop={p.crop} size={36} /><span><strong>{p.good ? 'Good beside' : 'Careful beside'} {p.crop.name.toLowerCase()}</strong><Why p={p} /></span></li>)}</ul>}
        {sun !== null && d.crop !== 'other' && tooDark(crop, sun) && <p className="small warn">{crop.name} {crop.light === 'part' ? 'needs at least 3' : 'wants more than 6'} hours of sun, and this bed gets about {Math.round(sun)}. Expect less from it here.</p>}
        {close.length > 0 && <p className="small warn">Close to {names(close).toLowerCase()}, so they may crowd each other.</p>}
        {before.length > 0 && <p className="small warn">{names(before)} from the same family ({crop.family.toLowerCase()}) grew in this bed recently. Another bed lowers the risk of disease.</p>}
        {!spots.length && pattern !== 'hand' && <p className="small warn">There's no free room for it here. Try another part of the bed, or place it by hand.</p>}
      </>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {d && <div className="keep-bar plant-bar"><strong>{crop.name}</strong><button className="btn ghost" onClick={stop}>Cancel</button><span style={{ flex: 1 }} />
        <button className="btn primary" disabled={saving || !spots.length} onClick={plant}>{saving ? 'Saving…' : `Plant ${spots.length * perSpot(crop)}`}</button></div>}

      {!d && dark.length > 0 && <p className="small warn">This bed gets about {Math.round(sun!)} hours of sun in June, which is less than {list(dark).toLowerCase()} {dark.length === 1 ? 'likes' : 'like'}.</p>}
      {!d && batches.length > 0 && <>
        <div className="bed-year"><strong className="small">This bed feeds you in</strong><MonthStrip months={months} /></div>
        <ul className="plain batch-list">{batches.map(b => {
          const fc = b.forecast, st = stageOf(b.first.planted_on, fc, today()), c = cropOf(b.first.crop)
          return <li key={b.id}><button className="up-row" onClick={() => onOpen(b.first.id)}>
            <PlantPic crop={c} size={44} />
            <span><strong>{plantName(b.first)}</strong>{b.first.crop !== 'other' && b.first.variety && <span className="muted"> {b.first.variety}</span>} <span className="muted small">× {b.plants.length * perSpot(c)}</span>
              <span className="muted small up-text">{st === 'planned' ? 'Going in' : b.first.method === 'seed' ? 'Sown' : 'Planted'} {fmt(b.first.planted_on, long)}</span></span>
            <span className={`stage ${st}`}>{st === 'ready' ? 'Ready to pick' : st === 'over' && !lasting(c) ? 'Picking over' : fc.from ? `Harvest from ${fmt(fc.from)}` : 'Won\'t ripen'}</span>
          </button></li>
        })}</ul>
        {clashes.length > 0 && <><h4>Worth a second look</h4><ul className="plain pairs">{clashes.map(({ a, pair }) => <li key={a.crop + pair.crop.key} className="no"><PlantPic crop={pair.crop} size={40} /><span><strong>{plantName(a)} beside {pair.crop.name.toLowerCase()}</strong><Why p={pair} /></span></li>)}</ul></>}</>}

      {open && openId && <PlantDetails onDish={onDish} batch={open} id={openId} bed={bed} store={store} year={year} canEdit={canEdit} onClose={() => onOpen(null)} onMove={() => { setMoving(true); onOpen(null) }} onPlant={canEdit ? key => { onOpen(null); start(key) } : undefined} />}
    </section>
  )
}
