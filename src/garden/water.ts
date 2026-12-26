/**
 * How often a planting needs water, worked out from the season, the zone and its stage.
 *
 * Water use is the FAO method: a reference figure from the month's mean temperature
 * (Blaney-Criddle, latitude 45° N, fao.org/4/s2022e) times a crop factor for the stage (FAO Irrigation
 * and Drainage Paper 56, table 12). One watering refills the part of the root zone a plant can easily
 * use in ordinary garden soil, with root depths from University of Nebraska Extension G2189. Rain is
 * the 1991-2020 average at Grospierres (Météo-France 07101001), and only its useful share counts.
 */
import { addDays, parse } from '../lib/dates'
import { lasting, type Crop } from './crops'
import { daysBetween, meanTemp, type Forecast, type Planted } from './forecast'
import { cropOf } from './plants'
import type { GardenSettings } from './types'
import { zoneOf } from './zones'

const DAYLIGHT = [.20, .23, .27, .30, .34, .35, .34, .32, .28, .24, .21, .20]
const RAIN = [90.4, 57.6, 63.8, 83.7, 89.1, 59.4, 49.7, 64.6, 140.8, 152.6, 150.2, 92.8]
/** The part of a month's rain that plants can use, per day, in mm (FAO). */
const usefulRain = (m: number) => Math.max(0, RAIN[m] > 75 ? 0.8 * RAIN[m] - 25 : 0.6 * RAIN[m] - 10) / 30

/** Crop factor when young, and at full size. */
const FACTOR: Record<string, [number, number]> = {
  Nightshade: [0.6, 1.15], Squash: [0.5, 1], Legume: [0.4, 1.1], Grass: [0.4, 1.15], Cabbage: [0.7, 1.05], Carrot: [0.7, 1.05],
  Allium: [0.7, 1.05], Beet: [0.6, 1.05], Daisy: [0.7, 1], Rose: [0.4, 0.95],
}
/** Depth of the roots that do most of the drinking, in cm. */
const DEEP = new Set(['tomato', 'squash', 'melon', 'courgette', 'sweetcorn', 'parsnip', 'asparagus', 'artichoke', 'rhubarb', 'raspberry', 'grape', 'sunflower', 'hop'])
const SHALLOW = new Set(['lettuce', 'salad-leaves', 'radish', 'spinach', 'spring-onion', 'chives', 'endive', 'chicory', 'bulb-fennel', 'strawberry', 'wild-strawberry', 'rocket', 'mizuna', 'lambs-lettuce', 'basil', 'coriander', 'chervil', 'dill', 'celery', 'celeriac', 'onion', 'garlic', 'shallot'])
const soakOf = (c: Crop) => DEEP.has(c.key) ? 25 : SHALLOW.has(c.key) ? 10 : 18
/** Ripens better dry: the last watering is this many days before the harvest. */
const DRY_END: Record<string, number> = { garlic: 21, onion: 21, shallot: 21, squash: 14, melon: 7, 'dry-bean': 21 }
/** Settles once and then lives on rain. */
const settles = (c: Crop) => lasting(c) && /settles|Rarely|Sparing|first two years/.test(c.water)

export type Watering = {
  need: 'soak' | 'moist' | 'rain' | 'stop'
  /** Days between waterings when it doesn't rain. */
  every?: number
  /** Litres per m² each time. */
  litres?: number
  /** Litres per plant each time, for plants with room of their own. */
  each?: number
  /** Water used a day, in mm (litres per m²). */
  use?: number
}

/** What one planting needs on a date, or null when it isn't in the ground or no longer needs any. */
export function wateringOn(p: Planted, f: Forecast, s: GardenSettings, day: string): Watering | null {
  const crop = cropOf(p.crop), age = daysBetween(p.planted_on, day)
  if (age < 0) return null
  const stays = lasting(crop)
  if (!stays && f.pickingEnds && day > f.pickingEnds) return null
  if (stays && settles(crop) && age > 365) return null
  const stop = DRY_END[crop.key]
  if (stop && f.from && day > addDays(f.from, -stop)) return { need: 'stop' }
  const m = parse(day).getMonth(), base = DAYLIGHT[m] * (0.46 * meanTemp(day, zoneOf(s.zone).offset) + 8)
  const [young, full] = FACTOR[crop.family] ?? [0.5, 1]
  const grown = stays ? 1 : f.from ? Math.min(1, Math.max(0, (age / Math.max(1, daysBetween(p.planted_on, f.from)) - 0.2) / 0.5)) : 0.5
  const use = base * (stays && (m < 2 || m > 9) ? 0.4 : settles(crop) ? 0.5 : young + (full - young) * grown)
  // From November to February the soil stays moist from the autumn rain.
  if (m > 9 || m < 2 || use * 0.9 <= usefulRain(m)) return { need: 'rain', use }
  if (p.method === 'seed' && age < 14) return { need: 'moist', every: 1, use }
  const soak = !stays && age < 14 ? 10 : soakOf(crop), each = Math.round(soak * (Math.min(crop.spacing, 120) / 100) ** 2)
  return { need: 'soak', every: Math.min(14, Math.max(1, Math.round(soak / use))), litres: soak, use, each: crop.spacing >= 45 ? Math.max(1, each) : undefined }
}

export const RAIN_TEXT = 'Rain usually covers it. Water only if the soil is dry 5 cm down'
export const waterText = (w: Watering): string => {
  if (w.need === 'rain') return RAIN_TEXT
  if (w.need === 'stop') return 'Stop watering so it ripens and keeps'
  if (w.need === 'moist') return 'Keep the surface damp every day until the seedlings are up'
  return `${w.every === 1 ? 'Every day' : `Every ${w.every} days`} without rain, ${w.each ? `about ${w.each} litre${w.each === 1 ? '' : 's'} a plant` : `about ${w.litres} litres per m²`}`
}
