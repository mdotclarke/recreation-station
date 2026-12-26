import type { ReactNode } from 'react'
import type { Crop, Shape } from './crops'

/** Plants drawn from above, for the garden plan and the beds. Each fills a 100 by 100 box. */
const LIGHT = '#aadb74', MID = '#7dc055', DARK = '#57a044'
const leaf = (l: number, w: number) => `M0 0C${w} ${-l * 0.25} ${w} ${-l * 0.8} 0 ${-l}C${-w} ${-l * 0.8} ${-w} ${-l * 0.25} 0 0Z`
const ring = (n: number, l: number, w: number, fill: string, turn = 0, vein = false) =>
  Array.from({ length: n }, (_, i) => <g key={`${l}-${i}`} transform={`rotate(${turn + i * 360 / n})`}>
    <path d={leaf(l, w)} fill={fill} stroke="#2f5a26" strokeOpacity=".18" strokeWidth="1" />{vein && <path d={`M0 -6V${-l * 0.82}`} stroke="#fff" strokeOpacity=".5" strokeWidth="1.8" strokeLinecap="round" />}</g>)
const dots = (n: number, at: number, r: number, fill: string, turn = 0) => Array.from({ length: n }, (_, i) => {
  const a = (turn + i * 360 / n) * Math.PI / 180
  return <g key={`d${i}`}><circle cx={at * Math.sin(a)} cy={-at * Math.cos(a)} r={r} fill={fill} /><circle cx={at * Math.sin(a) - r * 0.3} cy={-at * Math.cos(a) - r * 0.3} r={r * 0.28} fill="#fff" fillOpacity=".6" /></g>
})
const bushy = (l = 48, w = 17, n = 7) => <>{ring(n, l, w, DARK)}{ring(n - 1, l * 0.68, w * 0.75, MID, 25)}{ring(5, l * 0.38, w * 0.5, LIGHT, 10)}</>

const TOPS: Record<Shape, (c: string) => ReactNode> = {
  round: c => <>{bushy()}{dots(5, 25, 7.5, c, 20)}</>,
  long: c => <>{bushy()}{dots(6, 27, 6, c, 12)}</>,
  berry: c => <>{bushy(46, 19, 6)}{dots(6, 22, 5.5, c, 30)}</>,
  pod: c => <>{bushy(46, 13, 8)}{dots(5, 24, 5, c, 15)}</>,
  gourd: c => <>{ring(6, 49, 24, DARK, 0, true)}{ring(4, 30, 15, MID, 35)}{dots(3, 24, 9, c, 60)}</>,
  cob: c => <>{ring(6, 49, 9, DARK, 0, true)}{ring(5, 32, 8, LIGHT, 30, true)}<circle r="7" fill={c} /></>,
  tuber: () => <>{bushy(47, 15, 8)}{dots(5, 20, 4, '#fff7ec', 10)}</>,
  nut: c => <>{bushy(49, 20, 8)}{dots(4, 26, 6, c, 40)}</>,
  leaf: c => <>{ring(8, 48, 15, c, 0, true)}{ring(6, 30, 11, LIGHT, 22, true)}</>,
  head: c => <><circle r="45" fill={c} fillOpacity=".55" />{ring(7, 48, 22, c, 0, true)}{ring(5, 30, 18, LIGHT, 18)}<circle r="13" fill="#eaf5d2" /><path d="M-8 2C-3 -8 5 -8 8 0M-5 5C0 -1 4 -1 6 4" fill="none" stroke={MID} strokeWidth="1.8" strokeLinecap="round" /></>,
  root: c => <>{ring(9, 48, 7, MID)}{ring(7, 32, 6, LIGHT, 20)}<circle r="10" fill={c} /><circle r="4" fill={DARK} /></>,
  bulb: c => <>{ring(7, 49, 5, MID)}{ring(5, 34, 4.5, LIGHT, 28)}<circle r="10" fill={c} stroke="#fff" strokeOpacity=".5" strokeWidth="2" /></>,
  herb: c => <>{ring(11, 46, 8, c)}{ring(9, 32, 7, MID, 15)}{ring(6, 18, 6, LIGHT, 5)}</>,
  flower: c => <>{ring(8, 47, 12, MID)}{Array.from({ length: 5 }, (_, i) => <g key={i} transform={`rotate(${i * 72}) translate(0 -24)`}>{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cy="-6" rx="4.6" ry="6.5" fill={c} transform={`rotate(${a})`} />)}<circle r="3" fill="#ffe48a" /></g>)}</>,
  stalk: c => <>{ring(7, 49, 17, DARK, 0)}{Array.from({ length: 7 }, (_, i) => <path key={i} d="M0 -4V-34" transform={`rotate(${i * 360 / 7})`} stroke={c} strokeWidth="6" strokeLinecap="round" />)}</>,
}

/** Put the drawings on the page once, then place each with <PlantTop>. */
export function TopDefs({ id, crops }: { id: string; crops: Crop[] }) {
  return <defs>{[...new Map(crops.map(c => [c.key, c])).values()].map(c =>
    <symbol key={c.key} id={`${id}-${c.key}`} viewBox="-50 -50 100 100">{TOPS[c.shape](c.color)}</symbol>)}</defs>
}
export function PlantTop({ id, crop, x, y, r, turn = 0 }: { id: string; crop: Crop; x: number; y: number; r: number; turn?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${turn})`}><ellipse cx={r * 0.08} cy={r * 0.12} rx={r * 0.86} ry={r * 0.86} fill="#3b2a16" fillOpacity=".22" />
    <use href={`#${id}-${crop.key}`} x={-r} y={-r} width={2 * r} height={2 * r} /></g>
}
/** A steady "random" turn, so that a row of plants doesn't look stamped. */
export const turnOf = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 997; return h % 360 }
