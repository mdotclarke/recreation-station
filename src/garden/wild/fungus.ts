import { lerp, range, wob, type Pt, type Sketch } from './ink'

export type Fungus = {
  /** Cap: outline, half width, height and colour. */
  cap: 'dome' | 'flat' | 'bump' | 'dip' | 'funnel' | 'egg' | 'bell'
  w: number; h: number; c: string
  under: 'gills' | 'wide-gills' | 'pores' | 'ridges' | 'spines' | 'smooth'; uc: string
  /** Do the gills or ridges run down the stem? */
  down?: boolean
  stem: { h: number; w: number; foot?: number; c: string; deco?: 'net' | 'net-top' | 'snake' | 'pits' | 'scales' | 'fibres'; dark?: string }
  ring?: 'skirt' | 'double' | 'faint'
  foot?: 'bag' | 'rings' | 'bulb' | 'thread'
  skin?: 'warts' | 'scales' | 'shaggy' | 'cracks' | 'zones' | 'grooves' | 'fur' | 'small-scales' | 'frost'
  /** What a cut shows. */
  flesh: string; hollow?: 'tube' | 'all' | 'chambers'; stain?: string; milk?: string
  ground?: 'grass' | 'moss' | 'litter' | 'wood'
}

/** Half the cap's outline from the middle of the top to the edge, as shares of its half width and height. */
const TOP: Record<Fungus['cap'], Pt[]> = {
  dome: [[0, 1], [.35, .95], [.68, .74], [.9, .42], [1, .05]],
  flat: [[0, 1], [.4, .97], [.75, .8], [.94, .45], [1, .05]],
  bump: [[0, 1], [.14, .96], [.32, .72], [.66, .55], [.92, .28], [1, 0]],
  dip: [[0, .76], [.2, .82], [.5, .97], [.8, .86], [.97, .45], [1, .08]],
  funnel: [[0, .1], [.15, .25], [.42, .72], [.75, 1], [.95, .95], [1, .72]],
  egg: [[0, 1], [.42, .95], [.8, .74], [.98, .42], [.92, .05]],
  bell: [[0, 1], [.36, .93], [.62, .66], [.82, .34], [1, 0]],
}

