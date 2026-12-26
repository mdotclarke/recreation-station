import { addDays, parse } from '../lib/dates'
import { cropOf, type Crop, type Method } from './crops'
import type { GardenSettings } from './types'

/** Monthly mean °C at Grospierres, Ardèche (127 m), 1991-2020: Météo-France climate sheet 07101001. */
const STATION_MEANS = [5.2, 6.3, 10.1, 12.9, 16.8, 20.9, 23.6, 23.2, 18.8, 14.4, 9.2, 5.7]
const STATION_ALTITUDE = 127
/** Air cools by about 0.6 °C for each 100 m climbed. */
const LAPSE = 0.006
const COOL_REF = 16, WARM_REF = 20

/** Expected mean temperature on a date, interpolated between mid-month values. */
export function meanTemp(date: string, altitude: number): number {
  const d = parse(date), m = d.getMonth()
  const pos = (d.getDate() - 15) / 30
  const other = (m + (pos < 0 ? 11 : 1)) % 12
  const t = STATION_MEANS[m] + (STATION_MEANS[other] - STATION_MEANS[m]) * Math.min(Math.abs(pos), 0.5)
  return t - (altitude - STATION_ALTITUDE) * LAPSE
}

/** Share of a "good weather" growing day that this date gives the crop. */
function growth(crop: Crop, date: string, altitude: number): number {
  const ref = crop.tender ? WARM_REF : COOL_REF
  return Math.min(1.1, Math.max(0, (meanTemp(date, altitude) - crop.base) / (ref - crop.base)))
}

/** Date on which `need` good growing days have built up, or null if that takes over 18 months. */
function reach(crop: Crop, from: string, need: number, altitude: number): string | null {
  let sum = 0
  for (let i = 0; i < 540; i++) {
    const day = addDays(from, i)
    if (sum >= need) return day
    sum += growth(crop, day, altitude)
  }
  return null
}

const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5)

export function growingDays(crop: Crop, method: Method, packetDays: number | null): [number, number] {
  if (packetDays) return [packetDays * 0.95, packetDays * 1.1]
  const shift = method === crop.from ? 0 : (crop.nursery ?? 0) * (method === 'seed' ? 1 : -1)
  return [crop.days[0] + shift, crop.days[1] + shift]
}

export type FeedDate = { when: string; what: string; date: string; every?: number }
export type Forecast = {
  /** First harvest falls between these dates. Null if the crop won't get there. */
  from: string | null; to: string | null
  pickingEnds: string | null
  feeds: FeedDate[]
  warnings: string[]
}
export type Planted = { crop: string; method: Method; planted_on: string; packet_days: number | null }

export function forecast(p: Planted, s: GardenSettings): Forecast {
  const crop = cropOf(p.crop)
  const year = Number(p.planted_on.slice(0, 4))
  const warnings: string[] = []
  let from: string | null, to: string | null

  if (crop.season && !p.packet_days) {
    let y = year
    while (daysBetween(p.planted_on, `${y}-${crop.season[0]}`) < 60) y++
    from = `${y}-${crop.season[0]}`; to = `${y}-${crop.season[1]}`
    if (crop.key === 'garlic' && Number(p.planted_on.slice(5, 7)) >= 3 && y === year) warnings.push('Spring-planted garlic makes smaller bulbs. October to January is best.')
    if (crop.key === 'strawberry' && y === year) warnings.push('Expect a light crop in the first summer and a full one the year after.')
  } else {
    const [lo, hi] = growingDays(crop, p.method, p.packet_days)
    from = reach(crop, p.planted_on, lo, s.altitude_m)
    to = reach(crop, p.planted_on, hi, s.altitude_m)
  }

  let pickingEnds = to && (crop.season ? to : addDays(to, crop.picking * 7))
  if (crop.tender) {
    const lastFrost = `${year}-${s.last_frost}`
    let firstFrost = `${year}-${s.first_frost}`
    if (firstFrost <= p.planted_on) firstFrost = `${year + 1}-${s.first_frost}`
    // Tubers go in below the soil and take 3 to 4 weeks to show, so they can start earlier.
    const safeFrom = crop.key === 'potato' ? addDays(lastFrost, -28) : lastFrost
    if (p.planted_on < safeFrom) warnings.push('Frost risk: this goes in before the average last frost, so it needs a tunnel or fleece.')
    else if (p.planted_on > `${year}-${s.first_frost}`) warnings.push('Frost risk: this goes in after the average first autumn frost.')
    if (!from || from > firstFrost) {
      from = to = null
      warnings.push('Unlikely to be ready before the first autumn frost. Plant earlier or choose a faster variety.')
    } else if (to && to > firstFrost) warnings.push('Tight: a cool year could bring frost before it is ready.')
    if (!from) pickingEnds = null
    else if (pickingEnds && pickingEnds > firstFrost) pickingEnds = firstFrost
  } else if (!from) warnings.push('Too cold to reach harvest from this date.')

  const span = from ? daysBetween(p.planted_on, from) : 0
  const feeds = from ? crop.feeds.map(f => {
    let date = addDays(p.planted_on, Math.round(span * f.at))
    if (!crop.season) date = reach(crop, p.planted_on, growingDays(crop, p.method, p.packet_days)[0] * f.at, s.altitude_m) ?? date
    return { when: f.when, what: f.what, every: f.every, date }
  }) : []
  return { from, to, pickingEnds, feeds, warnings }
}

/** The next time this feed is due on or after `now`, or null once it is over. */
export function nextFeed(f: FeedDate, until: string | null, now: string): string | null {
  if (f.date >= now) return f.date
  if (!f.every || !until) return null
  const next = addDays(f.date, Math.ceil(daysBetween(f.date, now) / f.every) * f.every)
  return next <= until ? next : null
}

export type Stage = 'planned' | 'growing' | 'ready' | 'over'
export function stageOf(plantedOn: string, f: Forecast, now: string): Stage {
  if (plantedOn > now) return 'planned'
  if (f.pickingEnds && f.pickingEnds < now) return 'over'
  return f.from && f.from <= now ? 'ready' : 'growing'
}
export function progress(plantedOn: string, f: Forecast, now: string): number {
  if (!f.from || plantedOn >= now) return 0
  return Math.min(1, daysBetween(plantedOn, now) / Math.max(1, daysBetween(plantedOn, f.from)))
}
export { daysBetween }
