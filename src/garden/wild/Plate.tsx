import { useMemo } from 'react'
import { FLORA } from './flora'
import { FUNGI } from './fungi'
import { INK, Sketch } from './ink'
import type { Feature } from './notes'

const PAPER = '#fdfdfa'
export const hasDrawing = (key: string) => key in FLORA || key in FUNGI

function sketch(key: string) {
  const s = new Sketch()
  ;(FLORA[key] ?? FUNGI[key])?.(s)
  const [x0, y0, x1, y1] = s.bounds()
  return { marks: s.marks, at: s.at, x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

const R = 8.5, GAP = 2 * R + 3
/** Spreads the numbers along the top or bottom edge, in the order of what they point to, so that no two touch. */
function row(spots: { f: Feature; x: number; y: number }[], from: number, to: number) {
  const s = [...spots].sort((a, b) => a.x - b.x), xs: number[] = []
  s.forEach((p, i) => xs.push(Math.max(i ? xs[i - 1] + GAP : from, Math.min(p.x, to))))
  for (let i = s.length - 1, most = to; i >= 0; i--, most = xs[i + 1] - GAP) xs[i] = Math.min(xs[i], most)
  return s.map((p, i) => ({ ...p, tx: xs[i] }))
}

/** The ink drawing of one plant or mushroom, with a number leading to each telling feature. */
export function Plate({ k, name, features = [], active, onActive }: { k: string; name: string; features?: Feature[]; active?: number | null; onActive?: (no: number) => void }) {
  const d = useMemo(() => sketch(k), [k])
  const spots = features.flatMap(f => d.at[f.at] ? [{ f, x: d.at[f.at][0], y: d.at[f.at][1] }] : [])
  const mid = d.y + d.h / 2, room = features.length ? 2 * R + 14 : 5, wide = Math.max(d.w, 120), left = d.x - (wide - d.w) / 2
  // Half go above and half below, by height, so neither edge gets crowded.
  const byHeight = [...spots].sort((a, b) => a.y - b.y), up = new Set(byHeight.slice(0, Math.ceil(spots.length / 2)).filter(p => p.y < mid + d.h * .3).map(p => p.f.no))
  const placed = [...row(spots.filter(p => up.has(p.f.no)), left + R, left + wide - R).map(p => ({ ...p, ty: d.y - room + R + 1 })),
    ...row(spots.filter(p => !up.has(p.f.no)), left + R, left + wide - R).map(p => ({ ...p, ty: d.y + d.h + room - R - 1 }))]
  return <svg className="plate" viewBox={`${left - 4} ${d.y - room} ${wide + 8} ${d.h + 2 * room}`} role="img" aria-label={`Drawing of ${name}${features.length ? ` with ${features.length} numbered features` : ''}`}>
    {d.marks.map((m, i) => m.wash
      ? <g key={i}>{!m.bare && <path d={m.d} fill={PAPER} />}<path d={m.d} fill={m.wash} fillOpacity={m.bare ? .35 : .68} />{!!m.line && <path d={m.d} fill="none" stroke={INK} strokeWidth={m.line} strokeLinejoin="round" />}</g>
      : <path key={i} d={m.d} fill="none" stroke={INK} strokeWidth={m.line} strokeLinecap="round" strokeLinejoin="round" />)}
    {placed.map(p => <g key={p.f.no} className={`tag ${active === p.f.no ? 'on' : ''}`} onClick={() => onActive?.(p.f.no)}>
      <path className="halo" d={`M${p.tx} ${p.ty}L${p.x} ${p.y}`} /><path className="lead" d={`M${p.tx} ${p.ty}L${p.x} ${p.y}`} /><circle className="dot" cx={p.x} cy={p.y} r="2.2" />
      <circle className="no" cx={p.tx} cy={p.ty} r={R} /><text x={p.tx} y={p.ty + 3.9}>{p.f.no}</text></g>)}
  </svg>
}
