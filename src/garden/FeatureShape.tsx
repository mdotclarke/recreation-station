import type { Feature, FeatureKind } from './types'

export const FEATURES: Record<FeatureKind, { name: string; w: number; h: number; tall: number; /** Its shade counts, so its height matters. */ shade?: boolean }> = {
  path: { name: 'Path', w: 3, h: 0.6, tall: 0 }, tree: { name: 'Tree', w: 3, h: 3, tall: 4, shade: true }, hedge: { name: 'Hedge or fence', w: 4, h: 0.6, tall: 1.8, shade: true },
  building: { name: 'Shed or wall', w: 2.4, h: 1.8, tall: 2.4, shade: true }, water: { name: 'Water point', w: 0.6, h: 0.6, tall: 0 }, compost: { name: 'Compost', w: 1.2, h: 1.2, tall: 0 },
}
export const featureName = (f: Feature) => f.name || FEATURES[f.kind].name

const INK = { stroke: '#2b3327', strokeWidth: 2 }
/** One thing on the plan from above, from its top left corner. Measurements in cm. */
export function FeatureShape({ kind, w, h }: { kind: FeatureKind; w: number; h: number }) {
  if (kind === 'path') return <><rect width={w} height={h} fill="#eee7d6" stroke="#8f7654" strokeWidth="2" />
    <g fill="none" stroke="#a9967a" strokeWidth="1.4">{Array.from({ length: Math.min(60, Math.round(w * h / 2500)) }, (_, i) => <ellipse key={i} cx={((i * 61.8) % 100) / 100 * (w - 24) + 12} cy={((i * 38.2 + 17) % 100) / 100 * (h - 20) + 10} rx="7" ry="5" />)}</g></>
  // Trees are drawn as on an old estate plan: a wash, a loose outline and branches.
  if (kind === 'tree') { const r = 1 / 24, edge = Array.from({ length: 24 }, (_, i) => { const at = (t: number, k: number) => `${w / 2 + w / 2 * k * Math.cos(t * 2 * Math.PI)} ${h / 2 + h / 2 * k * Math.sin(t * 2 * Math.PI)}`; return `${i ? '' : `M${at(0, 0.94)}`}Q${at((i + 0.5) * r, 1.06)} ${at((i + 1) * r, 0.94)}` }).join('')
    return <><path d={edge} fill="#a9bd87" fillOpacity=".75" {...INK} /><g fill="none" {...INK} strokeWidth="1.4" strokeLinecap="round">{Array.from({ length: 9 }, (_, i) => { const t = i / 9 * 2 * Math.PI, u = t + 0.22, v = t - 0.2; return <path key={i} d={`M${w / 2} ${h / 2}L${w / 2 + w * 0.36 * Math.cos(t)} ${h / 2 + h * 0.36 * Math.sin(t)}M${w / 2 + w * 0.2 * Math.cos(t)} ${h / 2 + h * 0.2 * Math.sin(t)}L${w / 2 + w * 0.34 * Math.cos(u)} ${h / 2 + h * 0.34 * Math.sin(u)}M${w / 2 + w * 0.24 * Math.cos(t)} ${h / 2 + h * 0.24 * Math.sin(t)}L${w / 2 + w * 0.36 * Math.cos(v)} ${h / 2 + h * 0.36 * Math.sin(v)}`} /> })}</g></> }
  if (kind === 'hedge') { const n = Math.max(1, Math.min(60, Math.round(Math.max(w, h) / 45)))
    return <><rect width={w} height={h} rx="10" fill="#94ab72" {...INK} /><g fill="none" {...INK} strokeWidth="1.3" strokeOpacity=".7">{Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, s = Math.max(6, Math.min(w, h) * 0.3), x = w >= h ? w * t : w / 2, y = w >= h ? h / 2 : h * t; return <path key={i} d={`M${x - s} ${y}q${s / 2} ${-s} ${s} 0t${s} 0`} /> })}</g></> }
  if (kind === 'building') return <><rect width={w} height={h} fill="#e3c6b4" /><path d={`M0 ${h / 2}H${w}V${h}H0Z`} fill="#c99f88" /><path d={`M0 ${h / 2}H${w}${Array.from({ length: Math.min(60, Math.floor(w / 14)) }, (_, i) => `M${(i + 1) * 14} ${h / 2}V${h}`).join('')}`} stroke="#2b3327" strokeOpacity=".45" strokeWidth="1.2" /><rect width={w} height={h} fill="none" {...INK} strokeWidth="2.5" /></>
  if (kind === 'water') return <><ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill="#c3d9df" {...INK} />{[0.68, 0.36].map(k => <ellipse key={k} cx={w / 2} cy={h / 2} rx={w / 2 * k} ry={h / 2 * k} fill="none" stroke="#3f6f80" strokeWidth="1.6" />)}</>
  return <><rect width={w} height={h} fill="#c7ad8b" {...INK} strokeWidth="2.5" /><rect x="8" y="8" width={w - 16} height={h - 16} fill="#a88b66" {...INK} strokeWidth="1.2" /><g fill="none" {...INK} strokeWidth="1.3">{[[.3, .35], [.62, .3], [.45, .6], [.72, .68], [.28, .72]].map(([x, y], i) => <path key={i} d={`M${w * x - 8} ${h * y}q8 -9 16 0q-8 7 -16 0`} />)}</g></>
}