/** The whole mushroom, tipped towards you a little so that the underside shows. */
export function fungus(s: Sketch, f: Fungus) {
  const { w, h } = f, H = f.stem.h, y0 = -H, sw = f.stem.w, foot = f.stem.foot ?? sw
  // The underside shows as a shallow bowl below the edge.
  const deep = f.cap === 'egg' || f.cap === 'bell' ? w * .12 : f.cap === 'funnel' ? w * .1 : w * .34
  const edge = f.cap === 'funnel' ? y0 - h * .72 : y0
  const stemAt = (t: number) => foot === sw ? sw * (1 + .06 * Math.sin(t * 5)) : lerp(foot, sw, Math.min(1, Math.pow(t, .75) * 1.05))
  const tall = f.cap === 'funnel' ? H + h * .1 : H - deep * .25
  ground(s, f.ground, w)
  // Foot
  if (f.foot === 'bulb' || f.foot === 'rings') s.oval(0, -foot * .55, foot * 1.55, foot * 1.15, f.stem.c)
  // Stem
  const side = (d: number): Pt[] => range(9).map(i => [d * stemAt(i / 8), -tall * i / 8])
  s.fill([...side(-1), ...side(1).reverse()], f.stem.c, { smooth: true })
  stemDeco(s, f, stemAt, tall)
  // Underside
  const rim = (t: number): Pt => [w * .97 * Math.cos(t), edge + deep * Math.sin(t)]
  if (f.cap === 'funnel') {
    const flank: Pt[] = [[-w * .84, edge], [-w * .7, edge + h * .28], [-w * .3, edge + h * .62], [-stemAt(.8), -H * .72], [stemAt(.8), -H * .72], [w * .3, edge + h * .62], [w * .7, edge + h * .28], [w * .84, edge]]
    flank.splice(3, 2, [-stemAt(.8) * 1.08, -H * .7], [-stemAt(.7), -H * .55], [stemAt(.7), -H * .55], [stemAt(.8) * 1.08, -H * .7])
    s.fill(flank, f.uc, { line: 0 }); s.line(flank.slice(0, 5)); s.line(flank.slice(5))
    if (f.under !== 'smooth') s.hatch(range(f.under === 'ridges' ? 11 : 27).flatMap(i => {
      const N = f.under === 'ridges' ? 5 : 13, u = (i - N) / N, a: Pt = [u * w * .95, edge + h * .06 + (1 - u * u) * h * .06], b: Pt = [u * stemAt(.8) * .9, -H * (f.down ? .62 : .8)], m: Pt = [u * w * .42, edge + h * .5]
      const fork: Pt[] = f.under === 'ridges' && i % 2 ? [m, [m[0] + w * .1, lerp(m[1], a[1], .55)], [a[0] + w * .08, a[1]]] : []
      return fork.length ? [[a, m, b], fork] : [[a, m, b]]
    }), f.under === 'ridges' ? .8 : .38)
  } else {
    s.fill(range(33).map(i => rim(Math.PI * i / 32)), f.uc, { smooth: false })
    if (f.under === 'gills' || f.under === 'wide-gills') s.hatch(range(f.under === 'gills' ? 41 : 19).map(i => {
      const t = Math.PI * (i + .5) / (f.under === 'gills' ? 41 : 19), [x, y] = rim(t), k = f.down ? .2 : .32
      return [[x * .985, y], [lerp(x, 0, 1 - k) * .55, lerp(edge + deep * .12, y, .3)]] as Pt[]
    }), f.under === 'gills' ? .38 : .7)
    if (f.under === 'pores') s.hatch(range(150).flatMap(i => {
      const x = wob(i) * w * .95, y = edge + (wob(i * 7 + 3) * .5 + .5) * deep * .92 * Math.sqrt(Math.max(0, 1 - (x / w) ** 2))
      return Math.abs(x) < stemAt(1) * 1.05 && y > edge + deep * .3 ? [] : [[[x, y], [x + .9, y + .2]] as Pt[]]
    }), .7)
    if (f.under === 'spines') s.hatch(range(110).flatMap(i => {
      const x = wob(i) * w * .96, y = edge + (wob(i * 5 + 1) * .5 + .5) * deep * .95 * Math.sqrt(Math.max(0, 1 - (x / w) ** 2))
      return Math.abs(x) < stemAt(1) * .9 && y > edge + deep * .5 ? [] : [[[x - .7, y], [x, y + h * .13], [x + .7, y]] as Pt[]]
    }), .5)
    // The stem passes in front of the near side.
    const y1 = edge + deep * .42
    s.fill([[-stemAt(.86), y1 + deep * .9], [-stemAt(1), y1], [0, y1 - deep * .16], [stemAt(1), y1], [stemAt(.86), y1 + deep * .9]], f.stem.c, { line: 0 })
    s.line([[-stemAt(.86), y1 + deep * .9], [-stemAt(1), y1], [0, y1 - deep * .16], [stemAt(1), y1], [stemAt(.86), y1 + deep * .9]], .7)
  }
  // Ring, over the stem
  const ry = -H * .72
  if (f.ring === 'skirt') { const r = sw * 1.75; s.fill([[-sw * .95, ry - H * .07], [-r, ry + H * .06], [-r * .5, ry + H * .1], [0, ry + H * .085], [r * .55, ry + H * .11], [r, ry + H * .055], [sw * .95, ry - H * .07], [0, ry - H * .045]], f.uc); s.hatch(range(9).map(i => { const u = (i - 4) / 4; return [[u * sw * .8, ry - H * .04], [u * r * .85, ry + H * .06]] as Pt[] }), .35); s.name('ring', r * .8, ry + H * .03) }
  if (f.ring === 'double') { for (const [dy, r] of [[0, 2.5], [H * .032, 2.2]]) s.oval(0, ry + dy, sw * r, H * .026, f.uc); s.line([[-sw, ry - H * .012], [0, ry + H * .004], [sw, ry - H * .012]], .5); s.name('ring', sw * 2.3, ry) }
  if (f.ring === 'faint') { s.hatch(range(9).map(i => { const u = (i - 4) / 4; return [[u * sw, ry + wob(i) * 1.5], [u * sw + 1, ry + 3]] as Pt[] }), .6); s.name('ring', sw, ry) }
  // Cap
  const half = TOP[f.cap].map(([x, y]) => [x * w, y0 - y * h] as Pt)
  const topPts: Pt[] = [...half.slice(1).reverse().map(([x, y]) => [-x, y] as Pt), ...half]
  if (f.cap === 'funnel') { s.fill([[-w, edge], [-w * .6, edge - h * .2], [0, edge - h * .25], [w * .6, edge - h * .2], [w, edge], [w * .55, edge + h * .15], [0, edge + h * .19], [-w * .55, edge + h * .15]], f.c); s.tint([[-w * .3, edge], [0, edge - h * .09], [w * .3, edge], [0, edge + h * .1]], '#4a3a20') }
  else {
    const lip = f.cap === 'egg' || f.cap === 'bell' ? deep : deep * .16
    s.fill([...topPts, ...range(5).map(i => { const t = (i + 1) / 6 * Math.PI; return [w * Math.cos(t) * .985, edge + lip * Math.sin(t)] as Pt })], f.c)
  }
  skin(s, f, y0)
  if (f.foot === 'bag') {
    const r = foot * 2.1
    s.fill([[-r * .75, -H * .2], [-r, -H * .09], [-r * .9, H * .02], [0, H * .06], [r * .9, H * .02], [r, -H * .09], [r * .8, -H * .23], [r * .45, -H * .14], [r * .1, -H * .19], [-r * .35, -H * .13]], '#f7f4ea', { smooth: true })
    s.hatch([[[-r * .6, -H * .1], [-r * .55, 0]], [[r * .55, -H * .12], [r * .5, -H * .01]], [[0, -H * .08], [.5, H * .02]]], .4)
    s.name('foot', r * .85, -H * .06)
  } else s.name('foot', foot * (f.foot ? 1.4 : .9), -H * .05)
  if (f.foot === 'rings') s.hatch(range(3).map(i => [[-foot * 1.45, -foot * (.7 + i * .55)], [0, -foot * (.35 + i * .55)], [foot * 1.45, -foot * (.7 + i * .55)]] as Pt[]), .9)
  s.name('cap', -w * .45, y0 - h * (f.cap === 'funnel' ? .78 : f.cap === 'bump' ? .62 : .8)); s.name('mid', 0, f.cap === 'funnel' ? edge : f.cap === 'dip' ? y0 - h * .55 : y0 - h); s.name('edge', w * .97, edge - h * .06)
  s.name('under', -w * .55, f.cap === 'funnel' ? edge + h * .32 : edge + deep * .5); s.name('stem', -stemAt(.4) * .4, -H * .4); s.name('top-stem', stemAt(.8) * .5, -H * .62)
}

