import { addDays } from '../lib/dates'
import { lasting } from './crops'
import { daysBetween } from './forecast'
import { cropOf } from './plants'
import type { GardenSettings, LogEntry } from './types'
import { wateringOn } from './water'
import type { WeatherDay } from './weather'
import type { Batch } from './year'

/** Air at 3 °C can still mean frost on the ground on a clear night. */
export const FROST_AT = 3
/** Plants in the ground now that a frost would kill. */
export const outNow = (batches: Batch[], now: string) => batches.filter(b => cropOf(b.first.crop).tender && b.first.planted_on <= now
  && (lasting(cropOf(b.first.crop)) || !b.forecast.pickingEnds || b.forecast.pickingEnds >= now))
export const coldNights = (days: WeatherDay[]) => days.filter(d => d.min <= FROST_AT)

/** Where the garden stands in the frost year, by its average dates. */
export function frostSeason(s: GardenSettings, now: string): { on: boolean; date: string } {
  const y = Number(now.slice(0, 4)), last = `${y}-${s.last_frost}`, first = `${y}-${s.first_frost}`
  // Two weeks' margin on the autumn side, since a first frost often comes early.
  if (now <= last) return { on: true, date: last }
  return now >= addDays(first, -14) ? { on: true, date: now < first ? first : `${y + 1}-${s.last_frost}` } : { on: false, date: first }
}

export type Thirst = {
  batch: Batch
  /** Days until it wants water. 0 is today. */
  due: number
  each?: number; litres: number
  /** No watering or rain on record for as long as it can go without, so this is a guess. */
  unknown: boolean
  /** Rain on its way that should do instead. */
  rainOn?: string
  last: string | null
}
const LOOK_BACK = 30
/**
 * How dry each planting is, kept as a running account: every day takes what the plant uses, and rain
 * and watering put it back. Plantings that live on rain at this time of year are left out.
 */
export function thirst(batches: Batch[], s: GardenSettings, log: LogEntry[], now: string, days: WeatherDay[] = []): Thirst[] {
  const rain = log.filter(e => e.kind === 'rain' && e.amount)
  return batches.flatMap(batch => {
    const p = batch.first, today = wateringOn(p, batch.forecast, s, now)
    if (!today || (today.need !== 'soak' && today.need !== 'moist')) return []
    const watered = log.filter(e => e.kind === 'water' && batch.plants.some(x => e.plant_ids.includes(x.id))).map(e => e.on_date).filter(d => d <= now).sort().at(-1) ?? null
    const from = [addDays(now, -LOOK_BACK), p.planted_on, watered ?? ''].sort().at(-1)!
    const known = !!watered || p.planted_on >= addDays(now, -(today.every ?? 1)) || rain.some(r => r.on_date >= addDays(now, -(today.every ?? 1)) && r.on_date <= now && r.amount! >= 5)
    // Watering in counts as a full drink on planting day.
    // It can't owe more than one full drink, so a good rain settles it whatever came before.
    const holds = today.need === 'moist' ? today.use! : today.litres!
    let dry = 0
    for (let d = from; d < now; d = addDays(d, 1)) {
      const w = wateringOn(p, batch.forecast, s, d)
      if (d > from || !watered) dry -= rain.filter(r => r.on_date === d).reduce((a, r) => a + r.amount!, 0)
      dry = Math.min(holds, Math.max(0, dry) + (w?.use ?? 0))
    }
    dry -= rain.filter(r => r.on_date === now).reduce((a, r) => a + r.amount!, 0)
    if (watered === now) dry = 0
    const left = known ? Math.max(0, holds - Math.max(0, dry)) : 0
    const due = Math.max(0, Math.floor(left / Math.max(0.1, today.use!)))
    let fall = 0
    const wet = days.filter(d => d.date >= now && daysBetween(now, d.date) <= 2).find(d => (fall += d.rain) >= Math.min(8, holds * 0.6))
    return [{ batch, due, each: today.each, litres: today.litres ?? 3, unknown: !known, last: watered, rainOn: wet?.date }]
  }).sort((a, b) => a.due - b.due)
}
