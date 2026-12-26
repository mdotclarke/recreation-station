/**
 * Crop reference data for the planner.
 *
 * `days` is the time to first harvest in good growing weather, from the crop's usual starting
 * point (`from`). forecast.ts stretches it for cooler months. Days and spacing are drawn from
 * University of Missouri Extension G6201 and Virginia Cooperative Extension 426-331. `nitrogen` is
 * the season total in g/m² (soil supply included) from University of Nebraska Extension G945.
 * Crops not in those tables, and the organic feeding wording, use general growing practice.
 */
export type Shape = 'stalk' | 'flower' | 'nut' | 'round' | 'long' | 'leaf' | 'head' | 'root' | 'bulb' | 'pod' | 'gourd' | 'herb' | 'berry' | 'cob' | 'tuber'
export type Method = 'seed' | 'plant'
export type Feed = {
  /** How far through the time to first harvest this falls: 0 = planting, 1 = first pick. */
  at: number
  when: string
  what: string
  /** Repeat every n days until picking ends. */
  every?: number
}
/** What the catalogue shows and filters on, beyond the growing figures. */
export type Info = {
  latin: string; fr: string
  type: 'vegetable' | 'salad' | 'herb' | 'fruit' | 'nut' | 'flower'
  life: 'annual' | 'perennial' | 'shrub' | 'tree'
  /** The least light it does well in. */
  light: 'sun' | 'part' | 'shade'
  /** Copes with dry soil once established. */
  dry?: boolean
  pollinators?: boolean
  /** Coldest USDA zone it survives outside, for plants that stay in the ground. */
  hardy?: number
  /** Months it keeps after picking. */
  stores?: number
  parts: string
  caution?: string
}
export type Crop = Partial<Info> & {
  key: string; name: string; family: string; shape: Shape; color: string
  days: [number, number]; from: Method
  /** Days of indoor raising that a transplant saves over sowing in place. Omit if only `from` applies. */
  nursery?: number
  /** Fixed yearly harvest window [from, to] as MM-DD, for crops led by day length rather than warmth. */
  season?: [string, string]
  /** Fixed outdoor planting windows as MM-DD, used as well as (or, with `season`, instead of) the worked-out one. */
  windows?: [string, string][]
  /** Growth stops below this mean temperature (°C). */
  base: number
  tender: boolean
  spacing: number
  /** Too big or too wild for a bed: it appears in the catalogue only. */
  noBed?: boolean
  /** Years after planting before the first real harvest. */
  wait?: number
  /** Weeks of picking after the first harvest. */
  picking: number
  demand: 'low' | 'medium' | 'high'
  nitrogen?: number
  ph: [number, number]
  prepare: string
  feeds: Feed[]
  avoid?: string
  water: string
  ready: string
}

export const COMPOST_HEAVY = 'Work in about 5 cm of well-rotted manure or compost (50 litres per m²).'
export const COMPOST_MED = 'Spread about 2 to 3 cm of garden compost (25 litres per m²).'
export const COMPOST_LIGHT = 'A bed composted for the previous crop is enough. Don\'t add fresh manure.'
export const POTASH = 'Comfrey or tomato feed (high potash), watered in'
export const NITRO = 'Nettle feed or pelleted chicken manure (nitrogen)'

