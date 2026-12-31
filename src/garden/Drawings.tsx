/**
 * Garden plants drawn in ink with a loose watercolour wash, in the manner of a botanical plate.
 * Every plant grows up from (0, 0). The wash sits a little off the line, as it does in a hand-coloured print.
 */
type Art = { wash: { d: string; c: string }[]; ink: string; fine: string }
const RAD = Math.PI / 180
const n = (v: number) => Math.round(v * 10) / 10
/** A point `along` a line that sets off from (x, y) at an angle (0 is up) and `aside` it. */
const from = (x: number, y: number, angle: number, along: number, aside = 0) => {
  const s = Math.sin(angle * RAD), c = Math.cos(angle * RAD)
  return `${n(x + along * s + aside * c)} ${n(y - along * c + aside * s)}`
}
const plate = (): Art => ({ wash: [], ink: '', fine: '' })
/** A steady wobble, so that no two leaves match but every visit looks the same. */
const wobble = (i: number, by: number) => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return ((v - Math.floor(v)) * 2 - 1) * by }

const GREEN = '#8ba36a', SAGE = '#a3b38d', DEEP = '#6d8a58', ROSE = '#c4545a', PLUM = '#8a74a8', OCHRE = '#d9ab4a', EARTH = '#c7a27c'

function leaf(a: Art, x: number, y: number, angle: number, l: number, w: number, c = GREEN, veins = 4) {
  const p = (along: number, aside: number) => from(x, y, angle, along * l, aside * w)
  const d = `M${p(0, 0)}C${p(.18, .75)} ${p(.62, .62)} ${p(1, .06)}C${p(.66, -.5)} ${p(.2, -.7)} ${p(0, 0)}Z`
  a.wash.push({ d, c }); a.ink += d
  a.fine += `M${p(0, 0)}Q${p(.5, .07)} ${p(.94, .05)}`
  for (let i = 1; i <= veins; i++) { const t = i / (veins + 1.3); a.fine += `M${p(t, .04)}Q${p(t + .1, .2)} ${p(t + .19, .36 * (1.15 - t))}M${p(t, .04)}Q${p(t + .1, -.16)} ${p(t + .18, -.33 * (1.15 - t))}` }
}
function blob(a: Art, x: number, y: number, r: number, c: string) {
  const d = `M${n(x - r)} ${n(y)}C${n(x - r)} ${n(y - 1.3 * r)} ${n(x + r)} ${n(y - 1.35 * r)} ${n(x + r)} ${n(y)}C${n(x + r)} ${n(y + 1.3 * r)} ${n(x - r)} ${n(y + 1.25 * r)} ${n(x - r)} ${n(y)}Z`
  a.wash.push({ d, c }); a.ink += d
  if (r > 4) a.fine += `M${n(x + r * .35)} ${n(y + r * .6)}Q${n(x + r * .75)} ${n(y + r * .2)} ${n(x + r * .6)} ${n(y - r * .4)}M${n(x + r * .1)} ${n(y + r * .78)}Q${n(x + r * .5)} ${n(y + r * .5)} ${n(x + r * .45)} ${n(y)}`
}

