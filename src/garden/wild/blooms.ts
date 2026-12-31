import { go, range, wob, type Pt, type Sketch } from './ink'
import { GREEN, leaf, PALE, type Simple } from './leaves'

/** Each draws a flower or fruit around (0, 0), about 30 across, and names it. */
export type Bit = (s: Sketch) => void
type Petal = 'round' | 'notch' | 'split' | 'narrow' | 'star' | 'wedge'

export const petals = (n: number, r: number, shape: Petal, c: string, { eye = '#e3bd3c', eyeR = .2, stamens = 0, sepals = 0, stripes = 0, cone = false } = {}): Bit => s => {
  if (sepals) for (const i of range(n)) leaf(s, 0, 0, (i + .5) * 360 / n, r * sepals, { w: .3, veins: 'mid', hairy: cone, c: GREEN })
  for (const i of range(n)) {
    const a = i * 360 / n, w = r * Math.sin(Math.PI / n) * (shape === 'narrow' ? .62 : shape === 'star' ? .95 : n === 4 ? .8 : .98)
    const P = (l: number, o: number) => go(0, 0, a, l * r, o * w)
    if (shape === 'split') for (const d of [-1, 1]) s.fill([P(.1, 0), P(.5, d * .7), P(.9, d * .95), P(1, d * .62), P(.7, d * .22)], c)
    else s.fill(shape === 'star' ? [P(.05, 0), P(.35, .8), P(.7, .55), P(1, 0), P(.7, -.55), P(.35, -.8)] : shape === 'notch' ? [P(.1, 0), P(.5, .7), P(.88, .9), P(1, .45), P(.86, 0), P(1, -.45), P(.88, -.9), P(.5, -.7)] : shape === 'wedge' ? [P(.1, 0), P(.55, .42), P(.95, .85), P(.98, .4), P(.9, 0), P(.98, -.4), P(.95, -.85), P(.55, -.42)] : [P(.08, 0), P(.45, .72), P(.85, .82), P(1, 0), P(.85, -.82), P(.45, -.72)], c)
    if (stripes) s.hatch(range(stripes).map(j => { const o = (j / Math.max(1, stripes - 1) * 2 - 1) * .5; return [P(.2, o * .3), P(.85, o)] as Pt[] }), .9)
    else s.hatch([[P(.25, 0), P(.65, .06)], [P(.3, .2), P(.6, .3)]], .3)
  }
  if (cone) { s.fill([[-r * .1, 0], [0, -r * .26], [r * .1, 0], [0, r * .3]], '#4b3352'); s.oval(0, 0, r * .16, r * .12, '#fff', .5) } else s.oval(0, 0, r * eyeR, r * eyeR, eye, .7)
  if (stamens) for (const i of range(stamens)) { const [x, y] = go(0, 0, i * 360 / stamens + 8, r * .48); s.hatch([[[0, 0], [x, y]]], .4); s.oval(x, y, 1.3, 1.3, eye, .4) }
  s.name('flower', r * .6, -r * .55); s.name('centre', 0, 0)
}
export const daisy = (r: number, c = '#fdfcf6', rays = 26): Bit => s => {
  for (const i of range(rays)) { const a = i * 360 / rays; s.fill([go(0, 0, a, r * .3), go(0, 0, a, r * .7, r * .09), go(0, 0, a, r * (1 + wob(i) * .05)), go(0, 0, a, r * .7, -r * .09)], i % 5 ? c : '#f3d9dc', { line: .55 }) }
  s.oval(0, 0, r * .36, r * .36, '#e9bd35'); s.hatch(range(40).map(i => { const p = go(0, 0, i * 137.5, r * .33 * Math.sqrt(i / 40)); return [p, [p[0] + .7, p[1]]] as Pt[] }), .8); s.name('flower', r * .75, -r * .4); s.name('centre', 0, 0)
}
/** A dandelion-like head from the side. */
export const tuft = (r: number, c = '#edc02f', bracts = true): Bit => s => {
  s.fill([[-r * .32, 0], [-r * .36, r * .5], [0, r * .72], [r * .36, r * .5], [r * .32, 0]], GREEN)
  if (bracts) for (const d of [-1, 0, 1]) s.fill([[d * r * .22 - 2, r * .45], [d * r * .5, r * .95], [d * r * .22 + 2, r * .5]], PALE, { line: .5 })
  for (const i of range(23)) { const a = -96 + i * 192 / 22, l = r * (.95 + wob(i) * .1); s.fill([go(0, 0, a, r * .1, -1), go(0, 0, a, l, -r * .06), go(0, 0, a, l + 1.5), go(0, 0, a, l, r * .06), go(0, 0, a, r * .1, 1)], c, { smooth: false, line: .5 }) }
  for (const i of range(13)) { const a = -70 + i * 140 / 12; s.line([[0, 0], go(0, 0, a, r * .55)], .45) }
  s.name('flower', r * .5, -r * .6); s.name('bracts', r * .35, r * .8)
}
/** Rays from one point, each ending in a cluster: an umbrella of flowers, or berries. */
export const umbrella = (r: number, c: string, { rays = 11, flat = .5, dot = 2, each = 9, stalk = '#9ab07a', down = false, name = 'flower' } = {}): Bit => s => {
  const k = down ? -1 : 1, foot: Pt = [0, r * .7 * k]
  s.line([[0, r * 1.25 * k], foot], 1.6)
  const ends = range(rays).map(i => { const u = i / (rays - 1) * 2 - 1; return [u * r, (-r * flat * Math.sqrt(1 - u * u * .8) + r * .25 + (i % 2) * r * .13) * k] as Pt })
  for (const e of ends) { s.fill([[foot[0] - .8, foot[1]], [e[0], e[1]], [foot[0] + .8, foot[1]]], stalk, { smooth: false, line: .5 }) }
  ends.forEach((e, i) => range(each).forEach(j => { const a = j * 137.5 + i * 40, q = go(e[0], e[1], a, Math.sqrt(j / each) * r * .17); s.oval(q[0], q[1] * 1, dot, dot * .92, c, .5) }))
  s.name(name, ends[rays - 2][0], ends[rays - 2][1]); s.name('rays', r * .25, r * .36 * k)
}
/** Stars or balls on stalks from one point, in a round head. */
export const starball = (r: number, c: string): Bit => s => {
  s.line([[0, 0], [0, r * 1.6]], 1.8)
  for (const i of range(13)) { const a = i * 137.5, l = r * (.45 + .5 * Math.sqrt(i / 13)), [x, y] = go(0, 0, a, l); if (Math.abs(a % 360 - 180) < 22) continue; s.line([[0, 0], [x, y]], .5); const m = s.inset(x, y, 1); petals(6, r * .34, 'star', c, { eye: '#b8c878', eyeR: .16 })(m) }
  s.name('flower', r * .6, -r * .55)
}
/** Tiny flowers packed up a stalk. */
export const spike = (h: number, c: string, { w = 5, dot = 1.8, loose = 0, bend = 0, tail = 0 } = {}): Bit => s => {
  const P = (t: number): Pt => [bend * t * t, -h * t]
  s.line([[0, h * .15], P(0), P(.5), P(1)], 1.2)
  for (const i of range(Math.round(h * (loose ? .9 : 1.5)))) { const t = i / (h * (loose ? .9 : 1.5)), [x, y] = P(t), k = w * (1.1 - t * .8); s.oval(x + wob(i) * k, y + wob(i + 40) * 2, dot, dot * .85, c, .4) }
  if (tail) s.hatch(range(20).map(i => { const [x, y] = P(.15 + i * .04); return [[x, y], [x + (i % 2 ? 1 : -1) * (w + tail), y - 2]] as Pt[] }), .4)
  s.name('flower', ...P(.55))
}
const bell = (s: Sketch, x: number, y: number, k: number, c: string, long = 1, spots = false, tilt = 0) => {
  const p = (l: number, o: number) => go(x, y, 180 + tilt, l * k, o * k)
  s.fill([p(0, -.18), p(.25 * long, -.42), p(.7 * long, -.45), p(1 * long, -.62), p(1.08 * long, -.2), p(1.02 * long, 0), p(1.08 * long, .2), p(1 * long, .62), p(.7 * long, .45), p(.25 * long, .42), p(0, .18)], c)
  if (spots) s.hatch(range(9).map(i => { const q = p(.98 * long + wob(i) * .06, wob(i * 3) * .42); return [q, [q[0] + 1, q[1]]] as Pt[] }), 1.4)
  else s.hatch([[p(.2, 0), p(.8 * long, 0)]], .3)
}
/** Bells along one side of an arching stalk. */
export const lily = (h: number, c = '#fdfdf6'): Bit => s => { const P = (t: number): Pt => [22 * t * t, -h * t + 10 * t * t]; s.line([P(-.1), P(.3), P(.65), P(1)], 1.3); for (const i of range(6)) { const [x, y] = P(.3 + i * .14); s.line([[x, y], [x + 7, y + 1], [x + 8, y + 4]], .7); bell(s, x + 8, y + 3, 10 - i * .8, c) } s.name('flower', ...go(...P(.44), 120, 14)) }
export const foxbells = (h: number, c = '#b9679e'): Bit => s => { s.line([[0, h * .2], [0, -h]], 2); for (const i of range(7)) { const y = -i * h * .13, d = i % 2 ? 1 : -1, k = 15 - i * 1.6; bell(s, d * 3, y - 4, k, c, 1.6, true, d * -34) } for (const i of range(4)) s.oval(wob(i) * 2, -h * .9 - i * 3, 2.6 - i * .4, 2.2, GREEN, .5); s.name('flower', 16, h * .02) }
export const bellspike = (h: number, c: string): Bit => s => { s.line([[0, h * .1], [0, -h]], 1.6); for (const i of range(26)) { const t = i / 26; bell(s, (i % 2 ? 1 : -1) * (2.4 + wob(i)), -h * t - 2, 6 * (1.05 - t * .55), c, 1.1, false, (i % 2 ? -1 : 1) * 30) } s.name('flower', 5, -h * .35) }
export const urns = (c = '#f7f1dd'): Bit => s => { for (const [x, y, sx] of [[-16, 6, -9], [-5, 14, -3], [7, 10, 4], [18, 4, 10], [1, -2, 1]]) { s.line([[0, -24], [sx, -8], [x, y]], .8); s.fill([[x - 2, y], [x - 6.5, y + 6], [x - 5.5, y + 12], [x - 2.5, y + 14], [x - 4, y + 16], [x + 4, y + 16], [x + 2.5, y + 14], [x + 5.5, y + 12], [x + 6.5, y + 6], [x + 2, y]], c) } s.name('flower', 18, 12) }
/** Pea flowers in a hanging bunch. */
export const peas = (h: number, c: string, eye = '#d9cf6a'): Bit => s => {
  s.line([[0, -h * .1], [1, h * .5], [0, h]], 1.2)
  for (const i of range(11)) { const t = i / 11, d = i % 2 ? 1 : -1, k = 13.5 * (1.05 - t * .62), x = d * (2 + k * .55), y = h * t; s.line([[0, y - 2], [x * .6, y]], .6); s.fill([[x - d * k * .4, y], [x - d * k * .1, y - k * .75], [x + d * k * .7, y - k * .55], [x + d * k * .55, y + k * .15]], c); s.fill([[x - d * k * .3, y + 1], [x + d * k * .5, y - k * .1], [x + d * k * .75, y + k * .45], [x + d * k * .1, y + k * .6]], c); s.oval(x, y - k * .2, 1, 1, eye, .3) }
  s.name('flower', 13, h * .2)
}
/** A lipped flower of the mint family, from the side. */
export const lipped = (r: number, c: string, spots = true): Bit => s => {
  s.fill([[-r * .95, r * .2], [-r * .75, -r * .14], [-r * .3, -r * .12], [-r * .3, r * .36], [-r * .75, r * .42]], GREEN)
  s.fill([[-r * .4, -r * .05], [0, -r * .25], [r * .4, -r * .62], [r * .6, -r * .42], [r * .35, -r * .05], [r * .62, r * .2], [r * .95, r * .55], [r * .6, r * .82], [r * .28, r * .5], [0, r * .22], [-r * .4, r * .26]], c)
  if (spots) s.hatch(range(7).map(i => { const x = r * (.35 + Math.abs(wob(i)) * .3), y = r * (.3 + Math.abs(wob(i + 5)) * .25); return [[x, y], [x + 1, y]] as Pt[] }), 1.2)
  s.hatch([[[r * .1, -r * .12], [r * .62, -r * .2]], [[r * .1, -r * .05], [r * .66, -r * .06]]], .6); s.name('flower', r * .55, r * .5)
}
/** Dense round or long heads of small tubes, like clover or mint. */
export const head = (w: number, h: number, c: string, { hairs = 0, green = false, leaflets = 0 } = {}): Bit => s => {
  s.line([[0, h], [0, h * 1.7]], 1.6)
  if (leaflets) for (const d of [-1, 1]) leaf(s, 0, h * .95, d * 70, w * 1.3, { w: .5, veins: 'side' })
  for (const i of range(64)) { const y = h * (1 - 2 * (i / 64)), W = w * Math.sqrt(Math.max(.05, 1 - (y / h) ** 2)), x = wob(i * 7) * W, a = x / w * 70; const [ex, ey] = go(x * .75, y, a, w * .3); s.fill([[x * .75 - 1.4, y], [ex - 1.7, ey], [ex, ey - 1.6], [ex + 1.7, ey], [x * .75 + 1.4, y]], green && i % 3 ? PALE : c, { line: .45 }) }
  if (hairs) s.hatch(range(44).map(i => { const a = i * 137.5, p = go(0, 0, a, 1); return [[p[0] * w * .9, p[1] * h * .9], [p[0] * (w + hairs), p[1] * (h + hairs)]] as Pt[] }), .45)
  s.name('flower', w * .6, -h * .5)
}
export const violet = (r: number, c = '#6f55a8'): Bit => s => {
  s.line([[0, -r * .1], [-r * .2, -r * 1.25], [r * .3, -r * 1.1], [r * .35, r * 1.6]], 1.1)
  for (const a of [-32, 32]) s.fill([go(0, 0, a, 0), go(0, 0, a, r * .6, r * .36), go(0, 0, a, r), go(0, 0, a, r * .6, -r * .36)], c)
  for (const a of [-100, 100]) s.fill([go(0, 0, a, 0), go(0, 0, a, r * .55, r * .3), go(0, 0, a, r * .9), go(0, 0, a, r * .55, -r * .3)], c)
  s.fill([[0, 0], [r * .45, r * .5], [r * .28, r * .95], [0, r * .86], [-r * .28, r * .95], [-r * .45, r * .5]], c); s.hatch([-1, 0, 1].map(d => [[0, r * .1], [d * r * .2, r * .6]] as Pt[]), .8); s.oval(0, r * .05, r * .12, r * .1, '#f4ecd0', .5)
  s.name('flower', r * .5, r * .55)
}
export const hood: Bit = s => { s.fill([[0, 46], [-7, 26], [-9, 6], [-20, -12], [-16, -40], [2, -62], [16, -36], [12, -8], [7, 8], [8, 26]], '#c4d29c'); s.tint([[2, -60], [16, -36], [12, -8], [4, 0], [6, -30]], '#6c8550'); s.fill([[-2.4, 10], [-4.6, -16], [-1, -30], [3, -17], [2.4, 10]], '#7a4a63'); s.line([[-9, 6], [0, 11], [7, 8]], .8); s.name('flower', 12, -30); s.name('club', 0, -20) }
export const trumpet = (c = '#faf6ea'): Bit => s => { s.fill([[-4, 44], [-6, 18], [6, 18], [4, 44]], GREEN); s.fill([[-4, 20], [-7, -4], [-20, -24], [-26, -30], [-14, -28], [-8, -36], [0, -29], [9, -36], [14, -28], [26, -30], [20, -24], [7, -4], [4, 20]], c, { smooth: false }); s.hatch([[[0, 16], [0, -26]], [[-3, 16], [-9, -26]], [[3, 16], [9, -26]]], .45); s.name('flower', 16, -26) }
export const bladder: Bit = s => { s.line([[0, 34], [0, 48]], 1.2); s.fill([[-3, 34], [-14, 22], [-14, 4], [-6, -6], [6, -6], [14, 4], [14, 22], [3, 34]], '#cbd4ae'); s.hatch(range(7).map(i => { const u = (i - 3) / 3; return [[u * 3, 32], [u * 13, 14], [u * 6, -4]] as Pt[] }), .5); s.hatch(range(8).map(i => [[-10 + (i % 4) * 5, 6 + (i >> 2) * 12], [-6 + (i % 4) * 5, 9 + (i >> 2) * 12]] as Pt[]), .35); for (const i of range(5)) { const a = -72 + i * 36; for (const d of [-7, 7]) s.fill([go(0, -6, a + d * .4, 0), go(0, -6, a + d, 14, d * .4), go(0, -6, a + d, 21), go(0, -6, a + d, 13, -d * .1)], '#fdfdf8', { line: .6 }) } s.name('flower', 14, -18); s.name('fruit', 13, 12) }
export const tassels: Bit = s => { s.line([[0, 34], [0, -36]], 2.2); for (const d of [-1, 1]) { leaf(s, 0, -22, d * 62, 46, { w: .56, at: .35, base: 'heart', edge: 'teeth', count: 9, deep: .2, stalk: .25 }); for (const j of [0, 1]) { const P = (t: number): Pt => [d * (4 + 17 * t + j * 5), -18 + 40 * t * t + j * 3]; s.line([P(0), P(.5), P(1)], .6); for (const i of range(22)) { const [x, y] = P(i / 21); s.oval(x + wob(i) * 2, y + wob(i + 9), 1.4, 1.2, '#b4c07c', .35) } } } s.name('flower', 20, 14); s.name('join', 0, -22) }
export const catkins: Bit = s => { s.line([[-30, -30], [30, -34]], 1.8); for (const [x, h] of [[-16, 44], [-8, 52], [2, 40]]) { s.fill([[x - 3, -30], [x - 4.4, h * .3], [x, h - 26], [x + 4.4, h * .3], [x + 3, -30]], '#dcc56c'); s.hatch(range(12).map(i => [[x - 3.4, -26 + i * h * .075], [x, -24 + i * h * .075], [x + 3.4, -26 + i * h * .075]] as Pt[]), .4) } s.name('flower', 0, 8) }

