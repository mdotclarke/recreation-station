import { go, lerp, range, wob, type Pt, type Sketch } from './ink'

export type Simple = {
  /** Width as a share of the length, and how far along the widest part sits (0 is the stalk). */
  w: number; at?: number
  /** Above 1 draws the ends out to points, below 1 blunts them. */
  sharp?: number
  base?: 'heart' | 'arrow' | 'spear' | 'clasp'
  edge?: 'teeth' | 'double' | 'scallop' | 'lobes' | 'back' | 'wave' | 'jag'; count?: number; deep?: number
  veins?: 'side' | 'long' | 'net' | 'three' | 'curved' | 'mid'; c?: string; stalk?: number; fat?: boolean; hairy?: boolean; floury?: boolean; blotch?: boolean
}
export type Leaf = Simple
  | { palm: number; deep: number; edge?: 'teeth' | 'scallop'; count?: number; c?: string; stalk?: number; spread?: number; sharp?: number }
  | { pairs: number; of: Simple; size?: number; end?: number; c?: string; taper?: number }
  | { hand: number; of: Simple; spread?: number }
  | { fine: 'thread' | 'lace' | 'parsley'; c?: string }
export const GREEN = '#7f9f5c', PALE = '#a9bf86', DEEP = '#56794a', GREY = '#9db0a0'

export function leaf(s: Sketch, x: number, y: number, angle: number, len: number, L: Leaf, big = false) {
  if ('palm' in L) return palm(s, x, y, angle, len, L, big)
  if ('pairs' in L) return pairs(s, x, y, angle, len, L, big)
  if ('hand' in L) return hand(s, x, y, angle, len, L, big)
  if ('fine' in L) return fine(s, x, y, angle, len, L, big)
  simple(s, x, y, angle, len, L, big)
}

