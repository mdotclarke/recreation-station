import { addDays, iso, parse, today } from '../lib/dates'
import { lasting, type Crop, type Method } from './crops'
import { cropOf } from './plants'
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
export function growth(crop: Crop, date: string, offset: number): number {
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

const short = (d: string) => parse(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })

/** For frost-tender crops that go in before the frosts are over: the average last frost they have to get past. */
export function tooEarly(p: Planted, s: GardenSettings): string | null {
  const crop = cropOf(p.crop), year = Number(p.planted_on.slice(0, 4))
  if (!crop.tender) return null
  const last = `${p.planted_on > `${year}-${s.first_frost}` ? year + 1 : year}-${s.last_frost}`
  // Tubers go in below the soil and take 3 to 4 weeks to show, so they can start earlier.
  return p.planted_on < (crop.key === 'potato' ? addDays(last, -28) : last) ? last : null
}

/** The date by which a planting is this far (0 to 1) on its way to first harvest. */
export function dateAt(p: Planted, s: GardenSettings, from: string, at: number): string {
  const crop = cropOf(p.crop), even = addDays(p.planted_on, Math.round(daysBetween(p.planted_on, from) * at))
  return crop.season ? even : reach(crop, p.planted_on, growingDays(crop, p.method, p.packet_days, s)[0] * at, zoneOf(s.zone).offset) ?? even
}

const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5)

/** Good growing days to first harvest, at the pace this garden has shown where harvests are logged. */
export function growingDays(crop: Crop, method: Method, packetDays: number | null, s?: GardenSettings): [number, number] {
  if (packetDays) return [packetDays * 0.95, packetDays * 1.1]
  const shift = method === crop.from ? 0 : (crop.nursery ?? 0) * (method === 'seed' ? 1 : -1)
  const pace = s?.learned?.crops[crop.key]?.pace ?? 1
  return [(crop.days[0] + shift) * pace, (crop.days[1] + shift) * pace]
}

export type Window = { from: string; to: string }

/** Moves a date written for zone 8a to this zone: spring comes about 5 days later for each °C cooler. */
export const zoneShift = (s: GardenSettings) => Math.round((zoneOf('8a').offset - zoneOf(s.zone).offset) * 5)

/** This crop's yearly harvest season that starts in the given year, moved for how warm the zone is. */
function seasonIn(crop: Crop, year: number, s: GardenSettings): Window {
  const [a, b] = crop.season!
  // Something that crops all year does so in every zone.
  const allYear = a === '01-01' && b === '12-31'
  // Seasons are written for zone 8a. Spring comes roughly 5 days later for each °C cooler, and
  // leaves stop that much sooner in autumn.
  const later = allYear ? 0 : zoneShift(s)
  const leafy = crop.type !== 'fruit' && crop.type !== 'nut' && b >= '09-01'
  const real = s.learned?.crops[crop.key]?.days ?? 0
  return { from: addDays(`${year}-${a}`, later + real), to: addDays(`${b < a ? year + 1 : year}-${b}`, (leafy ? -later : later) + real) }
}

/** Every season a lasting plant should give from its planting date, up to `until`. */
export function seasonsOf(crop: Crop, plantedOn: string, until: string, s: GardenSettings): Window[] {
  // A new plant needs about two months to settle, or its full waiting years, before the first pick.
  const earliest = crop.wait ? addDays(plantedOn, crop.wait * 365 - 60) : addDays(plantedOn, 60)
  const out: Window[] = []
  for (let y = Number(plantedOn.slice(0, 4)) - 1; `${y}` <= until.slice(0, 4); y++) {
    const w = seasonIn(crop, y, s)
    if (w.from > until) break
    // Leaves can be picked for the rest of a season that is already under way. Fruit waits a year.
    const joinable = crop.type !== 'fruit' && crop.type !== 'nut' && w.to > addDays(earliest, 14)
    if (w.from >= earliest) out.push(w)
    else if (joinable) out.push({ from: earliest, to: w.to })
  }
  return out
}

export type FeedDate = { when: string; what: string; date: string; every?: number }
export type Forecast = {
  /** First harvest falls between these dates. Null if the crop won't get there. */
  from: string | null; to: string | null
  pickingEnds: string | null
  feeds: FeedDate[]
  warnings: string[]
}
export type Planted = { crop: string; method: Method; planted_on: string; packet_days: number | null; id?: string }

