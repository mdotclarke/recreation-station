import * as B from './blooms'
import type { Bit } from './blooms'
import { go, range, Sketch, wob, type Pt } from './ink'
import { DEEP, GREY, leaf, PALE, type Leaf, type Simple } from './leaves'

type Plant = {
  /** How the leaves sit: in pairs, one at a time, in threes, in a flat rosette, or each from the ground. */
  how: 'pairs' | 'alt' | 'threes' | 'rosette' | 'ground' | 'twig' | 'creep'
  leaf: Leaf; size?: number; count?: number
  stem?: { h?: number; w?: number; c?: string; deco?: 'hairs' | 'line' | 'blotch' | 'thorns' | 'spines' | 'lined' | 'bark' | 'dots' }
  /** What stands at the top of the stem, or on a stalk of its own from a rosette. */
  top?: Bit; topk?: number
  /** The leaf shown large, when it differs from those on the stem. */
  close?: Leaf | null; closeLen?: number
  bits: Bit[]
}

function draw(s: Sketch, p: Plant) {
  const h = p.stem?.h ?? 122, w = p.stem?.w ?? 1.8, size = p.size ?? 44, count = p.count ?? 4, c = p.stem?.c ?? '#93a873'
  const X = (t: number) => Math.sin(t * 2.6) * 5, Y = (t: number) => -h * t
  const stem = (k = 1) => {
    if (w > 2.4) s.fill([...range(7).map(i => [X(i / 6 * k) - w / 2 * (1 - i * .08), Y(i / 6 * k)] as Pt), ...range(7).map(i => [X((6 - i) / 6 * k) + w / 2 * (1 - (6 - i) * .08), Y((6 - i) / 6 * k)] as Pt)], c)
    else s.line(range(7).map(i => [X(i / 6 * k), Y(i / 6 * k)] as Pt), w)
    const d = p.stem?.deco, on = (i: number, m: number) => { const t = .05 + (i / m) * .9 * k; return [X(t), Y(t)] as Pt }
    if (d === 'hairs') s.hatch(range(46).map(i => { const [x, y] = on(i, 46), e = i % 2 ? 1 : -1; return [[x + e * w / 2, y], [x + e * (w / 2 + 3.6), y - 1.4]] as Pt[] }), .4)
    if (d === 'line') s.hatch(range(34).map(i => { const [x, y] = on(i, 34), e = Math.floor(i / 9) % 2 ? 1 : -1; return [[x + e, y], [x + e * 4, y - 1]] as Pt[] }), .45)
    if (d === 'blotch') for (const i of range(16)) { const [x, y] = on(i, 16); s.oval(x + wob(i) * w * .3, y, 1.3 + Math.abs(wob(i)) * .8, 2.2, '#7a2b4d', 0) }
    if (d === 'thorns') s.hatch(range(9).map(i => { const [x, y] = on(i, 9), e = i % 2 ? 1 : -1; return [[x + e * w / 2, y - 3], [x + e * (w / 2 + 6), y + 3], [x + e * w / 2, y + 2]] as Pt[] }), 1.1)
    if (d === 'spines') s.hatch(range(5).map(i => { const [x, y] = on(i, 5), e = i % 2 ? 1 : -1; return [[x, y - 2], [x + e * 17, y - 6], [x, y + 2]] as Pt[] }), 1.3)
    if (d === 'lined') s.hatch([-.22, .1, .3].map(o => range(6).map(i => [X(i / 5 * k) + o * w, Y(i / 5 * k)] as Pt)), .4)
    if (d === 'bark' || d === 'dots') s.hatch(range(18).map(i => { const [x, y] = on(i, 18), q = x + wob(i) * w * .3; return (d === 'dots' ? [[q, y], [q + 1.6, y]] : [[q, y], [q + .6, y - 5]]) as Pt[] }), .7)
  }
  if (p.how === 'rosette' || p.how === 'ground') {
    const flat = p.how === 'rosette'
    const order = range(count).map(i => (i / (count - 1) * 2 - 1) * (flat ? 84 : 42)).sort((a, b) => Math.abs(b) - Math.abs(a))
    if (p.top) { s.line([[0, 0], [3, -h * .5], [0, -h]], w); if (p.stem?.deco === 'hairs') s.hatch(range(30).map(i => [[(i % 2 ? 1 : -1) * w / 2 + 2, -8 - i * h / 34], [(i % 2 ? 1 : -1) * 5 + 2, -10 - i * h / 34]] as Pt[]), .4); p.top(s.inset(0, -h, p.topk ?? .7)); s.name('stem', 2, -h * .62) }
    order.forEach((a, i) => leaf(s, a / 40, 0, a, size * (1 - Math.abs(a) / 400) * (1 + wob(i) * .08), p.leaf))
    s.name('join', 0, -3)
    if (flat) s.hatch([[[-34, 5], [-12, 3], [10, 5], [34, 4]]], .5)
  } else if (p.how === 'creep') {
    s.line([[-48, -4], [-20, 0], [12, -3], [50, -2]], w * 1.1); for (const x of [-34, -2, 30]) { for (const d of [-1, 1]) leaf(s, x, -2, d * 34, size, p.leaf); s.hatch([[[x, 0], [x - 3, 8]], [[x + 1, 0], [x + 3, 9]]], .6) } p.top?.(s.inset(6, -46, p.topk ?? .5)); s.name('stem', 14, -3); s.name('join', -2, -4)
  } else {
    if (p.how === 'twig') { stem() }
    else stem()
    for (let i = 0; i < count; i++) {
      const t = .14 + i / count * .84, y = Y(t), x = X(t), k = 1 - i * .5 / count
      const turns = p.how === 'pairs' ? [-1, 1] : p.how === 'threes' ? [-1, 0, 1] : [i % 2 ? 1 : -1]
      for (const d of turns) leaf(s, x, y, d === 0 ? 14 : d * (62 - i * 5), size * k * (d === 0 ? .8 : 1), p.leaf)
      if (i === 1) s.name('join', x, y)
    }
    if (p.top) p.top(s.inset(X(1), Y(1), p.topk ?? .7)); else if (p.how === 'alt' || p.how === 'twig') leaf(s, X(1), Y(1) + 2, 4, size * .55, p.leaf)
    s.name('stem', X(.32), Y(.32))
  }
  // The close views stand in a row beside the plant, clear of one another.
  const beside = (o: Sketch, gap: number) => s.add(o, s.bounds()[2] + gap - o.bounds()[0])
  if (p.close !== null) { const o = new Sketch(); leaf(o, 0, 0, 5, p.closeLen ?? 118, p.close ?? p.leaf, true); beside(o, 9) }
  const o = new Sketch(), many = p.bits.length > 1
  p.bits.forEach((b, i) => b(o.inset(0, many ? -108 + i * 80 : -62, many ? .96 : 1.2)))
  beside(o, 11)
}