function simple(s: Sketch, x0: number, y0: number, angle: number, whole: number, L: Simple, big: boolean) {
  const stalk = whole * (L.stalk ?? 0), len = whole - stalk, [x, y] = go(x0, y0, angle, stalk), c = L.c ?? GREEN
  if (stalk) s.line([[x0, y0], go(x0, y0, angle, stalk * .5, whole * .01), [x, y]], big ? 1.5 : 1)
  const peak = L.at ?? .4, p = Math.log(.5) / Math.log(peak), half = L.w * len / 2, count = L.count ?? 9, deep = L.deep ?? .12
  const width = (t: number) => (L.base === 'heart' || L.base === 'arrow') && t < peak ? .8 + .2 * Math.sin(t / peak * Math.PI / 2) : Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, p))), L.sharp ?? 1)
  const N = L.edge && L.edge !== 'wave' ? count * (L.edge === 'double' ? 4 : 3) : 14
  const rim = (d: number): Pt[] => {
    const out: Pt[] = []
    for (let i = 1; i < N; i++) {
      const t = i / N, w = width(t)
      let k = 1
      if (L.edge === 'teeth') k = 1 + deep * ([-.5, .2, 1][i % 3])
      if (L.edge === 'double') k = 1 + deep * ([-.7, .3, -.1, 1][i % 4])
      if (L.edge === 'scallop') k = 1 + deep * ([-.9, .5, .5][i % 3])
      if (L.edge === 'lobes') k = 1 - deep * ([1, .1, .1][i % 3])
      if (L.edge === 'back') k = t > .8 ? 1 : 1 - deep * ([0, .55, 1][i % 3])
      if (L.edge === 'jag') k = 1 + deep * ([-.8, -.1, 1][i % 3]) * (1 - t * .4)
      if (L.edge === 'wave') k = 1 + deep * Math.sin(t * count * 6.28)
      out.push(go(x, y, angle, t * len, d * w * half * k))
    }
    return out
  }
  const foot = (d: number): Pt[] => L.base === 'heart' ? [go(x, y, angle, -len * .08, d * half * .2), go(x, y, angle, -len * .12, d * half * .42), go(x, y, angle, -len * .09, d * half * .64), go(x, y, angle, -len * .02, d * half * .78)]
    : L.base === 'clasp' ? [go(x, y, angle, -len * .13, d * half * .5), go(x, y, angle, -len * .02, d * half * .8)]
    : L.base === 'arrow' ? [go(x, y, angle, len * .03, d * half * .3), go(x, y, angle, -len * .27, d * half * .92), go(x, y, angle, 0, d * half * .84)]
    : L.base === 'spear' ? [go(x, y, angle, 0, d * half * .5), go(x, y, angle, -len * .02, d * half * 1.35), go(x, y, angle, len * .12, d * half * 1.02)] : []
  const crisp = !!L.edge && !['wave', 'scallop', 'lobes'].includes(L.edge) || L.base === 'arrow' || L.base === 'spear', skip = !L.base ? 0 : L.base === 'heart' || L.base === 'arrow' ? 1 : Math.ceil(N * .16)
  const right = rim(1).slice(skip), left = rim(-1).slice(skip).reverse()
  s.fill([[x, y], ...foot(1), ...right, go(x, y, angle, len), ...left, ...foot(-1).reverse()], c, { smooth: !crisp, line: big ? .9 : .65 })
  // The far half lies in shadow.
  s.tint([[x, y], ...foot(1), ...right, go(x, y, angle, len), go(x, y, angle, len * .97), go(x, y, angle, len * .5), go(x, y, angle, len * .03)], '#3f5c35', !crisp)
  const at = (t: number, v: number) => go(x, y, angle, t * len, v * half * width(Math.min(.98, t)))
  s.line([[x, y], at(.5, .04), at(.97, 0)], big ? .9 : .5)
  const kind = L.veins ?? 'side'
  if (kind === 'long') s.hatch((big ? [-.75, -.5, -.25, .25, .5, .75] : [-.45, .45]).map(v => range(9).map(i => at(.04 + i * .115, v))), big ? .45 : .35)
  if (kind === 'three') s.hatch([-.52, .52].map(v => range(8).map(i => at(.02 + i * .13, v))), big ? .8 : .5)
  if (kind === 'curved') s.hatch(range(big ? 4 : 3).flatMap(i => [-1, 1].map(d => { const t = .1 + i * .13; return [at(t, 0), at(t + .16, d * .55), at(t + .34, d * .62), at(Math.min(.93, t + .52), d * .3)] as Pt[] })), big ? .55 : .35)
  if (kind === 'side' || kind === 'net') {
    const v = big ? 7 : 4
    s.hatch(range(v).flatMap(i => [-1, 1].map(d => { const t = .08 + (i / v) * .78; return [at(t, 0), at(t + .07, d * .42), at(Math.min(.96, t + .15), d * .84)] as Pt[] })), big ? .5 : .32)
    if (kind === 'net' && big) {
      s.hatch([-1, 1].map(d => range(10).map(i => at(.06 + i * .1, d * .8))), .7)
      s.hatch(range(26).map(i => { const t = .1 + (i % 13) / 13 * .75, d = i < 13 ? -1 : 1, v0 = .25 + Math.abs(wob(i)) * .35; return [at(t, d * v0), at(t + .03, d * (v0 + .12)), at(t + .07, d * v0)] as Pt[] }), .32)
    }
  }
  if (L.fat) s.line(range(8).map(i => at(.12 + i * .1, .8)), .4)
  if (L.hairy) s.hatch(range(big ? 40 : 14).map(i => { const t = .06 + (i >> 1) / (big ? 21 : 8), d = i % 2 ? 1 : -1, a = at(t, d * 1.02), b = go(a[0], a[1], angle + d * 70, big ? 4.5 : 2.6); return [a, b] as Pt[] }), .4)
  if (L.floury) s.hatch(range(big ? 60 : 16).map(i => { const a = at(.08 + (Math.abs(wob(i)) * .8), wob(i * 3) * .8); return [a, [a[0] + .8, a[1]]] as Pt[] }), .7)
  if (L.blotch) s.tint([at(.35, -.3), at(.45, .3), at(.6, .25), at(.6, -.3)], '#5c1f2a')
  if (big) { s.name('leaf', ...at(.55, -.5)); { const r = rim(1); s.name('edge', ...r[Math.round((r.length - 1) * .62)]) }; s.name('base', ...(L.base ? foot(1)[L.base === 'heart' ? 2 : 1] : at(.05, 0))); s.name('tip', ...at(.95, 0)); s.name('stalk', ...go(x0, y0, angle, stalk * .5)); s.name('veins', ...at(.4, .5)) }
}

function palm(s: Sketch, x: number, y: number, angle: number, len: number, L: Extract<Leaf, { palm: number }>, big: boolean) {
  const stalk = len * (L.stalk ?? .45), R = (len - stalk) * .62, [cx, cy] = go(x, y, angle, stalk + R * .25), spread = L.spread ?? 290, n = L.palm, N = (L.count ?? 6) * n * 2
  s.line([[x, y], go(x, y, angle, stalk * .5, len * .02), [cx, cy]], big ? 1.4 : .9)
  const r = (a: number) => { const u = ((a + spread / 2) / spread) * n, f = u - Math.floor(u), q = Math.pow(Math.sin(Math.PI * f), L.sharp ?? .7); return R * (1 - Math.abs(a) / 360 * .55) * (1 - L.deep * (1 - q)) }
  const pts: Pt[] = range(N + 1).map(i => { const a = -spread / 2 + (i / N) * spread; const k = L.edge === 'teeth' ? (i % 2 ? 1.05 : .95) : L.edge === 'scallop' ? (i % 2 ? 1.035 : .96) : 1; return go(cx, cy, angle + a, Math.max(R * .16, r(a) * k)) })
  s.fill([[cx, cy], ...pts], L.c ?? GREEN, { smooth: L.edge !== 'teeth', line: big ? .9 : .65 })
  s.hatch(range(n).flatMap(i => { const a = -spread / 2 + (i + .5) / n * spread, t = r(a) * .92, out: Pt[][] = [[[cx, cy], go(cx, cy, angle + a, t)]]; if (big) for (const k of [.4, .62]) for (const d of [-1, 1]) out.push([go(cx, cy, angle + a, t * k), go(cx, cy, angle + a + d * spread / n * .24, t * (k + .22))]); return out }), big ? .55 : .35)
  if (big) { s.name('leaf', ...go(cx, cy, angle - spread / n * .9, R * .55)); s.name('edge', ...go(cx, cy, angle + spread * .28, r(spread * .28))); s.name('base', cx, cy); s.name('stalk', ...go(x, y, angle, stalk * .5)) }
}

