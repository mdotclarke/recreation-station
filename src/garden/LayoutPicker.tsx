import { useId, useState } from 'react'
import { BedShape, GroundDefs } from './BedShape'
import { Stepper } from './controls'
import { LAYOUTS, slotsFor, type LayoutId, type Slot } from './gardenLayouts'

function Mini({ slots, w, h }: { slots: Slot[]; w: number; h: number }) {
  const id = useId().replace(/\W/g, '')
  return <svg viewBox={`-20 -20 ${w * 100 + 40} ${h * 100 + 40}`} aria-hidden="true"><GroundDefs id={id} />
    <rect x="-20" y="-20" width={w * 100 + 40} height={h * 100 + 40} rx="30" fill={`url(#${id}-path)`} />
    {slots.map((s, i) => <g key={i} transform={`translate(${s.x * 100} ${s.y * 100})`}><BedShape id={id} w={s.w * 100} h={s.h * 100} bed={{ shape: s.round ? 'round' : 'rect', edging: s.open ? 'none' : 'wood' }} /></g>)}</svg>
}

/** Sets the growing space and tries ready-made layouts. The plan behind shows the choice until it is kept or dropped. */
export function LayoutPicker({ plot, chosen, problem, onPlot, onChoose, onKeep, onCancel, summary }: {
  plot: { w: number; h: number }; chosen: LayoutId | null; problem: string | null; summary: string | null
  onPlot: (w: number, h: number) => void; onChoose: (id: LayoutId, slots: Slot[]) => void; onKeep: () => void; onCancel: () => void
}) {
  const [bed, setBed] = useState(1.2)
  const [path, setPath] = useState(0.5)
  const choose = (id: LayoutId, p = plot, b = bed, w = path) => onChoose(id, slotsFor(id, p.w, p.h, b, w))
  const resize = (w: number, h: number) => { onPlot(w, h); if (chosen) choose(chosen, { w, h }) }
  return <div className="layouts">
    <div className="steppers">
      <Stepper label="Space across" value={plot.w} min={1} max={60} step={0.5} onChange={w => resize(w, plot.h)} />
      <Stepper label="Space down" value={plot.h} min={1} max={60} step={0.5} onChange={h => resize(plot.w, h)} />
      <Stepper label="Bed width" value={bed} min={0.4} max={3} step={0.1} onChange={b => { setBed(b); if (chosen) choose(chosen, plot, b) }} />
      <Stepper label="Path width" value={path} min={0.3} max={2} step={0.1} onChange={w => { setPath(w); if (chosen) choose(chosen, plot, bed, w) }} />
    </div>
    <p className="muted small">Most people can reach 60 cm, so 1.2 m suits a bed you can get to from both sides.</p>
    <div className="layout-grid">{LAYOUTS.map(l => {
      const slots = slotsFor(l.id, plot.w, plot.h, bed, path), beds = slots.filter(s => !s.open)
      return <button key={l.id} className={chosen === l.id ? 'on' : ''} aria-pressed={chosen === l.id} onClick={() => choose(l.id)}>
        <Mini slots={slots} w={plot.w} h={plot.h} /><strong>{l.name}</strong><span className="muted small">{l.about}</span>
        <span className="small">{beds.length ? `${beds.length} ${beds.length === 1 ? 'bed' : 'beds'}, ` : ''}{Math.round(slots.reduce((n, s) => n + s.w * s.h * (s.round ? 0.785 : 1), 0))} m² to plant</span></button>
    })}</div>
    {problem && <p className="notice small warn" role="alert">{problem}</p>}
    <div className="keep-bar">{summary && <span className="small">{summary}</span>}<span style={{ flex: 1 }} />
      <button className="btn ghost" onClick={onCancel}>{chosen ? 'Cancel' : 'Close'}</button>
      {chosen && <button className="btn primary" disabled={!!problem} onClick={onKeep}>Use this layout</button>}</div>
  </div>
}
