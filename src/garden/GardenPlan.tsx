import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Bed } from '../lib/types'
import { cropOf } from './plants'
import { gridOf, type MeasuredBed, type Plant, type Result } from './types'

const STEP = 0.5
const MARGIN = 1
const snap = (n: number) => Math.max(0, Math.round(n / STEP) * STEP)
const footprint = (b: MeasuredBed) => b.rotated ? { w: b.width_m, h: b.length_m } : { w: b.length_m, h: b.width_m }

/** The garden from above, to scale. In "Move beds" mode beds can be dragged, or nudged with the arrow keys. */
export function GardenPlan({ beds, plants, selected, onSelect, canEdit, onMove }: {
  beds: MeasuredBed[]; plants: Plant[]; selected?: string; canEdit: boolean
  onSelect: (id: string) => void; onMove: (id: string, patch: Partial<Bed>) => Result
}) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(320)
  const [moving, setMoving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [drag, setDrag] = useState<{ id: string; px: number; py: number; x: number; y: number } | null>(null)
  useEffect(() => {
    const ro = new ResizeObserver(() => box.current && setWidth(box.current.clientWidth))
    if (box.current) ro.observe(box.current)
    return () => ro.disconnect()
  }, [])

  const room = moving ? 4 : MARGIN
  const w = Math.max(8, ...beds.map(b => b.x_m + footprint(b).w)) + room
  const h = Math.max(4, ...beds.map(b => b.y_m + footprint(b).h)) + room
  const scale = Math.min(56, Math.max(18, (width - 2) / w))

  const move = async (id: string, x: number, y: number) => setError(await onMove(id, { x_m: snap(x), y_m: snap(y) }))
  const down = (e: PointerEvent, b: MeasuredBed) => {
    if (!moving) return
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({ id: b.id, px: e.clientX, py: e.clientY, x: b.x_m, y: b.y_m })
  }
  const at = (e: PointerEvent) => ({ x: drag!.x + (e.clientX - drag!.px) / scale, y: drag!.y + (e.clientY - drag!.py) / scale })
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const key = (e: KeyboardEvent, b: MeasuredBed) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (!moving || !d) return
    e.preventDefault()
    move(b.id, b.x_m + d[0] * STEP, b.y_m + d[1] * STEP)
  }

  return <>
    <div className="plan-scroll" ref={box}>
      <div className={`plan ${moving ? 'moving' : ''}`} style={{ width: w * scale, height: h * scale, backgroundSize: `${scale}px ${scale}px` }}>
        {beds.map(b => {
          const f = footprint(b), g = gridOf(b)
          const p = drag?.id === b.id ? { x: Math.max(0, pos.x), y: Math.max(0, pos.y) } : { x: b.x_m, y: b.y_m }
          return (
            <button key={b.id} className={`plan-bed ${b.id === selected ? 'on' : ''}`} aria-pressed={b.id === selected}
              style={{ left: p.x * scale, top: p.y * scale, width: f.w * scale, height: f.h * scale }}
              onClick={() => onSelect(b.id)} onKeyDown={e => key(e, b)}
              onPointerDown={e => { setPos({ x: b.x_m, y: b.y_m }); down(e, b) }}
              onPointerMove={e => drag && setPos(at(e))}
              onPointerCancel={() => setDrag(null)}
              onPointerUp={async e => { if (drag) { const n = at(e); if (snap(n.x) !== drag.x || snap(n.y) !== drag.y) await move(b.id, n.x, n.y); setDrag(null) } }}>
              {plants.filter(q => q.bed_id === b.id && !q.finished_on).map(q => {
                const along = (q.col + 0.5) / g.cols * 100, across = (q.row + 0.5) / g.rows * 100
                return <i key={q.id} style={{ background: cropOf(q.crop).color, left: `${b.rotated ? across : along}%`, top: `${b.rotated ? along : across}%` }} />
              })}
              <span className={b.rotated ? 'side' : ''}>{b.name}</span>
            </button>)
        })}
      </div>
    </div>
    <div className="plan-foot small muted">
      <span>{moving ? 'Drag a bed to where it sits. It snaps to half a metre.' : 'Each square is 1 m. Tap a bed to open it below.'}</span>
      {canEdit && <button className="btn small" onClick={() => setMoving(!moving)}>{moving ? 'Done moving' : 'Move beds'}</button>}
    </div>
    {error && <p className="form-error">{error}</p>}
  </>
}
