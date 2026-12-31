import { cut, fungus, type Fungus } from './fungus'
import { go, range, wob, type Pt, type Sketch } from './ink'

const F = (f: Fungus) => f
const BOLETE = { under: 'pores' as const, ground: 'litter' as const }
const S: Record<string, Fungus> = {
  cep: F({ ...BOLETE, cap: 'dome', w: 62, h: 42, c: '#9a6638', uc: '#f3ecd2', stem: { h: 92, w: 17, foot: 27, c: '#efe2c6', deco: 'net-top' }, flesh: '#fbf8ee' }),
  'summer-cep': F({ ...BOLETE, cap: 'dome', w: 62, h: 38, c: '#bd9560', uc: '#eef0cc', stem: { h: 92, w: 16, foot: 22, c: '#d9bd92', deco: 'net' }, skin: 'cracks', flesh: '#fbf8ee' }),
  'bronze-cep': F({ ...BOLETE, cap: 'dome', w: 62, h: 40, c: '#4d382b', uc: '#f7f2df', stem: { h: 84, w: 18, foot: 25, c: '#b98d63', deco: 'net' }, flesh: '#fbf8ee' }),
  satan: F({ ...BOLETE, cap: 'dome', w: 64, h: 42, c: '#dfddd0', uc: '#c2432c', stem: { h: 72, w: 24, foot: 36, c: '#d0684a', deco: 'net', dark: '1' }, flesh: '#f6eec4', stain: '#7fa6bd' }),
  'bitter-bolete': F({ ...BOLETE, cap: 'dome', w: 60, h: 36, c: '#b08a58', uc: '#e6b9ae', stem: { h: 92, w: 14, foot: 20, c: '#d8bd8c', deco: 'net', dark: '1' }, flesh: '#fbf8ee' }),
  girolle: F({ cap: 'funnel', w: 52, h: 46, c: '#eab23a', under: 'ridges', uc: '#efc252', down: true, stem: { h: 76, w: 11, foot: 7, c: '#efc252' }, flesh: '#fbf0cf', ground: 'moss' }),
  olive: F({ cap: 'funnel', w: 58, h: 40, c: '#d9701f', under: 'gills', uc: '#ee9a34', down: true, stem: { h: 78, w: 10, foot: 7, c: '#dd8a34', deco: 'fibres' }, flesh: '#f0a94c', ground: 'wood' }),
  'false-chanterelle': F({ cap: 'funnel', w: 48, h: 36, c: '#e09a48', under: 'gills', uc: '#e9782a', down: true, stem: { h: 74, w: 7, foot: 6, c: '#c9813c' }, flesh: '#f4d19a', ground: 'moss' }),
  'winter-chanterelle': F({ cap: 'funnel', w: 42, h: 34, c: '#8a6a45', under: 'ridges', uc: '#bdb294', down: true, stem: { h: 96, w: 7, foot: 6, c: '#dcae3c' }, flesh: '#e8cf8e', hollow: 'tube', ground: 'moss' }),
  webcap: F({ cap: 'bump', w: 50, h: 34, c: '#c26a2c', under: 'wide-gills', uc: '#b8622a', stem: { h: 96, w: 9, foot: 8, c: '#d8924c', deco: 'fibres' }, flesh: '#e8bd84', ground: 'moss' }),
  'black-trumpet': F({ cap: 'funnel', w: 44, h: 48, c: '#3d3a3c', under: 'smooth', uc: '#77726f', stem: { h: 92, w: 11, foot: 6, c: '#69645f', deco: 'fibres' }, flesh: '#8b8580', hollow: 'tube', ground: 'litter' }),
  hedgehog: F({ cap: 'dip', w: 60, h: 28, c: '#e6bd8a', under: 'spines', uc: '#f0d9b4', stem: { h: 68, w: 16, foot: 19, c: '#f7f0df' }, flesh: '#fbf6e8', ground: 'litter' }),
  parasol: F({ cap: 'bump', w: 72, h: 36, c: '#d9c19c', under: 'gills', uc: '#f8f4e8', stem: { h: 140, w: 6, foot: 11, c: '#dccaa8', deco: 'snake' }, ring: 'double', foot: 'bulb', skin: 'scales', flesh: '#fbf8ee', ground: 'grass' }),
  'small-lepiota': F({ cap: 'flat', w: 34, h: 18, c: '#e3c3b2', under: 'gills', uc: '#f7f1e2', stem: { h: 58, w: 5, foot: 5.5, c: '#ead5c8', deco: 'scales' }, ring: 'faint', skin: 'small-scales', flesh: '#fbf4ee', ground: 'litter' }),
  'death-cap': F({ cap: 'dome', w: 56, h: 34, c: '#b3b46c', under: 'gills', uc: '#fbf9ef', stem: { h: 116, w: 9, foot: 14, c: '#f2efd9' }, ring: 'skirt', foot: 'bag', flesh: '#fdfcf4', ground: 'litter' }),
  caesar: F({ cap: 'dome', w: 58, h: 34, c: '#e2702a', under: 'gills', uc: '#f3cc55', stem: { h: 108, w: 12, foot: 15, c: '#f4d468' }, ring: 'skirt', foot: 'bag', skin: 'grooves', flesh: '#fdf4cf', ground: 'litter' }),
  'fly-agaric': F({ cap: 'dome', w: 58, h: 34, c: '#cf3a26', under: 'gills', uc: '#fdfbf2', stem: { h: 110, w: 10, foot: 14, c: '#f9f6ea' }, ring: 'skirt', foot: 'rings', skin: 'warts', flesh: '#fdfcf4', ground: 'moss' }),
  'shaggy-inkcap': F({ cap: 'egg', w: 25, h: 84, c: '#f6f2e6', under: 'gills', uc: '#dcc3bd', stem: { h: 44, w: 7, foot: 8, c: '#faf7ec' }, ring: 'faint', skin: 'shaggy', flesh: '#fdfbf4', hollow: 'tube', ground: 'grass' }),
  'common-inkcap': F({ cap: 'bell', w: 36, h: 46, c: '#a8a49a', under: 'gills', uc: '#6d675f', stem: { h: 60, w: 6, foot: 7, c: '#eeeade' }, skin: 'grooves', flesh: '#f1eee4', hollow: 'tube', ground: 'grass' }),
  'saffron-milkcap': F({ cap: 'dip', w: 58, h: 26, c: '#dd8a47', under: 'gills', uc: '#e98a3c', down: true, stem: { h: 60, w: 12, foot: 11, c: '#eaa468', deco: 'pits' }, skin: 'zones', flesh: '#f6dfba', hollow: 'tube', milk: '#e2601c', ground: 'grass' }),
  'woolly-milkcap': F({ cap: 'dip', w: 56, h: 26, c: '#e6a898', under: 'gills', uc: '#f4e2d4', down: true, stem: { h: 60, w: 11, foot: 10, c: '#efcabb' }, skin: 'fur', flesh: '#fbf4ea', milk: '#ffffff', ground: 'grass' }),
  'fairy-ring': F({ cap: 'bump', w: 40, h: 24, c: '#d9b078', under: 'wide-gills', uc: '#f5ead0', stem: { h: 88, w: 4, foot: 4, c: '#e2c697' }, flesh: '#f9f1de', ground: 'grass' }),
  'fools-funnel': F({ cap: 'dip', w: 38, h: 15, c: '#f1ebe0', under: 'gills', uc: '#f2e6d8', down: true, stem: { h: 56, w: 5, foot: 5, c: '#eee4d4', deco: 'fibres' }, skin: 'frost', flesh: '#fbf8f0', ground: 'grass' }),
}