function stemDeco(s: Sketch, f: Fungus, at: (t: number) => number, tall: number) {
  const { deco } = f.stem, ink: Pt[][] = [], half = (t: number) => at(t)
  if (deco === 'net' || deco === 'net-top') {
    const from = deco === 'net-top' ? .55 : .12, rows = deco === 'net-top' ? 5 : 8
    for (let r = 0; r < rows; r++) for (let i = 0; i < 5; i++) {
      const t = from + (r / rows) * (.94 - from), step = (.94 - from) / rows, W = half(t), x = ((i + (r % 2) * .5) / 4.5 * 2 - 1) * W * .92
      if (Math.abs(x) > W * .96) continue
      const y = -tall * t, d = tall * step, e = W * .18
      ink.push([[x, y], [x - e, y - d * .5], [x, y - d], [x + e, y - d * .5], [x, y]])
    }
    s.hatch(ink, f.stem.dark ? .8 : .45)
  }
  if (deco === 'snake') s.hatch(range(16).flatMap(r => { const t = .06 + r * .055, W = half(t); return range(5).map(i => { const x = ((i + (r % 2) * .5) / 4.6 * 2 - 1) * W * .8; return [[x - W * .2, -tall * t], [x, -tall * t - 1.6], [x + W * .2, -tall * t]] as Pt[] }) }), 1)
  if (deco === 'scales') s.hatch(range(26).map(i => { const t = .05 + (i / 26) * .55, x = wob(i) * half(t) * .75; return [[x - 1.4, -tall * t], [x, -tall * t - 1.8], [x + 1.4, -tall * t]] as Pt[] }), .9)
  if (deco === 'pits') for (const i of range(9)) { const t = .1 + i * .085, x = wob(i * 3 + 1) * half(t) * .55; s.oval(x, -tall * t, 2, 1.3, f.stem.dark ?? '#c9632a', .4) }
  if (deco === 'fibres' || !deco) s.hatch(range(deco ? 8 : 4).map(i => { const u = wob(i + 5) * .7, t = .1 + Math.abs(wob(i)) * .4; return [[u * half(t), -tall * t], [u * half(t + .25) + .3, -tall * (t + .3)]] as Pt[] }), .32)
}