function bean() {
  const a = plate()
  a.ink += 'M0 0C-3 -40 4 -80 0 -128M0 -128C-2 -134 3 -139 8 -141'
  ;[[-18, -58, 38], [-34, 56, 40], [-56, -62, 38], [-76, 54, 34], [-94, -50, 30], [-110, 44, 26], [-122, -28, 20]].forEach(([y, g, l], i) => { leaf(a, 0, y, g, l, l * .46, i % 2 ? SAGE : GREEN); if (i < 5) leaf(a, 0, y, g * .35 - 8 * Math.sign(g), l * .72, l * .34, DEEP, 3) })
  for (const [x, y, s] of [[3, -46, 1], [-2, -68, -1]]) { const d = `M${x} ${y}q${8 * s} 2 ${10 * s} 14q${1 * s} 16 ${-2 * s} 27q${-8 * s} -8 ${-9 * s} -22q0 -10 ${1 * s} -19Z`; a.wash.push({ d, c: DEEP }); a.ink += d; a.fine += `M${x + 5 * s} ${y + 12}q${3 * s} 3 0 7M${x + 5 * s} ${y + 21}q${3 * s} 3 0 7` }
  return a
}
function garlic() {
  const a = plate()
  a.ink += 'M0 0C2 -50 -4 -100 2 -142'
  for (const [g, l] of [[-32, 92], [28, 84], [-14, 108], [13, 70]]) { const d = `M${from(0, -2, g, 0, -3)}Q${from(0, -2, g, l * .6, -5)} ${from(0, -2, g * 1.7, l)}Q${from(0, -2, g, l * .55, 4)} ${from(0, -2, g, 0, 3)}Z`; a.wash.push({ d, c: SAGE }); a.ink += d; a.fine += `M0 -2Q${from(0, -2, g, l * .57)} ${from(0, -2, g * 1.65, l * .9)}` }
  for (let i = 0; i < 40; i++) { const g = -150 + i * 300 / 39, l = 15 + wobble(i, 6), p = from(2, -140, g, l).split(' ').map(Number); a.fine += `M2 -140L${p.join(' ')}`; blob(a, p[0], p[1], 2.7, PLUM) }
  return a
}
function lavender() {
  const a = plate()
  ;[[-15, 104], [-5, 124], [6, 112], [17, 94]].forEach(([g, l], k) => {
    a.ink += `M0 0Q${from(0, 0, g * .4, l * .5)} ${from(0, 0, g, l)}`
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const at = from(0, 0, g, l - 30 + i * 6).split(' ').map(Number); leaf(a, at[0], at[1], g + s * (38 - i * 3) + wobble(i + k, 6), 8.5 - i * .4, 5, PLUM, 0) }
    leaf(a, ...(from(0, 0, g * .45, l * .3).split(' ').map(Number) as [number, number]), g - 32, 24, 5, SAGE, 0); leaf(a, ...(from(0, 0, g * .45, l * .22).split(' ').map(Number) as [number, number]), g + 34, 26, 5, SAGE, 0)
  })
  return a
}
function poppy() {
  const a = plate()
  a.ink += 'M0 0C-6 -40 6 -76 -2 -112M0 -20C10 -46 18 -60 27 -76C31 -84 30 -90 25 -92M-2 -40C-12 -52 -20 -58 -24 -70'
  for (const [d, c] of [['M-2 -112C-26 -108 -36 -124 -27 -138C-14 -146 -4 -132 -2 -118C2 -134 14 -146 25 -136C33 -122 20 -108 -2 -112Z', ROSE], ['M-2 -112C-14 -116 -20 -128 -13 -143C-4 -150 8 -150 14 -141C16 -128 8 -116 -2 -112Z', '#d0686a']]) { a.wash.push({ d, c }); a.ink += d }
  for (let i = 0; i < 9; i++) a.fine += `M-1 -115Q${from(-1, -115, -52 + i * 13, 12)} ${from(-1, -115, -62 + i * 15, 25 + wobble(i, 3))}`
  for (let i = 0; i < 9; i++) a.ink += `M-1 -116L${from(-1, -116, -60 + i * 15, 8)}`
  blob(a, 25, -87, 6, SAGE); blob(a, -24, -77, 6.5, GREEN); a.ink += 'M-30 -84h12M-27 -84l3 -3l3 3'
  for (const [y, g, l] of [[-8, -48, 44], [-6, 52, 40], [-24, -34, 34]]) { a.ink += `M0 ${y}Q${from(0, y, g * .8, l * .5)} ${from(0, y, g, l)}`; for (let i = 1; i < 5; i++) for (const s of [-1, 1]) { const at = from(0, y, g * .92, l * i / 5).split(' ').map(Number); leaf(a, at[0], at[1], g + s * 48, 15 - i * 1.6, 6, i % 2 ? GREEN : DEEP, 0) } }
  return a
}
function fennel() {
  const a = plate()
  a.ink += 'M0 0C3 -50 -3 -96 1 -138M1 -70C8 -90 20 -100 30 -116M0 -50C-8 -72 -20 -84 -29 -98'
  for (const [x, y, r] of [[1, -138, 24], [30, -116, 17], [-29, -98, 16]]) for (let i = 0; i < 9; i++) { const g = -72 + i * 18, p = from(x, y, g, r + wobble(i, 2)).split(' ').map(Number); a.fine += `M${x} ${y}Q${from(x, y, g * .7, r * .6)} ${p.join(' ')}`; for (let j = 0; j < 5; j++) { const q = from(p[0], p[1], g - 64 + j * 32, 4.6).split(' ').map(Number); a.fine += `M${p.join(' ')}L${q.join(' ')}`; blob(a, q[0], q[1], 1.5, OCHRE) } }
  for (const [y, g, l] of [[-14, -46, 44], [-26, 44, 46], [-46, 60, 30]]) for (let i = 1; i < 9; i++) { const at = from(0, y, g, l * i / 8).split(' ').map(Number); if (i === 8) a.ink += `M0 ${y}L${at.join(' ')}`; for (const s of [-1, 1]) { const e = from(at[0], at[1], g + s * 40, 16 - i * 1.2); a.fine += `M${at.join(' ')}L${e}`; a.wash.push({ d: `M${at.join(' ')}L${e}L${from(at[0], at[1], g + s * 22, 13 - i)}Z`, c: SAGE }) } }
  return a
}
function strawberry() {
  const a = plate()
  for (const [x, y, g] of [[-26, -40, -40], [22, -52, 24], [-2, -66, -6]]) { a.ink += `M0 0Q${n(x * .3)} ${n(y * .7)} ${x} ${y}`; for (const [s, l] of [[-62, 24], [0, 29], [62, 24]]) leaf(a, x, y, g + s, l, l * .62, s ? GREEN : SAGE, 4) }
  for (const [x, y] of [[36, -20], [-34, -14]]) { a.ink += `M0 0Q${x * .6} ${y * 2.6} ${x} ${y}`; const d = `M${x} ${y}C${x + 10} ${y - 2} ${x + 9} ${y + 9} ${x} ${y + 15}C${x - 9} ${y + 9} ${x - 10} ${y - 2} ${x} ${y}Z`; a.wash.push({ d, c: ROSE }); a.ink += d; for (let i = 0; i < 6; i++) a.fine += `M${x - 4 + (i % 3) * 4} ${y + 4 + Math.floor(i / 3) * 4}v1.4`; for (const g of [-70, -30, 30, 70, 180]) leaf(a, x, y, g, 6, 3, DEEP, 0) }
  return a
}
function tomato() {
  const a = plate()
  a.ink += 'M0 0C6 -40 -6 -84 2 -132M1 -92C14 -98 24 -92 30 -80C32 -72 32 -66 31 -60M-1 -54C-14 -60 -22 -56 -26 -46'
  for (const [x, y, r, c] of [[24, -76, 8, ROSE], [36, -64, 7, ROSE], [27, -55, 6.5, OCHRE], [-26, -39, 8.5, ROSE], [-17, -28, 6, GREEN]] as [number, number, number, string][]) { blob(a, x, y, r, c); for (const g of [-80, -35, 0, 35, 80]) a.ink += `M${x} ${y - r}L${from(x, y - r, g, 4.5)}` }
  for (const [y, g, l] of [[-20, 58, 42], [-40, -100, 6], [-70, -56, 46], [-112, 50, 38], [-122, -44, 34]]) { if (l < 10) continue; a.ink += `M0 ${y}Q${from(0, y, g * .8, l * .5)} ${from(0, y, g, l)}`; for (let i = 1; i < 4; i++) for (const s of [-1, 1]) { const at = from(0, y, g * .92, l * i / 3.6).split(' ').map(Number); leaf(a, at[0], at[1], g + s * 56, 17 - i * 2, 8, s > 0 ? GREEN : DEEP, 2) } ; leaf(a, ...(from(0, y, g, l * .92).split(' ').map(Number) as [number, number]), g, 20, 10, GREEN, 3) }
  return a
}
function parasol() {
  const a = plate()
  for (const [x, h, w] of [[0, 78, 30], [30, 38, 15]]) {
    const cap = `M${x - w} ${-h + w * .1}C${x - w * .8} ${-h - w * .55} ${x - w * .25} ${-h - w * .72} ${x} ${-h - w * .74}C${x + w * .25} ${-h - w * .72} ${x + w * .8} ${-h - w * .55} ${x + w} ${-h + w * .1}C${x + w * .5} ${-h + w * .22} ${x - w * .5} ${-h + w * .22} ${x - w} ${-h + w * .1}Z`; a.wash.push({ d: cap, c: EARTH }); a.ink += cap
    for (let i = 0; i < 15; i++) { const t = wobble(i, .62); a.fine += `M${n(x + t * w)} ${n(-h - w * (.08 + (.5 - Math.abs(t) * .5) * Math.abs(wobble(i * 3, 1))))}q1.5 -1.6 3 0` }
    for (let i = -7; i < 8; i++) a.fine += `M${n(x + i * w / 8)} ${n(-h + w * (.17 - Math.abs(i) * .008))}L${n(x + i * w / 26)} ${n(-h + w * .06)}`
    const stem = `M${x - w * .1} 0C${x - w * .06} ${-h * .4} ${x - w * .07} ${-h * .7} ${x - w * .06} ${-h + w * .2}H${x + w * .06}C${x + w * .07} ${-h * .7} ${x + w * .08} ${-h * .4} ${x + w * .13} 0Z`; a.wash.push({ d: stem, c: '#e6d8c0' }); a.ink += stem
    const ring = `M${n(x - w * .2)} ${n(-h * .66)}q${n(w * .2)} ${n(w * .16)} ${n(w * .4)} 0q${n(-w * .2)} ${n(-w * .12)} ${n(-w * .4)} 0Z`; a.ink += ring
  }
  return a
}

