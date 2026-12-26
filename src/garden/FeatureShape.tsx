import type { Feature, FeatureKind } from './types'

export const FEATURES: Record<FeatureKind, { name: string; w: number; h: number; tall: number; /** Its shade counts, so its height matters. */ shade?: boolean }> = {
  path: { name: 'Path', w: 3, h: 0.6, tall: 0 }, tree: { name: 'Tree', w: 3, h: 3, tall: 4, shade: true }, hedge: { name: 'Hedge or fence', w: 4, h: 0.6, tall: 1.8, shade: true },
  building: { name: 'Shed or wall', w: 2.4, h: 1.8, tall: 2.4, shade: true }, water: { name: 'Water point', w: 0.6, h: 0.6, tall: 0 }, compost: { name: 'Compost', w: 1.2, h: 1.2, tall: 0 },
}
export const featureName = (f: Feature) => f.name || FEATURES[f.kind].name

/** One thing on the plan from above, from its top left corner. Measurements in cm. */
export function FeatureShape({ kind, w, h }: { kind: FeatureKind; w: number; h: number }) {
  if (kind === 'path') return <><rect width={w} height={h} rx="8" fill="#e9d9b4" stroke="#d3bf92" strokeWidth="4" />
    <g fill="#d6c394">{Array.from({ length: Math.min(60, Math.round(w * h / 2500)) }, (_, i) => <ellipse key={i} cx={((i * 61.8) % 100) / 100 * (w - 24) + 12} cy={((i * 38.2 + 17) % 100) / 100 * (h - 20) + 10} rx="7" ry="5" />)}</g></>
  if (kind === 'tree') return <><ellipse cx={w / 2 + 8} cy={h / 2 + 12} rx={w / 2} ry={h / 2} fill="#4c6a35" fillOpacity=".22" />
    <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill="#6fa84e" />
    <g fill="#83bb5d">{[[.33, .3, .24], [.66, .34, .22], [.36, .68, .22], [.67, .68, .25], [.5, .5, .2]].map(([x, y, r], i) => <ellipse key={i} cx={w * x} cy={h * y} rx={w * r} ry={h * r} />)}</g>
    <circle cx={w / 2} cy={h / 2} r={Math.min(14, w / 8)} fill="#8a6238" /></>
  if (kind === 'hedge') return <><rect x="4" y="7" width={w} height={h} rx="14" fill="#4c6a35" fillOpacity=".22" /><rect width={w} height={h} rx="14" fill="#5f9544" />
    <g fill="#77ad57">{Array.from({ length: Math.max(1, Math.min(60, Math.round(Math.max(w, h) / 45))) }, (_, i, ) => { const n = Math.max(1, Math.min(60, Math.round(Math.max(w, h) / 45))), t = (i + 0.5) / n
      return <circle key={i} cx={w >= h ? w * t : w / 2} cy={w >= h ? h / 2 : h * t} r={Math.max(6, Math.min(w, h) * 0.3)} /> })}</g></>
  if (kind === 'building') return <><rect x="6" y="9" width={w} height={h} fill="#5b4a3a" fillOpacity=".25" /><rect width={w} height={h / 2} fill="#cf7a55" /><rect y={h / 2} width={w} height={h / 2} fill="#b9643f" />
    <path d={`M0 ${h / 2}H${w}`} stroke="#8e4a2d" strokeWidth="4" /><rect width={w} height={h} fill="none" stroke="#8e4a2d" strokeWidth="4" /></>
  if (kind === 'water') return <><ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill="#8fcbe6" stroke="#4b8fb0" strokeWidth="6" /><path d={`M${w / 2} ${h * .2}C${w * .72} ${h * .46} ${w * .72} ${h * .76} ${w / 2} ${h * .76}S${w * .28} ${h * .46} ${w / 2} ${h * .2}Z`} fill="#2f7ba3" /></>
  return <><rect width={w} height={h} rx="4" fill="#7a5a3a" /><rect x="8" y="8" width={w - 16} height={h - 16} fill="#5b4028" /><g fill="#8fb35a">{[[.3, .35], [.62, .3], [.45, .6], [.72, .68], [.28, .72]].map(([x, y], i) => <circle key={i} cx={w * x} cy={h * y} r={Math.min(w, h) * 0.07} />)}</g><rect width={w} height={h} rx="4" fill="none" stroke="#a9835a" strokeWidth="8" /></>
}