function skin(s: Sketch, f: Fungus, y0: number) {
  const { w, h, c } = f
  const on = (i: number, spread = .85): Pt => { const x = wob(i * 3 + 2) * spread; return [x * w, y0 - h * (.12 + (Math.sqrt(1 - x * x) - .18) * (wob(i * 11 + 5) * .45 + .5))] }
  // Light falls from the left.
  if (f.cap !== 'funnel') s.tint([[w * .28, y0 - h * .8], [w * .66, y0 - h * .6], [w * .92, y0 - h * .22], [w * .95, y0 - h * .03], [w * .5, y0], [w * .62, y0 - h * .3]], c)
  if (f.cap === 'dip') s.tint([[-w * .3, y0 - h * .72], [0, y0 - h * .8], [w * .3, y0 - h * .72], [0, y0 - h * .55]], '#6b5236')
  if (f.cap !== 'funnel') s.hatch(range(9).map(i => [[w * (.93 - i * .045), y0 - h * (.12 + i * .05)], [w * (.8 - i * .05), y0 - h * (.1 + i * .045)]] as Pt[]), .3)
  if (f.skin === 'warts') for (const i of range(17)) { const [x, y] = on(i); s.oval(x, y, 2.6 + wob(i) * .9, 1.7, '#fdfbf2', .5) }
  if (f.skin === 'scales' || f.skin === 'small-scales') {
    const k = f.skin === 'scales' ? 1 : .6
    s.hatch(range(f.skin === 'scales' ? 46 : 60).map(i => { const [x, y] = on(i, .95); return [[x - 2.6 * k, y + .6], [x, y - 1.6 * k], [x + 2.8 * k, y + .8], [x, y + .2]] as Pt[] }), 1)
    s.tint([[-w * .2, y0 - h * .86], [0, y0 - h * .99], [w * .2, y0 - h * .86], [0, y0 - h * .78]], '#5a3c22')
  }
  if (f.skin === 'shaggy') s.hatch(range(60).map(i => { const [x, y] = on(i, .92); return [[x, y - 2], [x + 2.4, y + 1.8], [x + 5, y + .4], [x + 5.5, y - 1.6]] as Pt[] }), .6)
  if (f.skin === 'cracks') s.hatch(range(30).map(i => { const [x, y] = on(i); return [[x, y], [x + 3 + wob(i) * 2, y + 2], [x + 5, y - 1 + wob(i + 9) * 2]] as Pt[] }), .55)
  if (f.skin === 'zones') s.hatch(range(3).map(i => { const k = .82 - i * .24; return range(9).map(j => { const t = Math.PI * (j + .4) / 8.8; return [Math.cos(t) * w * k, y0 - h * (.08 + .5 * i / 3) - Math.sin(t) * h * k * .5] as Pt }) }), .7)
  if (f.skin === 'grooves') s.hatch(range(23).map(i => { const u = (i - 11) / 11.6; return [[u * w * .99, y0 - h * .03 + (1 - u * u) * w * .05], [u * w * .93, y0 - h * .2]] as Pt[] }), .6)
  if (f.skin === 'fur') s.hatch(range(44).map(i => { const u = (i - 21.5) / 21.5; return [[u * w, y0 - h * .1 + (1 - u * u) * w * .06], [u * w * 1.02 + wob(i) * 1.5, y0 + 5 + (1 - u * u) * w * .06 + wob(i * 2) * 1.5]] as Pt[] }), .5)
  if (f.skin === 'frost') { s.hatch(range(26).map(i => { const [x, y] = on(i); return [[x, y], [x + .8, y]] as Pt[] }), .6); void c }
}