function morel(s: Sketch) {
  s.fill([[-15, 0], [-12, -34], [-13, -58], [13, -58], [12, -34], [16, 0], [0, 4]], '#f3e7cd')
  s.fill([[-30, -60], [-33, -92], [-23, -128], [0, -146], [23, -128], [33, -92], [30, -60], [14, -52], [-14, -52]], '#cfa968')
  for (let r = 0; r < 7; r++) for (let i = 0; i < 6; i++) { const y = -64 - r * 11.6, W = 30 * Math.sqrt(Math.max(.05, 1 - ((-y - 90) / 62) ** 2)), x = ((i + (r % 2) * .5) / 5.4 * 2 - 1) * W; if (Math.abs(x) < W * .95) s.fill([[x - W * .16, y], [x - W * .06, y - 5.6], [x + W * .13, y - 4.6], [x + W * .16, y + 2], [x, y + 5]], '#8d6a38', { line: .75 }) }
  s.name('cap', -20, -112); s.name('edge', 27, -58); s.name('stem', -3, -28)
  const c = s.inset(98, 0, .92)
  c.fill([[-15, 0], [-12, -34], [-14, -56], [-31, -64], [-34, -94], [-23, -128], [0, -146], [23, -128], [34, -94], [31, -64], [14, -56], [12, -34], [16, 0], [0, 4]], '#ead3a6')
  c.fill([[-9, -4], [-7, -34], [-9, -58], [-23, -72], [-25, -96], [-16, -120], [0, -133], [16, -120], [25, -96], [23, -72], [9, -58], [7, -34], [10, -4]], '#80755f', { line: .6 })
  c.hatch(range(14).map(i => { const a = -2.5 + i * .37, x = Math.sin(a) * 32, y = -96 - Math.cos(a) * 40; return [[x, y], [x * .84, y * .97 - 2]] as Pt[] }), .6)
  c.name('inside', 0, -80); ground(s)
}
const ground = (s: Sketch) => s.hatch(range(22).map(i => { const x = -36 + i * 3.4 + wob(i) * 2; return [[x, 4], [x + wob(i + 7) * 3, -4 - Math.abs(wob(i)) * 4]] as Pt[] }), .5)
function falseMorel(s: Sketch) {
  s.fill([[-15, 0], [-13, -30], [-14, -48], [14, -48], [13, -28], [16, 0], [0, 4]], '#efe2d2')
  s.hatch([[[-5, -4], [-6, -40]], [[5, -6], [4, -40]]], .5)
  s.fill([[-34, -46], [-48, -62], [-44, -88], [-26, -98], [-14, -112], [8, -106], [24, -110], [42, -94], [50, -70], [38, -48], [20, -40], [4, -47], [-14, -39]], '#96492f')
  for (const l of [[[-40, -58], [-30, -72], [-38, -84]], [[-26, -48], [-16, -62], [-24, -78], [-12, -92]], [[-8, -46], [2, -60], [-6, -74], [6, -88], [-2, -102]], [[12, -46], [20, -60], [12, -72], [24, -84], [16, -100]], [[30, -52], [36, -66], [28, -78], [40, -88]], [[-14, -68], [0, -66], [12, -72]], [[-26, -82], [-12, -82], [4, -80]], [[20, -62], [30, -60], [44, -66]]] as Pt[][]) s.line(l, 1.1)
  s.name('cap', -26, -88); s.name('stem', 0, -22)
  cut(s.inset(112, 0, .85), { cap: 'dome', w: 48, h: 56, c: '', under: 'smooth', uc: '', stem: { h: 62, w: 13, foot: 15, c: '' }, flesh: '#ecd2bd', hollow: 'chambers' }); ground(s)
}
function beefsteak(s: Sketch) {
  s.fill([[-64, 6], [-60, -150], [-26, -150], [-22, -100], [-28, -50], [-20, 6]], '#b7a285', { smooth: false })
  s.hatch(range(15).map(i => { const x = -58 + (i % 5) * 8, y = -140 + i * 9.4; return [[x, y], [x + 3, y + 9], [x - 1, y + 18]] as Pt[] }), .7)
  s.fill([[-26, -66], [8, -58], [48, -62], [62, -74], [52, -66], [40, -50], [4, -46], [-24, -52]], '#ecd49a')
  s.hatch(range(60).map(i => { const x = -18 + Math.abs(wob(i)) * 66, y = -56 + wob(i * 3) * 5; return [[x, y], [x + .9, y]] as Pt[] }), .8)
  s.fill([[-26, -88], [-4, -98], [30, -98], [56, -86], [63, -73], [46, -62], [10, -58], [-26, -65]], '#b03a30')
  s.hatch(range(16).map(i => { const x = -18 + i * 4.8; return [[x, -88 + wob(i) * 3], [x + 5, -76 + wob(i + 4) * 4]] as Pt[] }), .45)
  s.name('cap', 20, -84); s.name('under', 18, -52); s.name('stem', -42, -110)
  const c = s.inset(122, -46, 1); c.fill([[-32, -18], [-10, -34], [22, -32], [38, -12], [32, 2], [-30, 4]], '#cf5a4c')
  c.hatch(range(9).map(i => [[-28 + i * 2, -14 + i * 1], [-6 + i * 3, -28 + i * 3.4], [24 + i, -24 + i * 3]] as Pt[]), .8); c.fill([[-30, 4], [32, 2], [30, 10], [-28, 12]], '#ecd49a'); c.hatch(range(22).map(i => [[-28 + i * 2.7, 4], [-28 + i * 2.7, 11]] as Pt[]), .5)
  c.fill([[6, 12], [9, 19], [6, 22], [3, 19]], '#a8241f', { line: .6 }); c.name('flesh', -4, -14)
}