// Fruit
const ball = (s: Sketch, x: number, y: number, r: number, c: string, bloom = false) => { s.oval(x, y, r, r, c); s.tint([[x + r * .2, y - r * .8], [x + r * .9, y], [x + r * .3, y + r * .85], [x + r * .5, y]], '#20202a'); if (bloom) s.tint([[x - r * .7, y - r * .1], [x - r * .2, y - r * .75], [x + r * .1, y - r * .4], [x - r * .3, y + r * .2]], '#ffffff'); else s.oval(x - r * .35, y - r * .4, r * .15, r * .1, '#fff', 0) }
export const berry = (r: number, c: string, end: 'rim' | 'star' | 'plain' | 'crown' = 'plain', bloom = false, x = 0): Bit => s => {
  s.line([[x, -r * 2], [x + 1, -r * 1.4], [x, -r * .9]], 1.1)
  if (end === 'star') for (const i of range(5)) leaf(s, x, 0, i * 72, r * 2, { w: .55, at: .35, veins: 'mid', c: PALE })
  ball(s, x, 0, r, c, bloom)
  if (end === 'rim') { s.oval(x + r * .15, r * .1, r * .48, r * .42, c, .9); s.oval(x + r * .15, r * .1, r * .26, r * .22, '#2b2b3a', .5) }
  if (end === 'crown') for (const a of [-50, -25, 0, 25, 50]) s.line([go(x, r * .92, 180 + a, 0), go(x, r * .92, 180 + a, r * .4)], 1)
  s.name('fruit', x + r * .7, -r * .5); s.name('behind', x + (end === 'star' ? r * 1.4 : r * .15), end === 'star' ? r * 1.1 : r * .1)
}
/** Several berries: hanging on stalks, sitting on the stem, joined in a pair, or upright at a tip. */
export const bunch = (how: 'hang' | 'sit' | 'pair' | 'up', c: string, r = 7, bloom = false, long = 0): Bit => s => {
  if (how === 'hang') { s.line([[-30, -34], [30, -38]], 2); for (const [x, y] of [[-14, 14], [0, 24], [13, 12], [5, 2]]) { s.line([[0, -36], [x * .6, -10], [x, y - r]], .8); if (long) s.oval(x, y, r * .78, r * 1.25, c); else ball(s, x, y, r, c, bloom) } s.name('fruit', 13 + r * .6, 12); s.name('join', 0, -34) }
  if (how === 'sit') { s.line([[0, 44], [1, 0], [-1, -30]], 3); for (const i of range(9)) ball(s, (i % 2 ? 1 : -1) * (r * .95), -22 + i * 5.6, r, c, bloom); for (const a of [-50, -18, 16, 48]) leaf(s, 0, -30, a, 34, { w: .28, at: .6, veins: 'side' }); s.name('fruit', r * 1.6, 6); s.name('join', 0, 34) }
  if (how === 'pair') { s.line([[-28, -22], [30, -26]], 2); s.line([[0, -24], [0, -6]], 1); ball(s, -r * .8, r * .4, r, c); ball(s, r * .8, r * .4, r, c); s.name('fruit', r * 1.4, 0); s.name('join', 0, -14) }
  if (how === 'up') { s.line([[0, 44], [0, -20]], 1.8); for (const i of range(13)) { const y = 14 - i * 3.6, d = i % 2 ? 1 : -1, x = d * (13 - i * .85); s.line([[0, y + 6], [x, y]], .7); ball(s, x, y - 2, r * (1 - i * .02), c, bloom) } for (const d of [-1, 1]) leaf(s, 0, 30, d * 66, 34, { w: .32, veins: 'side' }); s.name('fruit', 14, 0); s.name('join', 0, 30) }
}
export const beads = (c: string, r = 17): Bit => s => { s.line([[0, -r * 1.9], [0, -r]], 1.2); for (const a of [-70, -35, 35, 70]) leaf(s, 0, -r * .9, a, r * .7, { w: .4, veins: 'mid' }); for (const [row, n] of [[-.62, 4], [-.28, 5], [.08, 5], [.42, 4], [.74, 2]]) for (const i of range(n)) ball(s, ((i + .5) / n * 2 - 1) * r * .82 * Math.sqrt(1 - row * row * .8), row * r * 1.1, r * .24, c); s.name('fruit', r * .7, 0) }
export const five: Bit = s => { s.line([[0, -30], [0, -10]], 1.1); for (const a of [0, 72, 144, 216, 288]) { const [x, y] = go(0, 2, a, 8.5); s.fill([go(x, y, a, -8), go(x, y, a, -2, 6), go(x, y, a, 7, 4), go(x, y, a, 7, -4), go(x, y, a, -2, -6)], '#2f2b38'); s.line([go(x, y, a, -5), go(x, y, a, 5)], .7) } s.name('fruit', 12, -4) }
export const strawberry: Bit = s => { s.line([[4, -42], [6, -28], [0, -16]], 1.1); s.fill([[-13, -12], [-14, 2], [-5, 16], [0, 20], [6, 15], [14, 2], [13, -12], [0, -16]], '#cc3b38'); for (const i of range(17)) { const y = -8 + (i % 6) * 4.4, x = wob(i) * (12 - Math.max(0, y) * .6); s.oval(x, y, .9, 1.2, '#f0d67a', .35) } for (const a of [-105, -60, 60, 105, 180]) leaf(s, 0, -15, a, 12, { w: .4, veins: 'mid' }); s.name('fruit', 11, 0) }
export const warty: Bit = s => { s.line([[0, -34], [0, -14]], 1.1); s.oval(0, 0, 16, 16, '#cf4a35'); s.hatch(range(90).map(i => { const p = go(0, 0, i * 137.5, 15 * Math.sqrt(i / 90)), q = go(p[0], p[1], i * 137.5, 1.8); return [p, q] as Pt[] }), 1); s.name('fruit', 11, -8) }
export const hip = (c = '#cf5a2c'): Bit => s => { s.line([[2, -42], [1, -24]], 1.3); s.fill([[-3, -24], [-11, -10], [-11, 8], [-5, 19], [5, 19], [11, 8], [11, -10], [3, -24]], c); s.tint([[4, -22], [11, -8], [10, 8], [5, 17], [6, -2]], '#5a1410'); s.hatch([-40, -15, 15, 40].map(a => [go(0, 19, 180 + a, 0), go(0, 19, 180 + a, 6)] as Pt[]), 1); s.name('fruit', 9, -6) }
export const burr = (kind: 'needles' | 'spikes'): Bit => s => {
  s.oval(0, 0, 25, 24, kind === 'needles' ? '#c4b065' : '#a9ba68')
  if (kind === 'needles') s.hatch(range(130).map(i => { const a = i * 137.5, k = Math.sqrt(i / 130), p = go(0, 0, a, 25 * k); return [p, go(p[0], p[1], a + wob(i) * 25, 5 + 9 * k)] as Pt[] }), .6)
  else for (const i of range(15)) { const a = i * 137.5, k = .35 + .65 * Math.sqrt(i / 15), p = go(0, 0, a, 25 * k); s.fill([go(p[0], p[1], a + 90, 2.4), go(p[0], p[1], a, 6), go(p[0], p[1], a - 90, 2.4)], '#a9ba68', { smooth: false, line: .7 }) }
  s.fill([[-12, -9], [0, -16], [12, -8], [14, 6], [3, 16], [-11, 9]], '#f1e6cf')
  if (kind === 'needles') { s.fill([[-1, -15], [-11, 0], [-7, 11], [3, 13], [6, 0]], '#7a4224'); s.fill([[2, -14], [4, 0], [5, 12], [12, 6], [11, -4]], '#8d5130') } else { s.oval(1, 0, 11, 10.5, '#7a3f22'); s.oval(4, 4, 4, 3.4, '#eadfc6', .5) }
  s.name('husk', 24, -14); s.name('nut', -4, 2)
}
export const chestnuts = (pointed: boolean): Bit => s => { if (pointed) { s.fill([[0, -20], [-5, -13], [-15, 0], [-13, 12], [0, 15], [13, 12], [15, 0], [5, -13]], '#7f4626'); s.fill([[-13, 11], [0, 15], [13, 11], [0, 7]], '#d8c29a', { line: .6 }); s.hatch([-22, -8, 8, 22].map(a => [go(0, -19, a, 0), go(0, -19, a, 6)] as Pt[]), .7) } else { s.oval(0, 0, 15, 14, '#74391f'); s.oval(5, 6, 6.5, 5, '#eadfc6', .6) } s.name('nut', 8, -8) }
export const hazelnut: Bit = s => { for (const x of [-11, 11]) { s.oval(x, 0, 9, 10.5, '#c79a5e'); s.fill([[x - 10, 3], [x - 13, -9], [x - 7, -6], [x - 5, -15], [x, -8], [x + 5, -15], [x + 7, -6], [x + 13, -9], [x + 10, 3], [x + 5, 12], [x, 14], [x - 5, 12]], PALE, { smooth: false }); s.oval(x, -3, 5.4, 6, '#c79a5e', .6) } s.line([[-4, 12], [0, 22], [2, 34]], 1.2); s.name('nut', 11, -3); s.name('husk', 21, 5) }
export const walnut: Bit = s => { s.oval(-14, 0, 15, 16, '#8fae5c'); s.hatch(range(14).map(i => [[-24 + (i % 5) * 5, -9 + (i % 4) * 6], [-23 + (i % 5) * 5, -9 + (i % 4) * 6]] as Pt[]), .8); s.oval(20, 0, 13, 15, '#cfae7c'); s.line([[20, -15], [21, 0], [20, 15]], 1); s.hatch(range(9).map(i => { const y = -10 + i * 2.6; return [[10 + Math.abs(wob(i)) * 3, y], [15, y + 2], [18, y]] as Pt[] }), .6); s.hatch(range(8).map(i => { const y = -9 + i * 2.6; return [[23, y], [27, y + 2], [31, y - 1]] as Pt[] }), .6); s.name('husk', -4, -11); s.name('nut', 26, -9) }
export const capsule: Bit = s => { s.line([[0, 40], [0, 22]], 2); s.fill([[-14, 18], [-17, 0], [-9, -18], [0, -23], [9, -18], [17, 0], [14, 18], [0, 24]], '#94ab69'); for (const i of range(34)) { const a = i * 137.5, k = Math.sqrt(i / 34), p: Pt = [Math.sin(a) * 16 * k, -Math.cos(a) * 21 * k]; s.line([p, [p[0] * 1.2 + wob(i), p[1] * 1.2 - 2]], .9, false) } s.name('fruit', 14, -14) }
export const hearts = (h: number): Bit => s => { s.line([[0, h * .3], [0, -h * .7]], 1.4); for (const i of range(9)) { const y = h * .2 - i * h * .085, d = i % 2 ? 1 : -1, k = 7.5 - i * .35, [x, y1] = go(0, y, d * 66, 15 - i * .6); s.line([[0, y], [x, y1]], .7); const P = (l: number, o: number) => go(x, y1, d * 66, l * k, o * k); s.fill([P(0, 0), P(1.2, -.9), P(1.45, -.5), P(1.15, 0), P(1.45, .5), P(1.2, .9)], '#a3b878', { smooth: false }); s.line([P(0, 0), P(1.15, 0)], .4) } for (const i of range(5)) { const m = s.inset(wob(i) * 5, -h * .72 + wob(i + 3) * 4); petals(4, 3.6, 'round', '#fdfdf8', { eyeR: .2, eye: '#c9d08a' })(m) } s.name('fruit', 18, -h * .08); s.name('flower', 2, -h * .75) }
export const pods = (h: number, { up = true, c = '#fdfdf8', big = 5 } = {}): Bit => s => { s.line([[0, h * .3], [0, -h * .55]], 1.5); for (const i of range(6)) { const y = h * .2 - i * h * .1, d = i % 2 ? 1 : -1; s.line([[0, y], [d * 6, y - 4]], .8); s.line(up ? [[d * 6, y - 4], [d * 8, y - h * .32]] : [[d * 6, y - 4], [d * 20, y - 12]], 2) } for (const [x, y] of [[-7, -.6], [6, -.64], [0, -.76], [-1, -.54]]) petals(4, big, 'round', c, { eyeR: .22, eye: '#cdb94a' })(s.inset(x * big / 5, h * y)); s.name('flower', 7, -h * .66); s.name('fruit', 8, -h * .05) }
export const cones: Bit = s => { s.line([[-26, -34], [0, -30], [26, -36]], 1.3); for (const [x, y, k] of [[-14, 0, 1], [13, 4, 1.1]]) { s.line([[x, -31], [x, y - 14 * k]], .8); for (let r = 0; r < 5; r++) for (const i of range(4 - (r === 0 || r === 4 ? 1 : 0))) { const m = 3 + (r === 0 || r === 4 ? 0 : 1), X = x + ((i + .5) / m * 2 - 1) * 9 * k * [.7, 1, 1, .85, .5][r], Y = y + (-11 + r * 6.4) * k; s.fill([[X - 4.4 * k, Y - 3 * k], [X, Y - 5 * k], [X + 4.4 * k, Y - 3 * k], [X + 3 * k, Y + 3.4 * k], [X, Y + 6 * k], [X - 3 * k, Y + 3.4 * k]], '#c9cf86', { line: .6 }) } } s.name('fruit', 20, 0) }
export const figs: Bit = s => { s.line([[-10, -36], [0, -20]], 2.4); s.fill([[-2, -24], [-9, -8], [-17, 8], [-11, 22], [0, 25], [12, 21], [17, 7], [9, -8], [2, -24]], '#7b6a8c'); s.hatch(range(7).map(i => { const u = (i - 3) / 3; return [[u * 3, -20], [u * 13, 4], [u * 8, 20]] as Pt[] }), .4); s.name('fruit', 12, 4) }
/** A cut stem, to show whether the sap runs white. */
export const sap = (white: boolean, c = '#a9bf86'): Bit => s => { s.fill([[-5, 26], [-5, -6], [5, -9], [5, 26]], c, { smooth: false }); s.oval(0, -7.5, 5.2, 2.6, '#eef2dc', .7, -14); s.oval(0, -7.5, 2.2, 1, '#8b9a6a', .4, -14); if (white) for (const [x, y, r] of [[3, -4, 2.6], [7, 6, 2.4], [6.4, 15, 2]]) s.fill([[x, y - r * 1.6], [x + r, y + r * .4], [x, y + r * 1.3], [x - r, y + r * .4]], '#ffffff', { line: .8 }); s.name('sap', white ? 7 : 0, white ? 6 : -8) }
export const roots: Bit = s => { s.fill([[-7, -34], [-7, -12], [7, -12], [7, -34]], PALE, { smooth: false }); for (const [a, l] of [[150, 34], [166, 42], [181, 46], [197, 42], [212, 33]]) { s.fill([go(0, -12, a, 0, -2), go(0, -12, a, l * .55, -5), go(0, -12, a, l * .85, -3.4), go(0, -12, a, l * 1.1), go(0, -12, a, l * .85, 3.4), go(0, -12, a, l * .55, 5), go(0, -12, a, 0, 2)], '#ecdfb8') } s.name('root', 14, 22) }
export const clover = (l: Simple): Bit => s => { for (const a of [-105, 105, 0]) leaf(s, 0, 0, a, 24, l); s.name('leaf', 12, -4) }
/** Two leaves of a kind wrapped round one stem, or each on its own stalk. */
export const joins = (clasp: boolean): Bit => s => { const L: Simple = { w: .34, at: .45, veins: 'long' }; if (clasp) { s.fill([[-4, 34], [-5, 6], [5, 6], [4, 34]], '#a58a86', { smooth: false }); leaf(s, -1, 14, -18, 62, L); leaf(s, 2, 12, 16, 58, L) } else for (const [x, a] of [[-14, -14], [0, 2], [14, 16]]) leaf(s, x, 34, a, 78, { ...L, stalk: .34 }); s.name('base', clasp ? 4 : 8, clasp ? 8 : 20); s.name('leaf', 10, -22) }