export const STAPLES: Crop[] = [
  { key: 'tomato', name: 'Tomato', family: 'Nightshade', shape: 'round', color: '#cf4030', days: [70, 85], from: 'plant', nursery: 50, base: 8, tender: true, spacing: 60, picking: 9, demand: 'high', nitrogen: 22, ph: [6, 6.8], prepare: COMPOST_HEAVY,
    feeds: [{ at: 0.3, when: 'Plants about 30 cm tall', what: NITRO }, { at: 0.6, when: 'First fruits the size of a walnut', what: POTASH, every: 14 }],
    avoid: 'Too much nitrogen gives leaves instead of fruit.', water: 'Deep and even. Irregular watering causes split fruit and blossom end rot.', ready: 'Fully coloured and slightly soft.' },
  { key: 'pepper', name: 'Pepper', family: 'Nightshade', shape: 'long', color: '#d8602b', days: [70, 80], from: 'plant', nursery: 60, base: 11, tender: true, spacing: 45, picking: 8, demand: 'medium', nitrogen: 16, ph: [6, 6.8], prepare: COMPOST_MED,
    feeds: [{ at: 0.38, when: 'About 4 weeks after planting out, before flowering', what: NITRO }, { at: 1, when: 'After the first picking', what: POTASH, every: 14 }],
    water: 'Little and often, and mulch to keep the roots warm and moist.', ready: 'Pick green at full size, or wait 2 to 3 weeks more for colour.' },
  { key: 'aubergine', name: 'Aubergine', family: 'Nightshade', shape: 'long', color: '#5d3a6b', days: [80, 90], from: 'plant', nursery: 60, base: 11, tender: true, spacing: 60, picking: 7, demand: 'high', nitrogen: 22, ph: [6, 6.8], prepare: COMPOST_HEAVY,
    feeds: [{ at: 0.7, when: 'First fruit about 2 to 3 cm long', what: POTASH, every: 14 }],
    water: 'Regular and generous in heat.', ready: 'Glossy and firm. Dull skin means it is past its best.' },
  { key: 'potato', name: 'Potato', family: 'Nightshade', shape: 'tuber', color: '#b8904f', days: [100, 120], from: 'plant', base: 6, tender: true, spacing: 30, picking: 6, demand: 'high', nitrogen: 22, ph: [5, 6.5], prepare: COMPOST_HEAVY,
    feeds: [{ at: 0.3, when: 'At earthing up', what: NITRO }, { at: 0.6, when: 'Start of flowering', what: 'Comfrey leaves or feed (potash) along the row' }],
    avoid: 'Lime and wood ash: both encourage scab.', water: 'Most important from flowering onwards, while tubers swell.', ready: 'Earlies once flowers open. Maincrop when the tops die back.' },
  { key: 'courgette', name: 'Courgette', family: 'Squash', shape: 'gourd', color: '#4c7a35', days: [50, 60], from: 'plant', nursery: 21, base: 10, tender: true, spacing: 90, picking: 12, demand: 'high', nitrogen: 17, ph: [6, 6.8], prepare: COMPOST_HEAVY,
    feeds: [{ at: 0.3, when: 'Plants growing away strongly', what: NITRO }, { at: 0.85, when: 'First fruits set', what: POTASH, every: 14 }],
    water: 'About 10 litres per plant a week, at the base.', ready: 'At 10 to 15 cm. Pick every 2 days to keep them coming.' },
  { key: 'squash', name: 'Winter squash', family: 'Squash', shape: 'gourd', color: '#d58a2c', days: [90, 105], from: 'plant', nursery: 21, base: 10, tender: true, spacing: 120, picking: 4, demand: 'high', nitrogen: 17, ph: [6, 6.8], prepare: COMPOST_HEAVY,
    feeds: [{ at: 0.2, when: 'Vines begin to run', what: NITRO }, { at: 0.5, when: 'First fruits set', what: POTASH, every: 21 }],
    water: 'Generous until the fruits reach full size, then stop.', ready: 'Hard skin and corky stalk. Cut before frost and cure for 10 days.' },
  { key: 'cucumber', name: 'Cucumber', family: 'Squash', shape: 'long', color: '#3f7f45', days: [65, 70], from: 'seed', nursery: 21, base: 11, tender: true, spacing: 45, picking: 8, demand: 'high', nitrogen: 17, ph: [6, 6.8], prepare: COMPOST_HEAVY,
    feeds: [{ at: 0.45, when: 'Vines begin to run', what: NITRO }, { at: 1, when: 'After the first harvest', what: POTASH, every: 14 }],
    water: 'Never let it dry out, or the fruit turns bitter.', ready: 'Firm and evenly green, before any yellowing.' },
  { key: 'sweetcorn', name: 'Sweetcorn', family: 'Grass', shape: 'cob', color: '#e0b13a', days: [75, 88], from: 'seed', nursery: 18, base: 8, tender: true, spacing: 30, picking: 3, demand: 'high', nitrogen: 18, ph: [6, 6.8], prepare: COMPOST_HEAVY,
    feeds: [{ at: 0.35, when: 'Plants about 30 cm tall', what: NITRO }, { at: 0.65, when: 'Plants about 90 cm tall', what: NITRO }],
    water: 'Critical at flowering and as cobs fill. Plant in blocks for pollination.', ready: 'Silks brown and kernels milky when pierced.' },
  { key: 'dwarf-bean', name: 'Dwarf bean', family: 'Legume', shape: 'pod', color: '#6f9c3d', days: [50, 60], from: 'seed', base: 8, tender: true, spacing: 15, picking: 4, demand: 'low', nitrogen: 7, ph: [6, 7], prepare: COMPOST_LIGHT,
    feeds: [], avoid: 'Nitrogen feeds. The roots fix their own.', water: 'Most important from flowering onwards.', ready: 'Pods snap cleanly and seeds are still small.' },
  { key: 'climbing-bean', name: 'Climbing bean', family: 'Legume', shape: 'pod', color: '#477a3a', days: [60, 70], from: 'seed', base: 8, tender: true, spacing: 30, picking: 8, demand: 'medium', nitrogen: 11, ph: [6, 7], prepare: COMPOST_MED,
    feeds: [{ at: 0.4, when: '2 to 3 weeks after emergence, before flowering', what: 'A light mulch of compost' }],
    avoid: 'Strong nitrogen feeds. The roots fix their own.', water: 'Generous from flowering, so the pods set.', ready: 'Pick every 2 to 3 days while the pods are slim.' },
  { key: 'pea', name: 'Pea', family: 'Legume', shape: 'pod', color: '#83b34a', days: [65, 75], from: 'seed', nursery: 14, base: 4, tender: false, spacing: 7.5, picking: 3, demand: 'low', ph: [6, 7], prepare: COMPOST_LIGHT,
    feeds: [], avoid: 'Nitrogen feeds. The roots fix their own.', water: 'At flowering and again as the pods swell.', ready: 'Pods plump but still bright green.' },
  { key: 'broad-bean', name: 'Broad bean', family: 'Legume', shape: 'pod', color: '#5f8f56', days: [85, 100], from: 'seed', nursery: 14, windows: [['10-20', '11-30']], base: 2, tender: false, spacing: 20, picking: 4, demand: 'low', ph: [6, 7], prepare: COMPOST_LIGHT,
    feeds: [], avoid: 'Nitrogen feeds. The roots fix their own.', water: 'At flowering if the weather is dry.', ready: 'Pods filled, with seeds up to thumbnail size.' },
  { key: 'garlic', name: 'Garlic', family: 'Allium', shape: 'bulb', color: '#b59ab0', days: [210, 260], from: 'plant', season: ['06-20', '07-15'], windows: [['10-01', '01-31']], base: 0, tender: false, spacing: 15, picking: 1, demand: 'medium', ph: [6, 7], prepare: COMPOST_MED,
    feeds: [{ at: 0.5, when: 'As growth restarts in late winter', what: NITRO }, { at: 0.72, when: 'Early to mid spring', what: 'A second light nitrogen feed. Stop once bulbs start to swell' }],
    avoid: 'Fresh manure, and nitrogen after bulbs start swelling.', water: 'Only in dry springs. Stop 3 weeks before lifting.', ready: 'Lower third of the leaves yellow.' },
  { key: 'onion', name: 'Onion', family: 'Allium', shape: 'bulb', color: '#c98b3c', days: [100, 120], from: 'plant', nursery: 45, base: 4, tender: false, spacing: 10, picking: 3, demand: 'medium', nitrogen: 15, ph: [6, 7], prepare: COMPOST_MED,
    feeds: [{ at: 0.35, when: 'Leaves growing strongly', what: NITRO }, { at: 0.55, when: 'Before bulbs begin to swell', what: 'A last light nitrogen feed' }],
    avoid: 'Fresh manure, and late nitrogen, which shortens storage.', water: 'Steady until the bulbs swell, then keep dry.', ready: 'Tops flop over and begin to dry.' },
  { key: 'leek', name: 'Leek', family: 'Allium', shape: 'bulb', color: '#6b9a77', days: [100, 120], from: 'plant', nursery: 60, base: 4, tender: false, spacing: 15, picking: 16, demand: 'medium', ph: [6, 7], prepare: COMPOST_MED,
    feeds: [{ at: 0.35, when: 'About 5 to 6 weeks after planting out', what: NITRO }, { at: 0.7, when: 'Late summer', what: 'A second light nitrogen feed' }],
    water: 'In dry spells, about 10 litres per m² a week.', ready: 'From pencil-thick to 3 cm. Stands in the ground through winter.' },
  { key: 'carrot', name: 'Carrot', family: 'Carrot', shape: 'root', color: '#e07b28', days: [70, 85], from: 'seed', base: 4, tender: false, spacing: 7.5, picking: 8, demand: 'low', nitrogen: 15, ph: [6, 6.8], prepare: COMPOST_LIGHT,
    feeds: [{ at: 0.5, when: 'Tops 15 to 20 cm tall, only if growth is pale', what: 'A light nitrogen feed' }],
    avoid: 'Fresh manure and stones, which make the roots fork.', water: 'Keep the seedbed damp until they come up, then water rarely but deeply.', ready: 'Shoulders about 2 cm across.' },
  { key: 'beetroot', name: 'Beetroot', family: 'Beet', shape: 'root', color: '#8c2f51', days: [55, 65], from: 'seed', nursery: 18, base: 4, tender: false, spacing: 10, picking: 8, demand: 'medium', ph: [6.2, 7], prepare: COMPOST_MED,
    feeds: [{ at: 0.5, when: 'Roots starting to swell', what: 'A light general organic feed' }],
    water: 'Every 10 to 14 days when dry, to avoid woody roots.', ready: 'From golf ball to tennis ball size.' },
  { key: 'radish', name: 'Radish', family: 'Cabbage', shape: 'root', color: '#cf3e63', days: [25, 35], from: 'seed', base: 4, tender: false, spacing: 5, picking: 2, demand: 'low', nitrogen: 5, ph: [6, 7], prepare: COMPOST_LIGHT,
    feeds: [], water: 'Keep evenly moist, or they turn hot and split.', ready: 'About 2 cm across. Pick promptly.' },
  { key: 'turnip', name: 'Turnip', family: 'Cabbage', shape: 'root', color: '#a66a98', days: [50, 60], from: 'seed', base: 4, tender: false, spacing: 15, picking: 5, demand: 'medium', ph: [6, 7], prepare: COMPOST_MED,
    feeds: [], water: 'Weekly when dry.', ready: 'Golf ball to tennis ball size.' },
  { key: 'lettuce', name: 'Lettuce', family: 'Daisy', shape: 'head', color: '#8fbf4d', days: [55, 75], from: 'seed', nursery: 25, base: 4, tender: false, spacing: 25, picking: 3, demand: 'high', nitrogen: 22, ph: [6, 7], prepare: COMPOST_MED,
    feeds: [{ at: 0.5, when: 'Once plants are established', what: 'Dilute nettle or seaweed feed', every: 14 }],
    water: 'Little and often. Part shade in July and August stops it bolting.', ready: 'Hearts firm to a gentle squeeze.' },
  { key: 'salad-leaves', name: 'Salad leaves', family: 'Daisy', shape: 'leaf', color: '#7fb24f', days: [35, 50], from: 'seed', nursery: 18, base: 4, tender: false, spacing: 10, picking: 6, demand: 'medium', ph: [6, 7], prepare: COMPOST_MED,
    feeds: [{ at: 1, when: 'After each cut', what: 'Dilute nettle or seaweed feed', every: 14 }],
    water: 'Little and often. Sow again every 3 weeks.', ready: 'Leaves 8 to 10 cm. Cut above the crown and they regrow.' },
  { key: 'spinach', name: 'Spinach', family: 'Beet', shape: 'leaf', color: '#3c7a45', days: [40, 50], from: 'seed', nursery: 18, base: 2, tender: false, spacing: 10, picking: 5, demand: 'medium', nitrogen: 11, ph: [6.5, 7.2], prepare: COMPOST_MED,
    feeds: [{ at: 0.6, when: 'About 3 weeks after emergence', what: NITRO }],
    water: 'Regular. Heat and dry soil make it bolt.', ready: 'Pick outer leaves as soon as they are usable.' },
  { key: 'chard', name: 'Chard', family: 'Beet', shape: 'leaf', color: '#c2446a', days: [55, 65], from: 'seed', nursery: 25, base: 4, tender: false, spacing: 30, picking: 18, demand: 'medium', ph: [6, 7], prepare: COMPOST_MED,
    feeds: [{ at: 1, when: 'Once you start picking', what: NITRO, every: 28 }],
    water: 'Weekly in dry weather.', ready: 'Pick outer leaves at 20 cm and leave the centre to grow.' },
  { key: 'kale', name: 'Kale', family: 'Cabbage', shape: 'leaf', color: '#3f6b5c', days: [60, 75], from: 'seed', nursery: 28, base: 3, tender: false, spacing: 45, picking: 24, demand: 'high', ph: [6.2, 7.2], prepare: COMPOST_MED,
    feeds: [{ at: 0.5, when: 'About 4 weeks after planting out', what: NITRO }, { at: 1, when: 'Once you start picking', what: NITRO, every: 42 }],
    water: 'Weekly while establishing. Net against cabbage whites.', ready: 'Pick lower leaves first. Sweeter after frost.' },
  { key: 'cabbage', name: 'Cabbage', family: 'Cabbage', shape: 'head', color: '#6fa07a', days: [70, 85], from: 'plant', nursery: 35, base: 3, tender: false, spacing: 45, picking: 4, demand: 'high', ph: [6.5, 7.5], prepare: COMPOST_HEAVY,
    feeds: [{ at: 0.4, when: 'About 4 weeks after planting out', what: NITRO }, { at: 0.65, when: 'Hearts starting to form', what: NITRO }],
    avoid: 'Acid soil, which brings clubroot. Lime the autumn before if pH is below 6.5.', water: 'Generous as the hearts form.', ready: 'Heart is solid.' },
  { key: 'broccoli', name: 'Broccoli', family: 'Cabbage', shape: 'head', color: '#4f8450', days: [70, 80], from: 'plant', nursery: 35, base: 2, tender: false, spacing: 45, picking: 5, demand: 'high', nitrogen: 20, ph: [6.5, 7.5], prepare: COMPOST_HEAVY,
    feeds: [{ at: 0.4, when: '4 weeks after planting out', what: NITRO }, { at: 0.75, when: 'Heads beginning to form', what: NITRO }],
    water: 'Never let it dry out as the heads form.', ready: 'Head tight, before any yellow shows. Side shoots follow.' },
  { key: 'basil', name: 'Basil', family: 'Mint', shape: 'herb', color: '#4f9a47', days: [30, 40], from: 'plant', nursery: 35, base: 11, tender: true, spacing: 25, picking: 12, demand: 'low', ph: [6, 7], prepare: COMPOST_MED,
    feeds: [{ at: 1, when: 'Once you start picking', what: 'Dilute seaweed feed', every: 28 }],
    water: 'In the morning, at the base.', ready: 'Pinch out tips above a leaf pair, before flowering.' },
  { key: 'parsley', name: 'Parsley', family: 'Carrot', shape: 'herb', color: '#468a3c', days: [70, 90], from: 'seed', nursery: 35, base: 4, tender: false, spacing: 20, picking: 20, demand: 'medium', ph: [6, 7], prepare: COMPOST_MED,
    feeds: [{ at: 1, when: 'Once you start picking', what: 'Dilute nettle or seaweed feed', every: 28 }],
    water: 'Keep moist while it germinates, which can take 4 weeks.', ready: 'Cut outer stems at the base.' },
  { key: 'strawberry', name: 'Strawberry', family: 'Rose', shape: 'berry', color: '#d63a45', days: [60, 80], from: 'plant', season: ['05-20', '06-30'], windows: [['08-01', '09-30'], ['03-01', '04-15']], base: 0, tender: false, spacing: 35, picking: 0, demand: 'medium', ph: [5.5, 6.5], prepare: COMPOST_MED,
    feeds: [{ at: 0.75, when: 'First flowers', what: POTASH, every: 14 }],
    avoid: 'High nitrogen, which gives leaves instead of fruit.', water: 'As fruits swell. Mulch with straw.', ready: 'Red all over, picked in the cool of the morning.' },
]

export const OTHER: Crop = {
  key: 'other', name: 'Other plant', family: 'Other', shape: 'leaf', color: '#7a8a6a', days: [60, 80], from: 'plant', base: 5, tender: false, spacing: 30, picking: 4,
  demand: 'medium', ph: [6, 7], prepare: COMPOST_MED, feeds: [], water: 'Check the seed packet or label.', ready: 'Check the seed packet or label.',
}

export const lasting = (c: Crop) => c.life != null && c.life !== 'annual'
export const canStart = (c: Crop, m: Method) => m === c.from || c.nursery != null || c.key === 'other'