/** Smaller companions, where growing in a clump is part of how you know it. */
const CLUMP: Record<string, [number, number][]> = { olive: [[-34, .62], [40, .55]], 'common-inkcap': [[-38, .72], [36, .6]], 'fools-funnel': [], 'winter-chanterelle': [[-46, .5]], girolle: [[-58, .42]] }

export const FUNGI: Record<string, (s: Sketch) => void> = {
  morel, 'false-morel': falseMorel, beefsteak,
  ...Object.fromEntries(Object.entries(S).map(([key, f]) => [key, (s: Sketch) => {
    for (const [x, k] of CLUMP[key] ?? []) { const m = s.inset(x, 0, k); const keep = { ...s.at }; fungus(m, f); for (const j in s.at) delete s.at[j]; Object.assign(s.at, keep) }
    fungus(s, f)
    const gap = f.w * 1.9 + 14 + (CLUMP[key]?.some(([x]) => x > 0) ? 14 : 0)
    cut(s.inset(gap, 0, .82), f)
    if (key === 'fairy-ring') { const c = s.inset(gap + 2, -100, 1); c.line([go(0, 0, 0, 0), [10, 4], [14, -6], [4, -12], [-8, -4], [-4, 8], [12, 12]], 3.2); c.name('twist', 10, -4) }
  }])),
}