const lance = (o: Partial<Simple> = {}): Simple => ({ w: .24, at: .42, ...o }), oval = (o: Partial<Simple> = {}): Simple => ({ w: .5, at: .42, ...o }), spoon = (o: Partial<Simple> = {}): Simple => ({ w: .42, at: .72, sharp: .75, veins: 'mid', ...o })
const NETTLE = oval({ w: .58, at: .32, base: 'heart', edge: 'teeth', count: 10, deep: .22, stalk: .2 })
const ARROW = oval({ w: .5, at: .3, base: 'arrow', veins: 'net', stalk: .35, c: DEEP, sharp: .8 })
const WHITE = '#fdfdf8'

const P: Record<string, Plant> = {
  nettle: { how: 'pairs', leaf: NETTLE, size: 44, stem: { w: 3, deco: 'hairs' }, bits: [B.tassels] },
  'wild-garlic': { how: 'ground', count: 3, size: 112, leaf: lance({ w: .42, at: .45, veins: 'mid', stalk: .38 }), top: B.starball(30, WHITE), topk: .8, stem: { h: 118 }, close: { ...lance({ w: .4, at: .45, veins: 'long', stalk: .34 }) }, closeLen: 138, bits: [B.starball(24, WHITE)] },
  dandelion: { how: 'rosette', count: 9, size: 72, leaf: lance({ w: .3, at: .66, edge: 'back', count: 6, deep: .68, veins: 'mid' }), top: B.tuft(26), topk: .8, stem: { h: 92, w: 2.6 }, closeLen: 122, bits: [B.tuft(26), B.sap(true)] },
  sorrel: { how: 'alt', count: 4, size: 54, leaf: lance({ w: .32, at: .34, base: 'arrow', stalk: .3, sharp: .8 }), top: B.spike(58, '#c0705e', { w: 7, loose: 1 }), topk: 1, stem: { h: 100, c: '#b7826a' }, closeLen: 126, bits: [B.spike(62, '#c0705e', { w: 8, loose: 1 })] },
  purslane: { how: 'alt', count: 7, size: 28, leaf: spoon({ w: .5, fat: true }), stem: { w: 4.6, c: '#c7826c', h: 104 }, close: spoon({ w: .52, fat: true }), closeLen: 74, bits: [B.petals(5, 17, 'notch', '#f0ce3e', { stamens: 9 }), B.sap(false, '#c7826c')] },
  'fat-hen': { how: 'alt', count: 5, size: 40, leaf: oval({ w: .62, at: .32, edge: 'teeth', count: 5, deep: .24, stalk: .28, floury: true, c: GREY }), top: B.spike(34, '#c6d0b8', { w: 5 }), topk: 1, closeLen: 112, bits: [B.spike(56, '#c6d0b8', { w: 8 })] },
  'good-king-henry': { how: 'alt', count: 4, size: 52, leaf: oval({ w: .78, at: .2, base: 'spear', edge: 'wave', count: 3, deep: .04, stalk: .36 }), top: B.spike(46, '#b9bd75', { w: 5 }), topk: 1, stem: { h: 98 }, closeLen: 124, bits: [B.spike(62, '#b9bd75', { w: 7 })] },
  chickweed: { how: 'pairs', count: 5, size: 25, leaf: oval({ w: .6, at: .36, stalk: .22, veins: 'mid' }), stem: { w: 1.8, deco: 'line' }, top: B.petals(5, 13, 'split', WHITE, { sepals: .95, eyeR: .14, eye: '#b9c77c' }), topk: .8, closeLen: 72, bits: [B.petals(5, 23, 'split', WHITE, { sepals: 1.05, eyeR: .15, eye: '#b9c77c', stamens: 4 })] },
  'garlic-mustard': { how: 'alt', count: 4, size: 46, leaf: oval({ w: .84, at: .26, base: 'heart', edge: 'teeth', count: 8, deep: .16, stalk: .3 }), top: B.pods(34), topk: .9, closeLen: 116, bits: [B.petals(4, 17, 'round', WHITE, { stamens: 6, eyeR: .14 }), B.pods(48)] },
  'salad-burnet': { how: 'rosette', count: 7, size: 74, leaf: { pairs: 6, of: oval({ w: .92, at: .5, edge: 'teeth', count: 4, deep: .2, veins: 'mid', sharp: .7 }), size: .2, c: '#89a27c' }, top: B.head(9, 9, '#b04a5e', { green: true, hairs: 5 }), topk: .9, stem: { h: 96, c: '#a4705d' }, closeLen: 132, bits: [B.head(15, 15, '#b04a5e', { green: true, hairs: 8 })] },
  'lambs-lettuce': { how: 'pairs', count: 3, size: 38, leaf: spoon({ w: .34, at: .7 }), stem: { h: 84 }, top: B.umbrella(18, '#c8d3ea', { rays: 5, each: 8, dot: 1.8 }), topk: 1, close: spoon({ w: .38, at: .7, veins: 'side' }), closeLen: 104, bits: [B.umbrella(23, '#c8d3ea', { rays: 5, each: 12, dot: 2.1 })] },
  'wild-rocket': { how: 'alt', count: 4, size: 52, leaf: lance({ w: .42, at: .62, edge: 'lobes', count: 4, deep: .82, veins: 'mid' }), top: B.pods(34, { c: '#eccb37', up: false }), topk: .95, closeLen: 128, bits: [B.petals(4, 19, 'round', '#eccb37', { stamens: 6, eyeR: .12 }), B.pods(50, { c: '#eccb37', up: false })] },
  navelwort: { how: 'ground', count: 4, size: 58, leaf: { palm: 9, deep: .06, edge: 'scallop', spread: 358, count: 2, stalk: .6, c: '#8fb27c' }, top: B.bellspike(70, '#dfe2bd'), topk: 1, stem: { h: 66, c: '#c08b78' }, closeLen: 116, bits: [B.bellspike(72, '#dfe2bd')] },
  bittercress: { how: 'rosette', count: 7, size: 54, leaf: { pairs: 4, of: oval({ w: .85, at: .5, veins: 'mid', sharp: .7 }), size: .22, end: 1.5, taper: .6 }, top: B.pods(38), topk: .9, stem: { h: 74 }, closeLen: 116, bits: [B.petals(4, 15, 'round', WHITE, { stamens: 4, eyeR: .14 }), B.pods(48)] },
  'shepherds-purse': { how: 'rosette', count: 8, size: 58, leaf: lance({ w: .32, at: .66, edge: 'lobes', count: 5, deep: .7, veins: 'mid' }), top: B.hearts(58), topk: .9, stem: { h: 78 }, closeLen: 116, bits: [B.hearts(66)] },
  'sow-thistle': { how: 'alt', count: 4, size: 54, leaf: lance({ w: .42, at: .6, edge: 'back', count: 4, deep: .6, base: 'clasp', veins: 'mid', c: GREY }), stem: { w: 4, c: '#a9b598' }, top: B.tuft(17, '#eccb45', false), topk: .9, closeLen: 118, bits: [B.tuft(24, '#eccb45', false), B.sap(true)] },
  'bladder-campion': { how: 'pairs', count: 4, size: 38, leaf: lance({ w: .3, at: .38, veins: 'mid', c: GREY }), top: B.bladder, topk: .5, closeLen: 96, bits: [B.bladder] },
  ribwort: { how: 'rosette', count: 9, size: 88, leaf: lance({ w: .17, at: .55, veins: 'long' }), top: B.head(6, 10, '#6e5238', { hairs: 7 }), topk: 1, stem: { h: 112 }, close: lance({ w: .2, at: .55, veins: 'long' }), closeLen: 138, bits: [B.head(10, 17, '#6e5238', { hairs: 12 })] },
  mallow: { how: 'alt', count: 4, size: 50, leaf: { palm: 5, deep: .24, edge: 'scallop', count: 5, stalk: .42 }, top: B.petals(5, 20, 'wedge', '#b878b4', { stripes: 3 }), topk: .8, closeLen: 122, bits: [B.petals(5, 28, 'wedge', '#b878b4', { stripes: 4, eye: '#e9dce8' })] },
  hop: { how: 'pairs', count: 3, size: 52, leaf: { palm: 3, deep: .46, edge: 'teeth', count: 9, stalk: .4, spread: 270 }, stem: { deco: 'hairs', w: 2.4 }, closeLen: 124, bits: [B.cones] },
  'wild-asparagus': { how: 'twig', count: 7, size: 34, leaf: { fine: 'thread', c: DEEP }, stem: { w: 2, h: 128 }, close: null, bits: [asparagus, needles] },
  watercress: { how: 'alt', count: 4, size: 58, leaf: { pairs: 3, of: oval({ w: .82, at: .5, veins: 'mid', sharp: .7 }), size: .3, end: 1.4 }, stem: { w: 4.4, c: '#a8b884' }, top: B.umbrella(13, WHITE, { rays: 5, each: 5, dot: 2.2 }), topk: .9, closeLen: 118, bits: [B.petals(4, 17, 'round', WHITE, { stamens: 6, eyeR: .14 })] },
  'ground-ivy': { how: 'creep', size: 40, leaf: { palm: 7, deep: .1, edge: 'scallop', count: 2, stalk: .4, spread: 300 }, stem: { w: 2 }, top: B.lipped(24, '#8b78bd'), topk: .8, closeLen: 110, bits: [B.lipped(27, '#8b78bd')] },
  daisy: { how: 'rosette', count: 9, size: 44, leaf: spoon({ w: .44, at: .74, edge: 'scallop', count: 6, deep: .07 }), top: B.daisy(17), topk: 1, stem: { h: 66 }, closeLen: 92, bits: [B.daisy(27)] },
  violet: { how: 'ground', count: 4, size: 66, leaf: oval({ w: .92, at: .28, base: 'heart', edge: 'scallop', count: 11, deep: .05, stalk: .45, sharp: .8 }), top: B.violet(15), topk: .9, stem: { h: 78, w: 1.4 }, closeLen: 118, bits: [B.violet(25)] },
  borage: { how: 'alt', count: 4, size: 52, leaf: oval({ w: .52, at: .4, edge: 'wave', count: 4, deep: .05, hairy: true }), stem: { w: 4.6, deco: 'hairs' }, top: B.petals(5, 17, 'star', '#6b8fd0', { cone: true, sepals: 1.05 }), topk: .9, closeLen: 108, bits: [B.petals(5, 29, 'star', '#6b8fd0', { cone: true, sepals: 1.1 })] },
  'red-clover': { how: 'alt', count: 3, size: 46, leaf: { hand: 3, of: oval({ w: .56 }), spread: 180 }, top: B.head(13, 12, '#c98aae', { leaflets: 1 }), topk: .9, stem: { h: 96, deco: 'hairs' }, close: { hand: 3, of: oval({ w: .58 }), spread: 190 }, closeLen: 96, bits: [B.head(20, 18, '#c98aae', { leaflets: 1 })] },
  elder: { how: 'pairs', count: 3, size: 62, leaf: { pairs: 2, of: oval({ w: .46, edge: 'teeth', count: 11, deep: .1 }), size: .46, end: 1.1 }, stem: { w: 5, c: '#b9a88b', deco: 'bark' }, closeLen: 130, bits: [B.umbrella(29, '#fbf6e2', { rays: 11 }), B.umbrella(27, '#2f2540', { rays: 9, down: true, stalk: '#b3485a', dot: 2.6, each: 5, name: 'fruit' })] },
  'lime-tree': { how: 'twig', count: 4, size: 52, leaf: oval({ w: .94, at: .3, base: 'heart', edge: 'teeth', count: 13, deep: .09, stalk: .28, sharp: .8 }), stem: { w: 3, c: '#a98f72' }, closeLen: 118, bits: [lime] },
  'false-acacia': { how: 'twig', count: 3, size: 84, leaf: { pairs: 7, of: oval({ w: .52, at: .5, veins: 'mid', sharp: .7 }), size: .2, end: 1, taper: 1 }, stem: { w: 3.4, c: '#9a7a62', deco: 'thorns' }, closeLen: 136, bits: [B.peas(72, '#fdfaf0')] },
  thyme: { how: 'pairs', count: 9, size: 15, leaf: lance({ w: .3, veins: 'mid', c: GREY }), stem: { w: 2.6, c: '#a78d70' }, top: B.head(7, 9, '#d7a3bd'), topk: 1, close: { ...lance({ w: .34, at: .4, veins: 'mid', c: GREY }) }, closeLen: 58, bits: [B.lipped(21, '#dcaec6', false)] },
  oregano: { how: 'pairs', count: 5, size: 28, leaf: oval({ w: .62, at: .34, stalk: .15 }), stem: { w: 2.2, c: '#b07f77', deco: 'hairs' }, top: B.umbrella(17, '#cf9db4', { rays: 5, each: 9, dot: 2 }), topk: 1, closeLen: 82, bits: [B.lipped(22, '#d6a6bf', false)] },
  'winter-savory': { how: 'pairs', count: 8, size: 25, leaf: lance({ w: .2, at: .5, veins: 'mid', c: DEEP }), stem: { w: 2.4, c: '#a78d70' }, top: B.lipped(14, WHITE), topk: .8, close: lance({ w: .22, at: .5, veins: 'mid', c: DEEP }), closeLen: 82, bits: [B.lipped(25, WHITE)] },
  'lemon-balm': { how: 'pairs', count: 4, size: 44, leaf: oval({ w: .74, at: .32, base: 'heart', edge: 'scallop', count: 8, deep: .13, stalk: .2 }), stem: { w: 3, deco: 'hairs' }, closeLen: 112, bits: [B.lipped(24, WHITE, false)] },
  'apple-mint': { how: 'pairs', count: 4, size: 38, leaf: oval({ w: .78, at: .42, edge: 'scallop', count: 9, deep: .08, hairy: true, c: PALE }), stem: { w: 3, deco: 'hairs' }, top: B.head(5, 22, '#ead7de', { hairs: 3 }), topk: 1, closeLen: 92, bits: [B.head(9, 30, '#ead7de', { hairs: 5 })] },
  'wild-fennel': { how: 'alt', count: 3, size: 82, leaf: { fine: 'thread' }, stem: { w: 4, deco: 'lined', c: '#9fb58f' }, top: B.umbrella(25, '#e2c13a', { rays: 9 }), topk: .9, closeLen: 124, bits: [B.umbrella(29, '#e2c13a', { rays: 13 })] },
  bay: { how: 'twig', count: 6, size: 48, leaf: lance({ w: .38, at: .45, edge: 'wave', count: 5, deep: .06, stalk: .08, c: DEEP }), stem: { w: 3, c: '#8f8a62' }, closeLen: 118, bits: [bayFlowers, B.berry(12, '#2a2a33')] },
  juniper: { how: 'threes', count: 9, size: 22, leaf: lance({ w: .13, at: .25, veins: 'mid', c: '#7d9c7a' }), stem: { w: 3, c: '#a5785a' }, close: null, bits: [threes, B.berry(13, '#4a5578', 'plain', true)] },
  'wild-strawberry': { how: 'ground', count: 4, size: 74, leaf: { hand: 3, of: oval({ w: .72, at: .52, edge: 'teeth', count: 6, deep: .16 }), spread: 160 }, top: B.petals(5, 13, 'round', WHITE, { stamens: 12, eyeR: .3 }), topk: .9, stem: { h: 74, w: 1.4 }, closeLen: 108, bits: [B.petals(5, 20, 'round', WHITE, { stamens: 14, eyeR: .3 }), B.strawberry] },
  bramble: { how: 'twig', count: 3, size: 66, leaf: { hand: 5, of: oval({ w: .58, edge: 'teeth', count: 9, deep: .14 }), spread: 220 }, stem: { w: 5, deco: 'thorns', c: '#a87a70' }, closeLen: 118, bits: [B.petals(5, 18, 'round', '#f2d5dd', { stamens: 16 }), B.beads('#2c2338')] },
  bilberry: { how: 'twig', count: 7, size: 26, leaf: oval({ w: .58, edge: 'teeth', count: 11, deep: .08 }), stem: { w: 3, c: '#8dab62', deco: 'lined' }, closeLen: 84, bits: [B.berry(17, '#47506f', 'rim', true)] },
  'wild-cherry': { how: 'twig', count: 4, size: 58, leaf: oval({ w: .5, edge: 'teeth', count: 14, deep: .1, stalk: .2 }), stem: { w: 5, c: '#a77a68', deco: 'dots' }, closeLen: 124, bits: [B.petals(5, 18, 'notch', WHITE, { stamens: 14 }), B.bunch('hang', '#a52a36', 8)] },
  sloe: { how: 'twig', count: 6, size: 28, leaf: oval({ w: .46, at: .55, edge: 'teeth', count: 11, deep: .09 }), stem: { w: 4, c: '#6d6057', deco: 'spines' }, closeLen: 84, bits: [B.petals(5, 17, 'round', WHITE, { stamens: 14 }), B.berry(15, '#3f4a74', 'plain', true)] },
  hawthorn: { how: 'twig', count: 5, size: 36, leaf: oval({ w: .84, at: .55, edge: 'lobes', count: 3, deep: .6, stalk: .2, sharp: .7 }), stem: { w: 4, c: '#9a8a78', deco: 'spines' }, closeLen: 98, bits: [B.petals(5, 18, 'round', WHITE, { stamens: 12, eye: '#c9808a', eyeR: .14 }), B.berry(13, '#b03030', 'crown')] },
  'dog-rose': { how: 'twig', count: 3, size: 60, leaf: { pairs: 3, of: oval({ w: .56, edge: 'teeth', count: 9, deep: .1 }), size: .3 }, stem: { w: 4, c: '#8ea06f', deco: 'thorns' }, closeLen: 118, bits: [B.petals(5, 22, 'notch', '#f1cdd8', { stamens: 18 }), B.hip()] },
  'cornelian-cherry': { how: 'pairs', count: 4, size: 44, leaf: oval({ w: .48, at: .38, veins: 'curved', stalk: .1 }), stem: { w: 3.4, c: '#a08d72' }, closeLen: 112, bits: [B.umbrella(19, '#e8c93c', { rays: 9, each: 4, dot: 2 }), B.bunch('hang', '#b8303a', 9, false, 1)] },
  'strawberry-tree': { how: 'twig', count: 6, size: 46, leaf: lance({ w: .38, at: .5, edge: 'teeth', count: 13, deep: .1, c: DEEP, stalk: .08 }), stem: { w: 4, c: '#b5795f' }, closeLen: 110, bits: [B.urns(), B.warty] },
  fig: { how: 'twig', count: 3, size: 74, leaf: { palm: 5, deep: .62, sharp: .55, stalk: .34, spread: 270 }, stem: { w: 6, c: '#bdb6a4' }, closeLen: 134, bits: [B.figs, B.sap(true)] },
  chestnut: { how: 'twig', count: 4, size: 72, leaf: lance({ w: .3, at: .46, edge: 'teeth', count: 15, deep: .28 }), stem: { w: 4, c: '#8f7a5e' }, closeLen: 142, bits: [B.burr('needles'), B.chestnuts(true)] },
  hazel: { how: 'twig', count: 4, size: 50, leaf: oval({ w: .92, at: .52, base: 'heart', edge: 'double', count: 10, deep: .12, stalk: .15, sharp: .7 }), stem: { w: 3.4, c: '#ab9173', deco: 'hairs' }, closeLen: 108, bits: [B.catkins, B.hazelnut] },
  walnut: { how: 'twig', count: 2, size: 96, leaf: { pairs: 3, of: oval({ w: .48 }), size: .34, end: 1.35, taper: .6 }, stem: { w: 5, c: '#a89f8d' }, closeLen: 134, bits: [B.walnut] },

  // Poisonous lookalikes
  'autumn-crocus': { how: 'ground', count: 4, size: 118, leaf: lance({ w: .22, at: .4, veins: 'long', c: DEEP, sharp: .7 }), close: lance({ w: .26, at: .4, veins: 'long', c: DEEP, sharp: .7 }), closeLen: 138, bits: [crocus] },
  'lily-of-the-valley': { how: 'ground', count: 2, size: 110, leaf: lance({ w: .4, at: .5, veins: 'long' }), top: B.lily(74), topk: .9, stem: { h: 48 }, close: null, bits: [B.joins(true), B.lily(64)] },
  arum: { how: 'ground', count: 3, size: 88, leaf: ARROW, top: B.hood, topk: .8, stem: { h: 44 }, closeLen: 130, bits: [B.hood] },
  foxglove: { how: 'rosette', count: 7, size: 74, leaf: oval({ w: .42, edge: 'scallop', count: 14, deep: .06, stalk: .12, hairy: true, veins: 'net', c: PALE }), top: B.foxbells(54), topk: 1, stem: { h: 66, w: 2.6 }, closeLen: 128, bits: [B.foxbells(66)] },
  'dwarf-elder': { how: 'pairs', count: 3, size: 74, leaf: { pairs: 4, of: lance({ w: .24, edge: 'teeth', count: 12, deep: .1 }), size: .34 }, stem: { w: 4.6, c: '#93ac6d', deco: 'lined' }, closeLen: 130, bits: [B.umbrella(28, '#fbf6ee', { rays: 9 }), B.umbrella(27, '#25212c', { rays: 9, dot: 2.6, each: 5, name: 'fruit' })] },
  'black-honeysuckle': { how: 'pairs', count: 4, size: 44, leaf: oval({ w: .48 }), stem: { w: 3.2, c: '#a08d72' }, closeLen: 104, bits: [B.bunch('pair', '#2b2b3c', 13)] },
  belladonna: { how: 'alt', count: 5, size: 58, leaf: oval({ w: .56, stalk: .1 }), stem: { w: 4.4, c: '#9aa974' }, closeLen: 118, bits: [B.berry(16, '#1f1c26', 'star')] },
  'horse-chestnut': { how: 'twig', count: 2, size: 92, leaf: { hand: 7, of: spoon({ w: .34, at: .68, edge: 'teeth', count: 12, deep: .1, veins: 'side' }), spread: 270 }, stem: { w: 5, c: '#a08d72' }, closeLen: 136, bits: [B.burr('spikes'), B.chestnuts(false)] },
  oleander: { how: 'threes', count: 4, size: 66, leaf: lance({ w: .15, at: .5, c: DEEP }), stem: { w: 3 }, top: B.petals(5, 20, 'wedge', '#e08aa2', { eye: '#c9607e' }), topk: .8, close: lance({ w: .17, at: .5, c: DEEP }), closeLen: 134, bits: [B.petals(5, 27, 'wedge', '#e08aa2', { eye: '#c9607e' })] },
  hemlock: { how: 'alt', count: 3, size: 82, leaf: { fine: 'lace' }, stem: { w: 6, deco: 'blotch', c: '#a9bf86' }, top: B.umbrella(26, WHITE, { rays: 11 }), topk: .9, closeLen: 124, bits: [B.umbrella(29, WHITE, { rays: 13 })] },
  'water-dropwort': { how: 'alt', count: 3, size: 82, leaf: { fine: 'parsley' }, stem: { w: 5.4, deco: 'lined' }, top: B.umbrella(26, WHITE, { rays: 13, flat: .8 }), topk: .9, closeLen: 122, bits: [B.umbrella(26, WHITE, { rays: 13, flat: .8 }), B.roots] },
  spurge: { how: 'alt', count: 5, size: 28, leaf: spoon({ w: .6, at: .62, blotch: false }), stem: { w: 1.8 }, closeLen: 74, bits: [spurge, B.sap(true)] },
  pimpernel: { how: 'pairs', count: 5, size: 28, leaf: oval({ w: .58, at: .35, veins: 'three' }), stem: { w: 2.6 }, close: oval({ w: .6, at: .35, veins: 'three', floury: true }), closeLen: 78, bits: [B.petals(5, 24, 'round', '#d9603a', { eye: '#8a4a86', stamens: 5 })] },
  'thorn-apple': { how: 'alt', count: 4, size: 58, leaf: oval({ w: .74, at: .38, edge: 'jag', count: 5, deep: .42, stalk: .24 }), stem: { w: 4.4 }, closeLen: 124, bits: [B.trumpet(), B.capsule] },
  mercury: { how: 'pairs', count: 4, size: 44, leaf: oval({ w: .44, at: .34, edge: 'teeth', count: 11, deep: .09, stalk: .16 }), stem: { w: 2.8 }, top: B.spike(24, '#b9c77c', { w: 3 }), topk: 1, closeLen: 106, bits: [B.spike(56, '#b9c77c', { w: 4, loose: 1, dot: 2.6 })] },
  laburnum: { how: 'twig', count: 3, size: 62, leaf: { hand: 3, of: oval({ w: .48, at: .45 }), spread: 130 }, stem: { w: 3.6, c: '#8ba069' }, closeLen: 112, bits: [B.peas(76, '#ecc93a', '#8a5a2a')] },
  savin: { how: 'twig', count: 1, size: 1, leaf: lance(), stem: { h: 60, w: 3, c: '#a5785a' }, close: null, bits: [scales, B.berry(12, '#4a5578', 'plain', true)] },
  privet: { how: 'pairs', count: 5, size: 38, leaf: lance({ w: .32, at: .5, veins: 'mid', c: DEEP }), stem: { w: 2.8, c: '#a08d72' }, closeLen: 92, bits: [B.umbrella(20, WHITE, { rays: 7, flat: 1.2, each: 6 }), B.bunch('up', '#24212c', 6.4)] },
  mezereon: { how: 'twig', count: 0, size: 40, leaf: lance({ w: .27, at: .64 }), stem: { h: 76, w: 4, c: '#a99880' }, top: s => { for (const a of [-60, -30, 0, 30, 60]) leaf(s, 0, 0, a, 58, lance({ w: .27, at: .64 })) }, topk: .9, closeLen: 104, bits: [B.petals(4, 17, 'star', '#dc93bb', { eyeR: .14 }), B.bunch('sit', '#bf2f34', 7)] },
  redoul: { how: 'pairs', count: 5, size: 42, leaf: oval({ w: .44, at: .35, veins: 'three' }), stem: { w: 3.2, c: '#b0a68d' }, close: oval({ w: .46, at: .35, veins: 'three' }), closeLen: 106, bits: [B.five] },
}

