import { addDays } from '../lib/dates'
import type { Crop } from './crops'
import { perSpot } from './layout'
import { cropOf } from './plants'
import type { LogEntry, Seed } from './types'
import { tickOf } from './log'
import { plantName, type Batch } from './year'

/** Crops that start from something other than seed or a potted plant: what to buy, and how many plants one gives. */
const BUY: Record<string, { one: string; many: string; gives: number }> = {
  potato: { one: 'seed potato', many: 'seed potatoes', gives: 1 }, garlic: { one: 'garlic bulb', many: 'garlic bulbs', gives: 8 }, shallot: { one: 'shallot bulb', many: 'shallot bulbs', gives: 1 }, onion: { one: 'onion set', many: 'onion sets', gives: 1 },
  'jerusalem-artichoke': { one: 'tuber', many: 'tubers', gives: 1 }, asparagus: { one: 'crown', many: 'crowns', gives: 1 }, rhubarb: { one: 'crown', many: 'crowns', gives: 1 }, strawberry: { one: 'runner or young plant', many: 'runners or young plants', gives: 1 }, raspberry: { one: 'cane', many: 'canes', gives: 1 }, horseradish: { one: 'root cutting', many: 'root cuttings', gives: 1 },
}
export type Need = {
  id: string; crop: Crop; name: string; variety: string | null; batches: Batch[]; plants: number
  /** What to have in hand, such as "about 60 seeds". */
  get: string
  /** First day it is needed, and what happens then. */
  start: string; how: string
  /** It has to come as young plants, because there is no time left to raise them. */
  late: boolean
  seed?: Seed
}
export const seedId = (crop: string, variety: string | null) => `${crop}|${(variety ?? '').trim().toLowerCase()}`
const round = (n: number) => n <= 10 ? Math.ceil(n) : n <= 100 ? Math.ceil(n / 5) * 5 : Math.ceil(n / 25) * 25

/** Everything still to go in, by crop and variety, with what it takes and when it is needed. */
export function seedList(batches: Batch[], seeds: Seed[], ticks: Map<string, LogEntry>, now: string): Need[] {
  const out = new Map<string, Need>()
  for (const b of batches) {
    const p = b.first
    if (p.planted_on < now || tickOf(ticks, { batch: b, key: 'start' })) continue
    const crop = cropOf(p.crop), id = seedId(p.crop, p.variety), old = out.get(id)
    const raise = p.method === 'plant' && crop.nursery ? addDays(p.planted_on, -crop.nursery) : null
    const sown = raise && tickOf(ticks, { batch: b, key: 'indoors' })
    if (sown) continue
    const late = !!raise && raise < now, start = raise && !late ? raise : p.planted_on
    const plants = b.plants.length * perSpot(crop) + (old?.plants ?? 0)
    const buy = BUY[p.crop]
    const get = p.method === 'seed' ? `about ${round(plants * 2)} seeds`
      : raise && !late ? `about ${round(plants * 1.5)} seeds`
        : buy ? `${Math.ceil(plants / buy.gives)} ${Math.ceil(plants / buy.gives) === 1 ? buy.one : buy.many}` : `${plants} young ${plants === 1 ? 'plant' : 'plants'}`
    const how = p.method === 'seed' ? 'Sow into the bed' : raise && !late ? 'Sow indoors' : 'Plant out'
    const first = old && old.start < start ? old : { start, how, late }
    out.set(id, { id, crop, name: plantName(p), variety: p.crop === 'other' ? null : p.variety, batches: [...old?.batches ?? [], b], plants, get, start: first.start, how: first.how, late: first.late || (old?.late ?? false), seed: seeds.find(x => x.id === id) })
  }
  return [...out.values()].sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name))
}
/** Ask for things this long before they are needed. */
export const ORDER_DAYS = 21
