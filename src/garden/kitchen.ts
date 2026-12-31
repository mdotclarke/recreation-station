import { addDays } from '../lib/dates'
import { lasting } from './crops'
import { daysBetween, harvestsBetween } from './forecast'
import { perSpot } from './layout'
import { amountText } from './log'
import { cropOf } from './plants'
import { AT_ONCE, PICK_EVERY } from './tending'
import type { GardenSettings, LogEntry } from './types'
import { plantName, type Batch } from './year'

/** Picked whole, so the number of plants is the number of heads or roots. */
export const WHOLE = new Set(['lettuce', 'cabbage', 'cauliflower', 'broccoli', 'celeriac', 'bulb-fennel', 'garlic', 'onion', 'shallot', 'leek', 'kohlrabi', 'carrot', 'beetroot', 'parsnip', 'turnip', 'radish', 'swede', 'pak-choi', 'chinese-cabbage', 'endive', 'chicory'])
export type Coming = { batch: Batch; name: string; variety: string | null; from: string; to: string; how: string; amount: string; ready: string; /** Months it keeps. */ keeps?: number }

/** What can be picked between two dates, soonest first. */
export function comingUp(batches: Batch[], log: LogEntry[], s: GardenSettings, from: string, to: string): Coming[] {
  return batches.flatMap(batch => {
    const p = batch.first, crop = cropOf(p.crop), w = harvestsBetween(p, s, from, to)[0]
    // Something lifted in one go is in store once it has been logged.
    if (!w || p.planted_on > to || (AT_ONCE.has(p.crop) && batch.plants.some(x => s.learned?.firsts[x.id]))) return []
    const n = batch.plants.length * perSpot(crop), every = PICK_EVERY[p.crop]
    // The best guide to the next picking is what the last few gave, shared out per plant.
    const past = log.filter(e => e.kind === 'harvest' && e.crop === p.crop && e.variety === p.variety && e.amount && e.unit && e.plant_ids.length).sort((a, b) => b.on_date.localeCompare(a.on_date))
    const same = past.filter(e => e.unit === past[0].unit).slice(0, 4)
    const each = same.length ? same.reduce((a, e) => a + e.amount! / e.plant_ids.length, 0) / same.length * batch.plants.length : 0
    const once = AT_ONCE.has(p.crop)
    return [{
      batch, name: plantName(p), variety: p.crop === 'other' ? null : p.variety, from: w.from < from ? from : w.from, to: w.to > to ? to : w.to,
      how: once ? 'All at once' : every ? `Every ${every} days` : lasting(crop) ? 'As needed' : WHOLE.has(p.crop) ? 'One by one' : 'As needed',
      amount: each ? `about ${amountText(each >= 10 ? Math.round(each) : Math.round(each * 10) / 10, same[0].unit!)} ${once ? 'in all' : 'a picking'}` : `${n} ${n === 1 ? 'plant' : 'plants'}`,
      ready: crop.ready, keeps: crop.stores,
    }]
  }).sort((a, b) => a.from.localeCompare(b.from) || a.name.localeCompare(b.name))
}

export type Stored = { crop: string; name: string; amount: string; picked: string; until: string }
/** Harvests that keep, and should still be good. The log doesn't know what has been eaten since. */
export function inStore(log: LogEntry[], now: string): Stored[] {
  return log.filter(e => e.kind === 'harvest' && e.crop && cropOf(e.crop).stores && e.on_date <= now).flatMap(e => {
    const crop = cropOf(e.crop!), until = addDays(e.on_date, crop.stores! * 30)
    return daysBetween(now, until) >= 0 ? [{ crop: crop.key, name: [crop.name, e.variety].filter(Boolean).join(', '), amount: e.amount && e.unit ? amountText(e.amount, e.unit) : '', picked: e.on_date, until }] : []
  }).sort((a, b) => a.until.localeCompare(b.until))
}
