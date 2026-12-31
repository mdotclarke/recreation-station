import { goesIn, type Window } from './forecast'
import { cropOf } from './plants'
import type { GardenSettings, PlantSet } from './types'

/** The garden's village. It rises from 271 m by the river to 974 m, so the zone depends on where the garden sits. */
export const PLACE = { name: 'Saint-Étienne-de-Serre' }
/** The hamlet the garden is in, at about 375 m on a valley floor. Rounded to about a kilometre. */
export const GARDEN = { name: 'Le Sablas', lat: 44.78, lon: 4.52 }
export const HEIGHTS = [
  { zone: '8b', label: 'Low ground, under 350 m' }, { zone: '8a', label: 'Le Sablas and the village, 350 to 750 m' }, { zone: '7b', label: 'High slopes, above 750 m' },
] as const

/** A ready-made set. It can be copied, but not changed. */
export type Suggested = Omit<PlantSet, 'sort'> & {
  about: string
  /** The part of the year it is planted in, as MM-DD. */
  season: [string, string]
  /** Plants that want to be in sooner than the season ends, as MM-DD. */
  last?: Record<string, string>
  /** A word on each plant, in planting order. */
  notes: Record<string, string>
}

const make = (s: Omit<Suggested, 'crops'>): Suggested => ({ ...s, crops: Object.keys(s.notes) })

export const SUGGESTED: Suggested[] = [
  make({
    id: 'suggested-spring', name: 'Spring planting', season: ['02-15', '06-15'],
    // Cool-season plants bolt or stall if they go in as the heat arrives.
    last: { spinach: '04-20', pea: '05-10', cabbage: '05-15', onion: '04-30', potato: '05-20', celeriac: '05-31' },
    about: 'The main crops of a production garden here. Hardy ones go in from the end of winter, and tender ones once the last frosts have passed.',
    notes: {
      spinach: 'The first sowing outdoors, and picked before the heat.', pea: 'Likes the cool spring and clears its bed in time for a second planting.', cabbage: 'Early kinds head up before high summer.',
      onion: 'Needs the long season, and stores into winter.', lettuce: 'Plant a few every two weeks.', radish: 'Ready in about a month, between slower rows.',
      carrot: 'Sow for summer bunches.', beetroot: 'Easy, and good small or large.', chard: 'One planting picks until the frosts.', celeriac: 'Needs the whole season, and water through the summer.',
      potato: 'A mountain staple. Early kinds free their bed by midsummer.', 'dwarf-bean': 'Sow once the soil is warm, and again a month later.', courgette: 'Crops heavily from a few plants.',
      squash: 'Stores for months. It needs to be in early to ripen at this height.', tomato: 'Best in a tunnel or against a warm south wall. Small market gardens in the region mostly keep it under cover.',
    },
  }),
  make({
    id: 'suggested-second', name: 'Second planting', season: ['06-20', '09-30'],
    last: { carrot: '07-31' },
    about: 'For beds that empty from late June, after peas, early potatoes, spinach and spring salads. These crop in autumn and winter.',
    notes: {
      leek: 'First in, as soon as peas or early potatoes are out. Picks through winter.', 'dwarf-bean': 'A last sowing, picked before the first frost.', chicory: 'Hardy, and at its best in the cold months.',
      carrot: 'Sow by mid July for roots to store. Keep the row damp and shaded until it is up.', cauliflower: 'Heads in autumn. Pick before hard frost, which blackens it.', endive: 'Curly and broad-leaved kinds follow the summer lettuces.',
      cabbage: 'Savoy and other winter kinds stand light frost.', lettuce: 'Autumn heads. Shade the young plants in a heatwave.', kale: 'The hardiest of the cabbages, picked all winter.',
      beetroot: 'Sow by mid July for full size, later for small roots.', turnip: 'Quick, and sweeter after cool nights.', spinach: 'The late summer sowing gives more than the spring one.',
      radish: 'Fills any gap until September.', 'lambs-lettuce': 'The last sowing of the year, for winter salads.',
    },
  }),
]

/** The next time round for a set: this season while it lasts, then next year's. */
export function spanOf(s: Suggested, now: string): Window {
  const y = Number(now.slice(0, 4)) + (now.slice(5) > s.season[1] ? 1 : 0), from = `${y}-${s.season[0]}`
  return { from: from > now ? from : now, to: `${y}-${s.season[1]}` }
}
/** When a plant of the set can go in: its dates for this garden's zone, cut to the set's season. */
export function timeFor(s: Suggested, key: string, settings: GardenSettings, now: string): Window | undefined {
  const on = (day: string) => {
    const span = spanOf(s, day), last = s.last?.[key], end = last ? `${span.to.slice(0, 4)}-${last}` : span.to
    const w = goesIn(cropOf(key), settings, span)
    const cut = w && { from: w.from > span.from ? w.from : span.from, to: w.to < end ? w.to : end }
    return cut && cut.from <= cut.to ? cut : undefined
  }
  // Once it is too late this season, next year's dates.
  return on(now) ?? on(`${Number(now.slice(0, 4)) + 1}-01-01`)
}

export const SOURCES = [
  { label: 'Chamber of agriculture: crops of small organic market gardens in Rhône-Alpes', url: 'https://ain.chambres-agriculture.fr/fileadmin/user_upload/National/FAL_commun/publications/Auvergne-Rhone-Alpes/AB_Ref_systeme_RA_Maraichage_moins_1ha_2017.pdf' },
  { label: 'Chamber of agriculture of the Ardèche: market gardens and summer heat', url: 'https://aura.chambres-agriculture.fr/fileadmin/user_upload/National/FAL_commun/publications/Auvergne-Rhone-Alpes/07_Fiche-climat_Maraichage_2023.pdf' },
  { label: 'Ferme de Sainte Marthe: vegetables for mountain gardens', url: 'https://fermedesaintemarthe.com/en/blogs/techniques-de-culture-au-potager/cultiver-un-potager-en-montagne' },
  { label: 'Ferme de Sainte Marthe: what to sow and plant in August', url: 'https://fermedesaintemarthe.com/en/blogs/calendrier-de-culture/que-faire-au-jardin-en-aout' },
]
