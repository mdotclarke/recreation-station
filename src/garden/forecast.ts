import { addDays, parse } from '../lib/dates'
import { cropOf, type Crop, type Method } from './crops'
import type { GardenSettings } from './types'
import { zoneOf } from './zones'

/** Monthly mean °C at Grospierres, Ardèche (127 m), 1991-2020: Météo-France climate sheet 07101001. */
const STATION_MEANS = [5.2, 6.3, 10.1, 12.9, 16.8, 20.9, 23.6, 23.2, 18.8, 14.4, 9.2, 5.7]
const COOL_REF = 16, WARM_REF = 20

/** Expected mean temperature on a date, interpolated between mid-month values. */
export function meanTemp(date: string, offset: number): number {
  const d = parse(date), m = d.getMonth()
  const pos = (d.getDate() - 15) / 30
  const other = (m + (pos < 0 ? 11 : 1)) % 12
  const t = STATION_MEANS[m] + (STATION_MEANS[other] - STATION_MEANS[m]) * Math.min(Math.abs(pos), 0.5)
  return t + offset
}

/** Share of a "good weather" growing day that this date gives the crop. */
function growth(crop: Crop, date: string, offset: number): number {
  const ref = crop.tender ? WARM_REF : COOL_REF
  return Math.min(1.1, Math.max(0, (meanTemp(date, offset) - crop.base) / (ref - crop.base)))
}

/** Date on which `need` good growing days have built up, or null if that takes over 18 months. */
function reach(crop: Crop, from: string, need: number, offset: number): string | null {
  let sum = 0
  for (let i = 0; i < 540; i++) {
    const day = addDays(from, i)
    if (sum >= need) return day
    sum += growth(crop, day, offset)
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
  const { offset } = zoneOf(s.zone)
  const warnings: string[] = []
  let from: string | null, to: string | null

  if (crop.season && !p.packet_days) {
    // Seasons are written for zone 8a. Spring comes roughly 5 days later for each °C cooler.
    const later = Math.round((zoneOf('8a').offset - offset) * 5)
    let y = year
    while (daysBetween(p.planted_on, `${y}-${crop.season[0]}`) < 60) y++
    from = addDays(`${y}-${crop.season[0]}`, later); to = addDays(`${y}-${crop.season[1]}`, later)
    if (crop.key === 'garlic' && Number(p.planted_on.slice(5, 7)) >= 3 && y === year) warnings.push('Spring-planted garlic makes smaller bulbs. October to January is best.')
    if (crop.key === 'strawberry' && y === year) warnings.push('Expect a light crop in the first summer and a full one the year after.')
  } else {
    const [lo, hi] = growingDays(crop, p.method, p.packet_days)
    from = reach(crop, p.planted_on, lo, offset)
    to = reach(crop, p.planted_on, hi, offset)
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
    if (!crop.season) date = reach(crop, p.planted_on, growingDays(crop, p.method, p.packet_days)[0] * f.at, offset) ?? date
    return { when: f.when, what: f.what, every: f.every, date }
  }) : []
  return { from, to, pickingEnds, feeds, warnings }
}

export type Window = { from: string; to: string }

/**
 * When a crop can go outside in this zone, as dates in the given year (a window may run into the
 * next). It opens once frost has passed and the soil is warm enough, and closes at the last date
 * that still leaves time to reach harvest before the cold. Empty if the zone is too cold.
 */
export function outdoorWindows(crop: Crop, method: Method, packetDays: number | null, s: GardenSettings, year: number): Window[] {
  const fixed = (crop.windows ?? []).map(([a, b]) => ({ from: `${year}-${a}`, to: `${b < a ? year + 1 : year}-${b}` }))
  if (crop.season) return fixed
  const { offset } = zoneOf(s.zone)
  let from = `${year}-01-01`
  if (crop.tender) from = addDays(`${year}-${s.last_frost}`, crop.key === 'potato' ? -28 : 0)
  while (meanTemp(from, offset) < crop.base + 3 && from < `${year}-08-01`) from = addDays(from, 1)
  // Hardy crops keep going for about a month after the first frosts.
  let to = addDays(`${year}-${s.first_frost}`, crop.tender ? 0 : 30)
  for (let left = growingDays(crop, method, packetDays)[1]; left > 0 && to > from;) { to = addDays(to, -1); left -= growth(crop, to, offset) }
  return to > from ? [{ from, to }, ...fixed] : fixed
}

/** The first of these windows still open or yet to come, moved on a year if they have all passed. */
export function nextWindow(crop: Crop, method: Method, packetDays: number | null, s: GardenSettings, now: string): Window | null {
  const year = Number(now.slice(0, 4))
  return [year - 1, year, year + 1].flatMap(y => outdoorWindows(crop, method, packetDays, s, y))
    .filter(w => w.to >= now).sort((a, b) => a.from.localeCompare(b.from))[0] ?? null
}
export const inWindow = (crop: Crop, p: Planted, s: GardenSettings) => {
  const year = Number(p.planted_on.slice(0, 4))
  return [year - 1, year].flatMap(y => outdoorWindows(crop, p.method, p.packet_days, s, y)).some(w => w.from <= p.planted_on && p.planted_on <= w.to)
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
