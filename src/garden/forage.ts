import { LOOKALIKES, type Lookalike, type SourceKey } from './lookalikes'
import { MUSHROOMS, TOXIC_MUSHROOMS } from './mushrooms'
import PHOTOS from './photos.json'
import SIGHTINGS from './sightings.json'
import { WILD } from './wild'

export type Kind = 'leaf' | 'flower' | 'fruit' | 'mushroom'
export const KINDS: Record<Kind, string> = { leaf: 'Leaves and herbs', flower: 'Flowers', fruit: 'Fruit and nuts', mushroom: 'Mushrooms' }

export type Place = 'chestnut' | 'wood' | 'meadow' | 'hedge' | 'dry' | 'water' | 'village' | 'plateau'
export const PLACES: Record<Place, string> = {
  chestnut: 'Chestnut groves', wood: 'Oak, beech and pine woods', meadow: 'Meadows and pasture', hedge: 'Hedges and wood edges',
  dry: 'Dry hills and garrigue', water: 'Streams and damp ground', village: 'Villages, walls and gardens', plateau: 'High plateau and heath',
}

/** The kinds of ground where each one is worth looking for. */
const WHERE: Record<string, string> = {
  nettle: 'village hedge water', 'wild-garlic': 'wood water', dandelion: 'meadow village', sorrel: 'meadow plateau', purslane: 'village', 'fat-hen': 'village',
  'good-king-henry': 'plateau village', chickweed: 'village', 'garlic-mustard': 'hedge wood', 'salad-burnet': 'dry meadow', 'lambs-lettuce': 'dry village', 'wild-rocket': 'dry village',
  navelwort: 'village chestnut', bittercress: 'village', 'shepherds-purse': 'village meadow', 'sow-thistle': 'village', 'bladder-campion': 'meadow dry plateau', ribwort: 'meadow plateau',
  mallow: 'village', hop: 'water hedge', 'wild-asparagus': 'dry', watercress: 'water', 'ground-ivy': 'hedge wood', daisy: 'meadow village', violet: 'hedge wood', borage: 'village dry',
  'red-clover': 'meadow plateau', elder: 'hedge village water', 'lime-tree': 'village wood', 'false-acacia': 'hedge water', thyme: 'dry', oregano: 'dry hedge', 'winter-savory': 'dry',
  'lemon-balm': 'village', 'apple-mint': 'water', 'wild-fennel': 'dry village', bay: 'village dry', juniper: 'plateau dry', 'wild-strawberry': 'hedge wood chestnut', bramble: 'hedge chestnut',
  bilberry: 'plateau wood', 'wild-cherry': 'wood hedge', sloe: 'hedge', hawthorn: 'hedge', 'dog-rose': 'hedge plateau', 'cornelian-cherry': 'dry hedge', 'strawberry-tree': 'dry', fig: 'village dry water',
  chestnut: 'chestnut', hazel: 'hedge water', walnut: 'village meadow',
  cep: 'chestnut wood plateau', 'summer-cep': 'chestnut wood', 'bronze-cep': 'chestnut wood', girolle: 'chestnut wood', 'winter-chanterelle': 'wood plateau', 'black-trumpet': 'wood', hedgehog: 'wood chestnut',
  parasol: 'meadow hedge plateau', morel: 'hedge water', 'shaggy-inkcap': 'village meadow', 'saffron-milkcap': 'wood', beefsteak: 'chestnut wood', 'fairy-ring': 'meadow plateau', caesar: 'chestnut wood',
}

export type Forage = {
  key: string; name: string; latin: string; fr: string; kind: Kind
  season: [string, string]; habitat: string; places: Place[]
  parts: string; look: string[]; mistakes: { key: string; tell: string; source: SourceKey }[]
  use: string; caution: string
  source: { label: string; url: string } | null
}

const kindOf = (type?: string): Kind => type === 'flower' ? 'flower' : type === 'fruit' || type === 'nut' ? 'fruit' : 'leaf'

export const FORAGE: Forage[] = [
  ...WILD.map(w => ({
    key: w.key, name: w.name, latin: w.latin, fr: w.fr!, kind: kindOf(w.type), season: w.season!, habitat: w.habitat, places: WHERE[w.key].split(' ') as Place[],
    parts: w.parts!, look: w.look, mistakes: w.mistakes, use: w.use, caution: w.caution!,
    source: { label: 'Plants For A Future', url: `https://pfaf.org/user/Plant.aspx?LatinName=${(w.pfaf ?? w.latin).replace(' ', '+')}` },
  })),
  ...MUSHROOMS.map(m => ({
    ...m, kind: 'mushroom' as const, places: WHERE[m.key].split(' ') as Place[], parts: 'Young, firm mushrooms, well cooked',
    source: m.page ? { label: 'First Nature', url: `https://www.first-nature.com/fungi/${m.page}.php` } : null,
  })),
]
export const forageOf = (key: string) => FORAGE.find(f => f.key === key)

export const DANGERS: Lookalike[] = [...LOOKALIKES, ...TOXIC_MUSHROOMS]
export const dangerOf = (key: string) => DANGERS.find(d => d.key === key)!
/** The forageable plants that a poisonous one gets mistaken for. */
export const mistakenFor = (key: string) => FORAGE.filter(f => f.mistakes.some(m => m.key === key))

export type Photo = { file: string; by: string; licence: string; id: number; shows?: string }
export const photosOf = (key: string): Photo[] => (PHOTOS as Record<string, Photo[]>)[key] ?? []
export const photoUrl = (p: Photo) => `${import.meta.env.BASE_URL}foraging/${p.file}`

export type Sightings = { total: number; dots: [number, number][] }
export const sightingsOf = (key: string): Sightings | undefined => (SIGHTINGS.plants as unknown as Record<string, Sightings>)[key]
export const OUTLINE: { path: string; w: number; h: number; towns: { name: string; x: number; y: number }[] } = SIGHTINGS.map

/** Months (0 to 11) that a MM-DD season touches for more than a few days. */
export function monthsOf([a, b]: [string, string]): Set<number> {
  const from = Number(a.slice(0, 2)) - 1 + (a.slice(3) > '27' ? 1 : 0)
  const to = Number(b.slice(0, 2)) - 1 - (b.slice(3) < '04' ? 1 : 0)
  const out = new Set<number>()
  for (let m = from; ; m++) { out.add(m % 12); if (m % 12 === (to + 12) % 12) break }
  return out
}
/** Best before most common: an autumn crop shows ahead of a leaf that is there all year. */
export const seasonLength = (f: Forage) => monthsOf(f.season).size
