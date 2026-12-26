import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Bed } from '../lib/types'
import { BedShape, GroundDefs } from './BedShape'
import { perSpot } from './layout'
import { cropOf } from './plants'
import { PlantTop, TopDefs, turnOf } from './PlantTop'
import { pointIn, useWidth, type Look } from './svg'
import { footprint, spotAt, type MeasuredBed } from './types'

const PAD = 70
const NEAR = 14
type Box = { x: number; y: number; w: number; h: number }
type Drag = { id: string; how: 'move' | 'size'; from: { x: number; y: number }; start: Box; box: Box; guides: { x?: number; y?: number }; moved: boolean }
const boxOf = (b: MeasuredBed): Box => { const f = footprint(b); return { x: b.x_m * 100, y: b.y_m * 100, w: f.w * 100, h: f.h * 100 } }
const m = (cm: number) => `${Math.round(cm) / 100} m`

/** The growing space from above, to scale. While editing, beds can be dragged, resized from the corner, or nudged with the arrow keys. */
export function GardenPlan({ plot, beds, looks, selected, onSelect, editing, onChange, room }: {
  plot: { w: number; h: number }; beds: MeasuredBed[]; looks: Look[]; selected?: string; editing: boolean
  onSelect: (id: string) => void; onChange: (id: string, patch: Partial<Bed>) => void
  /** The smallest a bed can be without losing a plant. */
  room: (id: string) => { length: number; width: number }
}) {
  const id = useId().replace(/\W/g, '')
  const svg = useRef<SVGSVGElement>(null)
  const [wrap, width] = useWidth<HTMLDivElement>()
  const [drag, setDrag] = useState<Drag | null>(null)
  const W = plot.w * 100, H = plot.h * 100
  const vw = W + 2 * PAD, vh = H + 2 * PAD
  // Keep a deep garden from filling more than a screen, and lettering the same size at any scale.
  const px = Math.min(width / vw, 560 / vh), text = 12 / px
  // The grass runs to the edges of the card, whatever the shape of the garden.
  const wide = Math.max(vw, width / px), left = (W - wide) / 2

  const snap = (d: Drag, x: number, y: number): Drag => {
    const { start: s } = d, bed = beds.find(b => b.id === d.id)!
    const dx = x - d.from.x, dy = y - d.from.y
    const xs = [0, W, W / 2], ys = [0, H, H / 2]
    for (const o of beds) if (o.id !== d.id) { const b = boxOf(o); xs.push(b.x, b.x + b.w); ys.push(b.y, b.y + b.h) }
    /** Lines an edge up with a neighbour when it comes close, and otherwise keeps to 10 cm steps. */
    const line = (value: number, edges: number[], targets: number[]) => {
      let best: { shift: number; at: number } | null = null
      for (const e of edges) for (const t of targets) if (Math.abs(value + e - t) < NEAR && (!best || Math.abs(value + e - t) < Math.abs(best.shift))) best = { shift: t - value - e, at: t }
      return best ? { value: value + best.shift, at: best.at } : { value: Math.round(value / 10) * 10, at: undefined }
    }
    if (d.how === 'move') {
      const nx = line(s.x + dx, [0, s.w, s.w / 2], xs), ny = line(s.y + dy, [0, s.h, s.h / 2], ys)
      return { ...d, moved: true, box: { ...s, x: Math.max(0, Math.min(Math.max(0, W - s.w), nx.value)), y: Math.max(0, Math.min(Math.max(0, H - s.h), ny.value)) }, guides: { x: nx.at, y: ny.at } }
    }
    const need = room(d.id), min = bed.rotated ? { w: need.width, h: need.length } : { w: need.length, h: need.width }
    const nw = line(s.w + dx, [s.x], xs), nh = line(s.h + dy, [s.y], ys)
    const clamp = (v: number, lo: number, hi: number) => Math.round(Math.max(Math.ceil(lo * 10) * 10, 30, Math.min(hi, v)))
    return { ...d, moved: true, box: { ...s, w: clamp(nw.value, min.w, W - s.x), h: clamp(nh.value, min.h, H - s.y) }, guides: { x: nw.at, y: nh.at } }
  }
  const down = (e: PointerEvent, b: MeasuredBed, how: Drag['how']) => {
    if (!editing || !svg.current) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = pointIn(svg.current, e), start = boxOf(b)
    setDrag({ id: b.id, how, from: { x: p.x, y: p.y }, start, box: start, guides: {}, moved: false })
    onSelect(b.id)
  }
  const go = (e: PointerEvent) => {
    if (!drag || !svg.current) return
    const p = pointIn(svg.current, e)
    if (drag.moved || Math.hypot(p.x - drag.from.x, p.y - drag.from.y) * px > 4) setDrag(snap(drag, p.x, p.y))
  }
  const save = (b: MeasuredBed, box: Box) => {
    const r = (n: number) => Math.round(n) / 100
    onChange(b.id, { x_m: r(box.x), y_m: r(box.y), length_m: r(b.rotated ? box.h : box.w), width_m: r(b.rotated ? box.w : box.h) })
  }
  const up = (b: MeasuredBed) => { if (drag?.moved) save(b, drag.box); setDrag(null) }
  const key = (e: KeyboardEvent, b: MeasuredBed) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(b.id); return }
    const d = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key]
    if (!editing || !d) return
    e.preventDefault()
    const box = boxOf(b)
    save(b, { ...box, x: Math.max(0, Math.min(W - box.w, box.x + d[0])), y: Math.max(0, Math.min(H - box.h, box.y + d[1])) })
  }

  return <div ref={wrap} className={`plan ${editing ? 'editing' : ''}`}>
    <svg ref={svg} viewBox={`${left} ${-PAD} ${wide} ${vh}`} width={wide * px} height={vh * px} role="group" aria-label={`Garden plan, ${plot.w} by ${plot.h} metres`}>
      <GroundDefs id={id} /><TopDefs id={id} crops={looks.map(l => cropOf(l.plant.crop))} />
      <rect x={left} y={-PAD} width={wide} height={vh} fill={`url(#${id}-grass)`} />
      <rect width={W} height={H} rx="16" fill={`url(#${id}-path)`} stroke="#e6d6b2" strokeWidth="4" />
      {editing && <path d={[...Array.from({ length: Math.ceil(plot.w) - 1 }, (_, i) => `M${(i + 1) * 100} 0V${H}`), ...Array.from({ length: Math.ceil(plot.h) - 1 }, (_, i) => `M0 ${(i + 1) * 100}H${W}`)].join('')} stroke="#d9c79c" strokeWidth={1 / px} strokeDasharray={`${3 / px} ${5 / px}`} />}
      <g className="plan-size" fontSize={text} textAnchor="middle"><text x={W / 2} y={-PAD / 2 + text * 0.35}>{plot.w} m</text><text transform={`translate(${-PAD / 2 + text * 0.35} ${H / 2}) rotate(-90)`}>{plot.h} m</text></g>
      {beds.map(b => {
        const box = drag?.id === b.id ? drag.box : boxOf(b), on = b.id === selected
        const mine = looks.filter(l => l.plant.bed_id === b.id)
        return <g key={b.id} className={`plan-bed ${on ? 'on' : ''}`} role="button" tabIndex={0} aria-pressed={on} aria-label={`${b.name}, ${b.length_m} by ${b.width_m} metres`}
          transform={`translate(${box.x} ${box.y})`} onClick={() => onSelect(b.id)} onKeyDown={e => key(e, b)}
          onPointerDown={e => down(e, b, 'move')} onPointerMove={go} onPointerUp={() => up(b)} onPointerCancel={() => setDrag(null)}>
          {on && (b.shape === 'round' ? <ellipse className="halo" cx={box.w / 2} cy={box.h / 2} rx={box.w / 2 + 12} ry={box.h / 2 + 12} /> : <rect className="halo" x="-12" y="-12" width={box.w + 24} height={box.h + 24} rx="14" />)}
          <BedShape id={id} w={box.w} h={box.h} bed={b} />
          {mine.map(({ plant: p, r, stage }) => {
            const crop = cropOf(p.crop), at = spotAt(p), x = (b.rotated ? at.across : at.along) * 100, y = (b.rotated ? at.along : at.across) * 100
            return <g key={p.id} className={`top ${stage}`}><PlantTop id={id} crop={crop} x={x} y={y} r={perSpot(crop) > 1 ? 14 : r} turn={turnOf(p.id)} /></g>
          })}
        </g>
      })}
      {/* Names go on last, so that no bed or plant covers them. */}
      <g className="plan-names" fontSize={text} textAnchor="middle" strokeWidth={text * 0.32}>{beds.map(b => {
        const box = drag?.id === b.id ? drag.box : boxOf(b)
        const fits = Math.max(4, Math.floor((box.w + 30) / (text * 0.55)))
        return <text key={b.id} x={box.x + box.w / 2} y={box.y + box.h + text * 0.45}>{b.name.length > fits ? `${b.name.slice(0, fits - 1)}…` : b.name}</text>
      })}</g>
      {drag?.guides.x !== undefined && <path className="guide" d={`M${drag.guides.x} ${-PAD}V${H + PAD}`} strokeWidth={1.5 / px} />}
      {drag?.guides.y !== undefined && <path className="guide" d={`M${-PAD} ${drag.guides.y}H${W + PAD}`} strokeWidth={1.5 / px} />}
      {editing && beds.filter(b => b.id === selected).map(b => {
        const box = drag?.id === b.id ? drag.box : boxOf(b)
        return <g key={b.id}>
          <g className="plan-dims" fontSize={text} textAnchor="middle" strokeWidth={text * 0.32}><text x={box.x + box.w / 2} y={box.y - 16}>{m(box.w)}</text><text transform={`translate(${box.x - 16} ${box.y + box.h / 2}) rotate(-90)`}>{m(box.h)}</text></g>
          <g className="handle" onPointerDown={e => down(e, b, 'size')} onPointerMove={go} onPointerUp={() => up(b)} onPointerCancel={() => setDrag(null)}>
            <circle cx={box.x + box.w} cy={box.y + box.h} r={22 / px} fill="transparent" /><circle className="knob" cx={box.x + box.w} cy={box.y + box.h} r={8 / px} strokeWidth={3 / px} /></g></g>
      })}
    </svg>
  </div>
}