const PLANTS = { bean: bean(), garlic: garlic(), lavender: lavender(), poppy: poppy(), fennel: fennel(), strawberry: strawberry(), tomato: tomato(), parasol: parasol() }
type Plant = keyof typeof PLANTS
const ROW: [Plant, number, number][] = [['strawberry', 46, .8], ['fennel', 122, .9], ['poppy', 196, .92], ['bean', 268, .98], ['garlic', 342, .9], ['tomato', 416, 1], ['lavender', 486, .98], ['parasol', 542, .85]]

/** A row of plants growing out of the line beneath them. */
export function Border({ plants = ROW, width = 596 }: { plants?: [Plant, number, number][]; width?: number }) {
  return <svg className="drawing" viewBox={`0 0 ${width} 156`} aria-hidden="true" preserveAspectRatio="xMaxYMax meet">{plants.map(([k, x, s]) => { const a = PLANTS[k]
    return <g key={k} transform={`translate(${x} 156) scale(${s})`}>
      <g transform="translate(1.4 .9)" fillOpacity=".62">{a.wash.map((w, i) => <path key={i} d={w.d} fill={w.c} />)}</g>
      <path d={a.ink} fill="none" stroke="#2b3327" strokeWidth=".6" strokeLinejoin="round" strokeLinecap="round" /><path d={a.fine} fill="none" stroke="#2b3327" strokeWidth=".32" strokeLinecap="round" strokeOpacity=".75" /></g> })}</svg>
}