function pairs(s: Sketch, x: number, y: number, angle: number, len: number, L: Extract<Leaf, { pairs: number }>, big: boolean) {
  const n = L.pairs, size = len * (L.size ?? .3)
  s.line([[x, y], go(x, y, angle, len * .5, len * .02), go(x, y, angle, len * .8)], big ? 1.2 : .8)
  for (let i = 0; i < n; i++) { const t = .2 + i / n * .6, k = lerp(L.taper ?? .75, 1, i / Math.max(1, n - 1)), [px, py] = go(x, y, angle, len * t); for (const d of [-1, 1]) simple(s, px, py, angle + d * 68, size * k, { ...L.of, c: L.c ?? L.of.c }, false) }
  const [ex, ey] = go(x, y, angle, len * .8); if (L.end !== 0) simple(s, ex, ey, angle, size * (L.end ?? 1.05), { ...L.of, c: L.c ?? L.of.c }, false)
  if (big) { const [px, py] = go(x, y, angle, len * (.2 + Math.floor(n / 2) / n * .6)); s.name('leaf', ...go(px, py, angle - 68, size * .55)); s.name('edge', ...go(px, py, angle + 68, size * .9)); s.name('tip', ...go(ex, ey, angle, size * .5)); s.name('base', ...go(x, y, angle, len * .12)); s.name('stalk', ...go(x, y, angle, len * .08)) }
}

function hand(s: Sketch, x: number, y: number, angle: number, len: number, L: Extract<Leaf, { hand: number }>, big: boolean) {
  const stalk = len * .35, [cx, cy] = go(x, y, angle, stalk), spread = L.spread ?? 210
  s.line([[x, y], [cx, cy]], big ? 1.3 : .8)
  const order = range(L.hand).sort((a, b) => Math.abs(b - (L.hand - 1) / 2) - Math.abs(a - (L.hand - 1) / 2))
  for (const i of order) { const a = L.hand === 1 ? 0 : -spread / 2 + i / (L.hand - 1) * spread; simple(s, cx, cy, angle + a, (len - stalk) * (1 - Math.abs(a) / 360 * .7), L.of, false) }
  if (big) { s.name('leaf', ...go(cx, cy, angle - spread / 2, (len - stalk) * .5)); s.name('edge', ...go(cx, cy, angle + 6, (len - stalk) * .75)); s.name('base', cx, cy); s.name('stalk', ...go(x, y, angle, stalk * .5)) }
}

function fine(s: Sketch, x: number, y: number, angle: number, len: number, L: Extract<Leaf, { fine: string }>, big: boolean) {
  const c = L.c ?? GREEN, twigs: Pt[][] = [[[x, y], go(x, y, angle, len)]]
  for (let i = 0; i < 7; i++) for (const d of [-1, 1]) {
    const t = .18 + i * .115, [px, py] = go(x, y, angle, len * t), a = angle + d * (L.fine === 'thread' ? 38 : 56), l = len * .46 * (1 - t * .75)
    twigs.push([[px, py], go(px, py, a, l)])
    for (let j = 1; j < 5; j++) for (const e of [-1, 1]) {
      const [qx, qy] = go(px, py, a, l * j * .22), m = l * .34 * (1.15 - j * .16)
      if (L.fine === 'thread') { twigs.push([[qx, qy], go(qx, qy, a + e * 28, m * 1.3)]) }
      else simple(s, qx, qy, a + e * 48, m * (L.fine === 'parsley' ? 1.55 : 1.05), { w: L.fine === 'parsley' ? .85 : .5, at: .6, edge: 'jag', count: 3, deep: .45, veins: 'mid', c }, false)
    }
    if (L.fine !== 'thread') simple(s, ...go(px, py, a, l * .9), a, l * (L.fine === 'parsley' ? .5 : .34), { w: .8, at: .6, edge: 'jag', count: 3, deep: .45, veins: 'mid', c }, false)
  }
  if (L.fine !== 'thread') simple(s, ...go(x, y, angle, len * .93), angle, len * .14, { w: .8, at: .55, edge: 'jag', count: 3, deep: .4, veins: 'mid', c }, false)
  s.hatch(twigs, L.fine === 'thread' ? (big ? .8 : .45) : .5)
  if (big) { s.name('leaf', ...go(x, y, angle - 22, len * .5)); s.name('edge', ...go(x, y, angle + 25, len * .55)); s.name('stalk', ...go(x, y, angle, len * .08)); s.name('base', ...go(x, y, angle, len * .1)) }
}