/** For plants that crop every year, this looks at the season under way or next to come on `now`. */
export function forecast(p: Planted, s: GardenSettings, now = today()): Forecast {
  const crop = cropOf(p.crop)
  const year = Number(p.planted_on.slice(0, 4))
  const { offset } = zoneOf(s.zone)
  const warnings: string[] = []
  let from: string | null, to: string | null

  const yearly = lasting(crop) && !!crop.season
  if (crop.season && !p.packet_days) {
    const seasons = seasonsOf(crop, p.planted_on, `${Math.max(year, Number(now.slice(0, 4))) + (crop.wait ?? 0) + 2}-12-31`, s)
    const w = (yearly ? seasons.find(x => x.to >= now) : undefined) ?? seasons[0]
    from = w.from; to = w.to
    if (crop.key === 'garlic' && Number(p.planted_on.slice(5, 7)) >= 3 && from.startsWith(`${year}`)) warnings.push('Spring-planted garlic makes smaller bulbs. October to January is best.')
    if (crop.key === 'strawberry' && from.startsWith(`${year}`)) warnings.push('Expect a light crop in the first summer and a full one the year after.')
    if (crop.wait && w === seasons[0]) warnings.push(`Expect the first real harvest after ${crop.wait === 1 ? 'a full year' : `${crop.wait} years`} in the ground.`)
  } else {
    const [lo, hi] = growingDays(crop, p.method, p.packet_days, s)
    from = reach(crop, p.planted_on, lo, offset)
    to = reach(crop, p.planted_on, hi, offset)
  }

  let pickingEnds = to && (crop.season ? to : addDays(to, crop.picking * 7))
  if (crop.tender) {
    let firstFrost = `${year}-${s.first_frost}`
    if (firstFrost <= p.planted_on) firstFrost = `${year + 1}-${s.first_frost}`
    const early = tooEarly(p, s)
    if (early) warnings.push(crop.key === 'potato'
      ? `Too early: the shoots can be up before the last frost, around ${short(early)}, and seed potatoes can rot in cold, wet soil. Waiting is safer. If it goes in now, keep the shoots covered.`
      : `Too early: frost is likely until around ${short(early)}, and it kills this plant. Wait, or grow it under a tunnel or fleece until then.`)
    if (!from || from > firstFrost) {
      from = to = null
      warnings.push('Unlikely to be ready before the first autumn frost. Plant earlier or choose a faster variety.')
    } else if (to && to > firstFrost) warnings.push('Tight: a cool year could bring frost before it is ready.')
    if (!from) pickingEnds = null
    else if (pickingEnds && pickingEnds > firstFrost) pickingEnds = firstFrost
  } else if (!from) warnings.push('Too cold to reach harvest from this date.')

  // Once it has been picked, the real date takes over from the forecast.
  const real = p.id ? s.learned?.firsts[p.id] : undefined
  if (real && !yearly) {
    pickingEnds = crop.season ? (pickingEnds && pickingEnds > real ? pickingEnds : real) : addDays(real, crop.picking * 7)
    if (crop.tender && real <= `${real.slice(0, 4)}-${s.first_frost}` && pickingEnds > `${real.slice(0, 4)}-${s.first_frost}`) pickingEnds = `${real.slice(0, 4)}-${s.first_frost}`
    from = to = real; warnings.length = 0
  }

  if (crop.hardy && Number.parseInt(s.zone) < crop.hardy) warnings.push(`Winter here can be too cold for it. It is hardy to zone ${crop.hardy}.`)

  const feeds = from ? crop.feeds.map(f => ({
    when: f.when, what: f.what, every: f.every, date: yearly ? addDays(from!, -Math.round((1 - f.at) * 90)) : dateAt(p, s, from!, f.at),
  })) : []
  return { from, to, pickingEnds, feeds, warnings }
}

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
  for (let left = growingDays(crop, method, packetDays, s)[1]; left > 0 && to > from;) { to = addDays(to, -1); left -= growth(crop, to, offset) }
  return to > from ? [{ from, to }, ...fixed] : fixed
}

/** The first of these windows still open or yet to come, moved on a year if they have all passed. */
export function nextWindow(crop: Crop, method: Method, packetDays: number | null, s: GardenSettings, now: string): Window | null {
  const year = Number(now.slice(0, 4))
  return [year - 1, year, year + 1].flatMap(y => outdoorWindows(crop, method, packetDays, s, y))
    .filter(w => w.to >= now).sort((a, b) => a.from.localeCompare(b.from))[0] ?? null
}
/** The good planting dates that touch a stretch of time, if there are any. */
export function goesIn(crop: Crop, s: GardenSettings, span: Window): Window | undefined {
  const year = Number(span.from.slice(0, 4))
  return [year - 1, year].flatMap(y => outdoorWindows(crop, crop.from, null, s, y)).find(w => w.from <= span.to && w.to >= span.from)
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

/** Every stretch between two dates when this planting should give something to pick. */
export function harvestsBetween(p: Planted, s: GardenSettings, from: string, to: string): Window[] {
  const crop = cropOf(p.crop)
  let spans: Window[]
  if (lasting(crop) && crop.season && !p.packet_days) spans = seasonsOf(crop, p.planted_on, to, s)
  else {
    const f = forecast(p, s)
    spans = f.from && f.pickingEnds ? [{ from: f.from, to: f.pickingEnds }] : []
  }
  return spans.filter(w => w.to >= from && w.from <= to)
}

/** Months (0 to 11) in which this crop can be picked fresh, across all its good planting dates. */
export function harvestMonths(crop: Crop, s: GardenSettings, now = today()): Set<number> {
  const out = new Set<number>()
  const add = (w: Window) => {
    // A few days at the edge of a month don't make it a harvest month.
    for (let d = addDays(w.from, 3), i = 0; d <= w.to && i < 24; i++) {
      out.add(parse(d).getMonth())
      const x = parse(d); d = iso(new Date(x.getFullYear(), x.getMonth() + 1, 4))
    }
  }
  const year = Number(now.slice(0, 4)) + 1
  if (crop.season) { add(seasonIn(crop, year, s)); return out }
  for (const w of outdoorWindows(crop, crop.from, null, s, year))
    for (let d = w.from; d <= w.to; d = addDays(d, 21)) {
      const f = forecast({ crop: crop.key, method: crop.from, planted_on: d, packet_days: null }, s, now)
      if (f.from && f.pickingEnds) add({ from: f.from, to: f.pickingEnds })
    }
  return out
}