/** The same mushroom cut from top to bottom. */
export function cut(s: Sketch, f: Fungus) {
  if (f.cap === 'egg' || f.cap === 'bell') {
    const { w, h, stem: { h: H, w: sw, foot = sw } } = f, shell = (k: number, lift: number): Pt[] => { const r = TOP[f.cap].map(([x, y]) => [x * w * k, -H - y * h * k - lift] as Pt); return [...r.slice(1).reverse().map(([x, y]) => [-x, y] as Pt), ...r] }
    s.fill(shell(1, 0), f.flesh); s.fill(shell(.85, 0), f.uc, { line: .6 })
    s.hatch(range(18).flatMap(i => { const y = -H - 3 - i * h * .042, t = (i * .042 + .04), W = w * .8 * Math.sqrt(Math.max(.05, 1 - t ** 1.7)); return [[[-W, y], [-sw * 1.2, y - 4]], [[W, y], [sw * 1.2, y - 4]]] as Pt[][] }), .35)
    s.fill([[-foot, 0], [-sw, -H * .5], [-sw * .9, -H - h * .82], [sw * .9, -H - h * .82], [sw, -H * .5], [foot, 0]], f.flesh); s.fill([[-foot * .45, -2], [-sw * .4, -H], [0, -H - h * .74], [sw * .4, -H], [foot * .45, -2]], '#8a7f6c', { line: .5 })
    s.name('flesh', w * .3, -H - h * .84); s.name('inside', 0, -H * .5); s.name('milk', w * .55, -H - h * .2)
    return
  }
  const { w, h } = f, H = f.stem.h * .8, y0 = -H, sw = f.stem.w, foot = f.stem.foot ?? sw, gill = f.under === 'smooth' ? 0 : f.cap === 'funnel' ? h * .12 : h * (f.under === 'pores' ? .3 : .24)
  const half = TOP[f.cap].map(([x, y]) => [x * w, y0 - y * h] as Pt), mirror = (p: Pt[]) => p.map(([x, y]) => [-x, y] as Pt).reverse()
  const tail: Pt[] = f.cap === 'funnel' ? [[w * .97, y0 - h * .62], [w * .55, y0 - h * .35], [w * .24, y0 + h * .1], [sw, y0 + H * .22], [foot, -2], [foot * .7, 2]] : [[w * .98, y0], [w * .62, y0 - h * .12], [sw * 1.35, y0 - h * .1], [sw, y0 + H * .1], [foot, -foot * .4], [foot * .6, 2]]
  if (gill) for (const d of [-1, 1]) s.fill((f.cap === 'funnel' ? [[w * .97, y0 - h * .68], [w * .55, y0 - h * .35], [w * .24, y0 + h * .1], [sw * .9, y0 + H * .2], [sw * 1.2, y0 + H * .2], [w * .36, y0 + h * .14], [w * .68, y0 - h * .26]] : [[w * .97, y0 - 1], [w * .6, y0 - h * .14], [sw * 1.25, y0 - h * .12], [sw * 1.2, y0 + gill * .55], [w * .6, y0 + gill * .6], [w * .94, y0 + gill * .2]] as Pt[]).map(([x, y]) => [x * d, y] as Pt), f.uc, { line: .6 })
  s.fill([...mirror([...half.slice(1), ...tail]), ...half, ...tail], f.flesh)
  if (f.hollow) {
    const top = f.hollow === 'all' ? y0 - h * .55 : f.cap === 'funnel' ? y0 - h * .05 : y0 - h * .05
    if (f.hollow === 'chambers') for (const [x, y, rx, ry] of [[-w * .5, y0 - h * .4, w * .2, h * .2], [w * .1, y0 - h * .55, w * .24, h * .2], [w * .6, y0 - h * .32, w * .17, h * .17], [-w * .08, y0 - h * .08, w * .17, h * .15], [-sw * .3, -H * .55, sw * .32, H * .16], [sw * .35, -H * .28, sw * .3, H * .14]]) s.oval(x, y, rx, ry, '#8a7f6c', .6)
    else s.fill([[-foot * .5, 0], [-sw * .5, -H * .5], [-sw * .5, y0], [0, top], [sw * .5, y0], [sw * .5, -H * .5], [foot * .5, 0]], '#8a7f6c', { line: .6 })
  }
  if (f.stain) { s.tint([[-w * .7, y0 - h * .3], [-w * .3, y0 - h * .72], [w * .4, y0 - h * .66], [w * .75, y0 - h * .28], [sw, y0 - h * .1], [sw * .7, -H * .55], [-sw * .7, -H * .6], [-sw, y0 - h * .1]], f.stain) }
  if (f.milk) for (const [x, y] of [[-w * .55, y0 + gill * .5], [w * .3, y0 + gill * .8], [w * .7, y0 + gill * .3], [-w * .22, y0 + gill * .9]]) { s.fill([[x, y - 3], [x + 2, y + 2], [x, y + 4.4], [x - 2, y + 2]], f.milk, { line: .6 }) }
  s.name('flesh', w * .28, y0 - h * (f.cap === 'funnel' ? -.02 : .42)); s.name('inside', 0, -H * .45); s.name('milk', w * .7, y0 + gill * .4)
}

function ground(s: Sketch, kind: Fungus['ground'], w: number) {
  const span = w * 1.05
  if (kind === 'grass' || !kind) s.hatch(range(26).map(i => { const x = (i / 25 * 2 - 1) * span + wob(i) * 2, l = 7 + wob(i * 3) * 4; return [[x, 3], [x + wob(i + 7) * 2, 3 - l * .6], [x + wob(i + 2) * 5, 3 - l]] as Pt[] }), .5)
  if (kind === 'moss') s.hatch(range(60).map(i => { const x = wob(i) * span; return [[x, 4], [x + wob(i + 3) * 2, -1 - Math.abs(wob(i * 5)) * 4]] as Pt[] }), .5)
  if (kind === 'litter') for (const i of range(5)) { const x = (i / 4 * 2 - 1) * span * .85; s.fill([[x - 9, 3], [x - 3, -1 + wob(i)], [x + 4, 0], [x + 10, 4], [x + 2, 6], [x - 4, 5]], '#c9a878', { line: .5 }) }
  if (kind === 'wood') s.fill([[-span, 1], [-span * .4, -3], [span * .5, -2], [span, 2], [span * .9, 12], [0, 14], [-span * .95, 11]], '#b39b7a', { line: .7 })
}