function asparagus(s: Sketch) { s.line([[-3, 42], [-4, 0], [0, -34]], 5); s.marks.at(-1)!.line = 0; s.fill([[-3.4, 42], [-3, 0], [-2.4, -22], [0, -40], [2.4, -22], [3, 0], [3.4, 42]], '#94a870'); for (const [y, d] of [[30, 1], [18, -1], [6, 1], [-6, -1], [-15, 1], [-22, -1], [-28, 1]] as Pt[]) s.fill([[d * 3 * (1 - (30 - y) / 100), y], [d * 5, y - 6], [d * 1, y - 10]], '#8c7a94', { line: .6 }); s.name('shoot', 2, -12) }
function threes(s: Sketch) { s.line([[-30, 18], [30, -8]], 2.4); for (const x of [-20, -4, 12, 28]) for (const a of [-52, 8, 118]) { const y = 5 - x * .43; s.fill([go(x, y, a, 0, -1.5), go(x, y, a, 12, -1.3), go(x, y, a, 25), go(x, y, a, 12, 1.3), go(x, y, a, 0, 1.5)], '#6f9069', { smooth: false, line: .55 }); s.hatch([[go(x, y, a, 3), go(x, y, a, 19)]], .4) } s.name('leaf', 14, -16); s.name('join', -4, 7) }
function needles(s: Sketch) { s.line([[-30, 14], [30, -12]], 2.2); for (const x of [-18, 0, 18]) for (const a of [-70, -45, -20, 5, 100, 125, 150]) { const y = 1 - x * .43; s.fill([go(x, y, a, 0, -.8), go(x, y, a, 19), go(x, y, a, 0, .8)], '#6f9069', { smooth: false, line: .5 }) } s.name('leaf', 6, -16); s.name('edge', 24, -18) }
function scales(s: Sketch) {
  const twig = (x: number, y: number, a: number, l: number) => { for (let i = 0; i < l / 4.4; i++) { const [px, py] = go(x, y, a, i * 4.4); for (const d of [-1, 1]) s.fill([go(px, py, a, 0), go(px, py, a, 3, d * 3.2), go(px, py, a, 7, d * .6)], '#6f9069', { line: .5 }) } }
  for (const [x, y, a, l] of [[-22, 34, 38, 74], [-10, 18, -14, 38], [-3, 8, 84, 34], [4, -4, 0, 34], [8, -12, 86, 26]]) twig(x, y, a, l); s.name('leaf', 10, -16)
}
function lime(s: Sketch) { s.line([[0, -58], [0, 6]], 1.1); leaf(s, 0, -58, 176, 74, { w: .26, at: .5, sharp: .7, c: '#dfe1ad', veins: 'mid' }); for (const x of [-15, -2, 13]) { s.line([[0, -14], [x * .4, 6], [x, 22]], .8); B.petals(5, 8, 'round', '#f4eab8', { stamens: 11, eyeR: .2 })(s.inset(x, 25)) } s.name('wing', 7, -36); s.name('flower', 18, 20) }
function bayFlowers(s: Sketch) { s.line([[-28, 24], [26, -24]], 2); for (const [x, y] of [[-12, 4], [2, -8], [14, -20], [0, 8]]) for (const i of range(5)) { const [a, b] = go(x, y, i * 72, 5); B.petals(4, 4.4, 'round', '#eee2a0', { eyeR: .3 })(s.inset(a, b)) } leaf(s, 26, -24, 60, 30, lance({ w: .36, c: DEEP })); s.name('flower', 6, -14) }
function crocus(s: Sketch) { for (const [x, k] of [[-13, 1], [14, .84]]) { s.line([[x, -10], [x + 1, 26], [0, 58]], 2.6); for (const a of [-34, 34, -13, 13, 0]) s.fill([go(x, -8, a, 0), go(x, -8, a, 24 * k, 6), go(x, -8, a, 46 * k), go(x, -8, a, 24 * k, -6)], '#c3a0cc'); s.hatch([-10, 0, 10].map(a => [go(x, -8, a, 6), go(x, -8, a, 24)] as Pt[]), .9) } s.name('flower', 18, -34) }
function spurge(s: Sketch) { s.line([[0, 40], [0, 6]], 1.6); for (const a of [-48, 0, 48]) { const [x, y] = go(0, 6, a, 26); s.line([[0, 6], [x, y]], 1); for (const d of [-1, 1]) leaf(s, x, y, a + d * 80, 15, oval({ w: 1, at: .4, veins: 'mid', c: PALE })); s.oval(x, y - 1, 3, 3, '#cdbb58', .6) } s.name('flower', 4, -20) }

/** Drawn whole rather than leaf by leaf. */
const OWN: Record<string, (s: Sketch) => void> = {
  savin: s => { scales(s.inset(0, -50, 1.6)); s.name('stem', -14, -12); for (const [o, gap] of [[(q: Sketch) => scales(q.inset(0, -60, 2.3)), 8], [(q: Sketch) => P.savin.bits[1](q.inset(0, -60)), 12]] as [(q: Sketch) => void, number][]) { const q = new Sketch(); o(q); s.add(q, s.bounds()[2] + gap - q.bounds()[0]) } },
}
export const FLORA: Record<string, (s: Sketch) => void> = Object.fromEntries(Object.entries(P).map(([k, p]) => [k, OWN[k] ?? ((s: Sketch) => draw(s, p))]))
