import { addDays } from '../../lib/dates'
import { daysBetween, harvestsBetween } from '../forecast'
import { WHOLE } from '../kitchen'
import { perSpot } from '../layout'
import { cropOf } from '../plants'
import { AT_ONCE, PICK_EVERY } from '../tending'
import type { Feature, GardenSettings, LogEntry, Meal } from '../types'
import type { Batch } from '../year'
import type { Item, Recipe } from './recipes'
import { portionsOf, type Guests } from './scale'
import { weekOf } from './weeks'
import { toGrams, YIELD } from './yields'

/**
 * Food from one planting. `flow` has to be picked as it comes, so each week has its own amount and what isn't
 * used is gone. `stock` waits: heads and roots standing in the bed, and whatever is in store.
 */
export type Pool = { crop: string; from: string; to: string; /** Last day it is picked fresh. After that it is from store. */ fresh: string; logged: boolean; /** Counted on this day, so meals before it are already allowed for. */ since?: string } & ({ kind: 'flow'; weekly: number } | { kind: 'stock'; grams: number })

/** Everything the beds and the store should give between two dates. */
export function poolsOf(batches: Batch[], trees: Feature[], log: LogEntry[], s: GardenSettings, from: string, to: string): Pool[] {
  const picked = log.filter(e => e.kind === 'harvest' && e.crop && e.crop !== 'other').map(e => ({ ...e, crop: e.crop!, grams: e.amount && e.unit ? toGrams(e.crop!, e.amount, e.unit) : null }))
  const growing = new Set(batches.flatMap(b => b.plants.map(p => p.id))), out: Pool[] = []
  for (const b of batches) {
    const key = b.first.crop, crop = cropOf(key), each = YIELD[key], n = b.plants.length * perSpot(crop)
    if (!each) continue
    const ids = new Set(b.plants.map(p => p.id)), mine = picked.filter(e => e.plant_ids.some(id => ids.has(id)))
    const keeps = (crop.stores ?? 0) * 30
    // Lifted in one go and logged: what went into store is counted below, from the log.
    if (AT_ONCE.has(key) && mine.length) continue
    const stock = AT_ONCE.has(key) || WHOLE.has(key)
    for (const w of harvestsBetween(b.first, s, addDays(from, stock ? -keeps : 0), to)) {
      if (stock) {
        const used = mine.filter(e => e.on_date >= w.from && e.on_date <= w.to).reduce((sum, e) => sum + (e.grams ?? 0), 0)
        out.push({ kind: 'stock', crop: key, from: w.from, to: addDays(w.to, keeps), fresh: w.to, grams: Math.max(0, n * each - used), logged: false, since: mine.map(e => e.on_date).sort().pop() })
        continue
      }
      // The last few pickings of the same plants say more than any table.
      const recent = mine.filter(e => e.grams && e.on_date >= addDays(w.from, -14)).sort((x, y) => y.on_date.localeCompare(x.on_date)).slice(0, 4)
      const perPicking = recent.reduce((sum, e) => sum + e.grams! / e.plant_ids.length, 0) / (recent.length || 1) * b.plants.length
      const weekly = recent.length ? perPicking * 7 / (PICK_EVERY[key] ?? 7) : n * each / Math.max(1, (daysBetween(w.from, w.to) + 1) / 7)
      out.push({ kind: 'flow', crop: key, from: w.from, to: w.to, fresh: w.to, weekly, logged: recent.length > 0 })
    }
  }
  // Trees on the plan carry no planting date, so they count as grown.
  for (const t of trees) {
    const crop = t.crop ? cropOf(t.crop) : null, each = crop && YIELD[crop.key]
    if (!crop || !each) continue
    const keeps = (crop.stores ?? 0) * 30
    for (const w of harvestsBetween({ crop: crop.key, method: 'plant', planted_on: '2000-01-01', packet_days: null }, s, addDays(from, -keeps), to))
      out.push(keeps ? { kind: 'stock', crop: crop.key, from: w.from, to: addDays(w.to, keeps), fresh: w.to, grams: each, logged: false }
        : { kind: 'flow', crop: crop.key, from: w.from, to: w.to, fresh: w.to, weekly: each / Math.max(1, (daysBetween(w.from, w.to) + 1) / 7), logged: false })
  }
  for (const e of picked) {
    const keeps = (cropOf(e.crop).stores ?? 0) * 30
    if (e.grams && keeps && (AT_ONCE.has(e.crop) || !e.plant_ids.some(id => growing.has(id)))) out.push({ kind: 'stock', crop: e.crop, from: e.on_date, to: addDays(e.on_date, keeps), fresh: e.on_date, grams: e.grams, logged: true, since: e.on_date })
  }
  return out.filter(p => p.to >= from && p.from <= to)
}

/** What one crop has for a week, in grams. `left` is what the week's menu hasn't used. */
export type Have = { grams: number; left: number; fresh: boolean; logged: boolean }
export type Larder = Map<string, Have>
export type Line = { item: Item; need: number; crop: string | null; got: number }

/** Takes what a recipe needs from the larder, using the crop there is most of. */
export function take(recipe: Recipe, portions: number, larder: Larder, spend = false): Line[] {
  const taken = new Map<string, number>(), left = (k: string) => (larder.get(k)?.left ?? 0) - (taken.get(k) ?? 0)
  return recipe.items.map(item => {
    const need = item.amount * portions / recipe.serves
    const crop = item.crops.filter(k => left(k) > 0).sort((a, b) => Math.min(need, left(b)) - Math.min(need, left(a)))[0] ?? null
    const got = crop ? Math.min(need, left(crop)) : 0
    if (crop) { if (spend) larder.get(crop)!.left -= got; else taken.set(crop, (taken.get(crop) ?? 0) + got) }
    return { item, need, crop, got }
  })
}

export type Week = { larder: Larder; /** The menu's needs, by meal id. */ lines: Map<string, Line[]> }
/** The larder for each week from the first one given, with earlier menus already taken out of what keeps. */
export function plan(pools: Pool[], meals: Meal[], recipes: Map<string, Recipe>, first: string, last: string): Map<string, Week> {
  const out = new Map<string, Week>(), stock = new Map<Pool, number>(pools.flatMap(p => p.kind === 'stock' ? [[p, p.grams] as const] : []))
  const byWeek = new Map<string, Meal[]>()
  for (const m of meals) { const w = weekOf(m.on_date); byWeek.set(w, [...byWeek.get(w) ?? [], m]) }
  for (let week = first; week <= last; week = addDays(week, 7)) {
    const end = addDays(week, 6), larder: Larder = new Map(), open = pools.filter(p => p.from <= end && p.to >= week)
    for (const p of open) {
      const share = p.kind === 'stock' ? stock.get(p)! : p.weekly * (daysBetween(p.from > week ? p.from : week, p.to < end ? p.to : end) + 1) / 7
      if (share < 1) continue
      const h = larder.get(p.crop) ?? { grams: 0, left: 0, fresh: false, logged: true }
      larder.set(p.crop, { grams: h.grams + share, left: h.left + share, fresh: h.fresh || p.fresh >= week, logged: h.logged && p.logged })
    }
    const lines = new Map<string, Line[]>()
    for (const m of (byWeek.get(week) ?? []).sort((a, b) => a.on_date.localeCompare(b.on_date))) {
      const r = m.recipe ? recipes.get(m.recipe) : undefined
      if (r) lines.set(m.id, take(r, portionsOf(r, m), larder, true))
    }
    // This week's pickings go first, then whatever keeps, the soonest to spoil before the rest.
    for (const [crop, h] of larder) {
      const flow = open.filter(p => p.kind === 'flow' && p.crop === crop).reduce((sum, p) => sum + (p.kind === 'flow' ? p.weekly * (daysBetween(p.from > week ? p.from : week, p.to < end ? p.to : end) + 1) / 7 : 0), 0)
      let owed = h.grams - h.left - flow
      for (const p of open.filter(x => x.kind === 'stock' && x.crop === crop).sort((a, b) => a.to.localeCompare(b.to))) {
        if (owed <= 0) break
        if (p.since && end < p.since) continue
        const from = Math.min(owed, stock.get(p)!); stock.set(p, stock.get(p)! - from); owed -= from
      }
    }
    out.set(week, { larder, lines })
  }
  return out
}

/** Whether these days touch the ones a recipe is tied to, such as elder in flower. */
export const inTime = (r: Recipe, from: string, to: string) => !r.when || (from.slice(5) <= r.when[1] && to.slice(5) >= r.when[0])

export type Idea = { recipe: Recipe; lines: Line[]; /** How much of the vegetables, fruit and herbs the garden covers, from 0 to 1. */ share: number }
export function ideaOf(recipe: Recipe, guests: Guests, larder: Larder): Idea {
  const lines = take(recipe, portionsOf(recipe, guests), larder), green = lines.filter(l => l.item.crops.length), need = green.reduce((n, l) => n + l.need, 0)
  return { recipe, lines, share: need ? green.reduce((n, l) => n + l.got, 0) / need : 0 }
}
/** Dishes whose main plants the garden has that week. Those it can supply best come first, then those using what there is too much of. */
export function ideas(recipes: Recipe[], guests: Guests, larder: Larder, recent: Set<string>, week: string): Idea[] {
  const score = (i: Idea) => {
    const uses = Math.max(0, ...i.lines.filter(l => l.item.main && l.crop).map(l => l.got / larder.get(l.crop!)!.left))
    return i.share + 0.3 * Math.min(1, uses) + (guests.children && i.recipe.easy ? 0.15 : 0) - (recent.has(i.recipe.id) ? 0.6 : 0)
  }
  return recipes.filter(x => inTime(x, week, addDays(week, 6))).map(x => ideaOf(x, guests, larder)).filter(i => i.lines.some(l => l.item.main) && i.lines.every(l => !l.item.main || l.got > 0))
    .sort((a, b) => score(b) - score(a) || a.recipe.name.localeCompare(b.recipe.name))
}

/** Roughly how many plants cover this amount once, or once a week for something picked as it comes. */
export function plantsFor(crop: string, grams: number): { n: number; weekly: boolean } | null {
  const each = YIELD[crop], c = cropOf(crop)
  if (!each) return null
  const stock = AT_ONCE.has(crop) || WHOLE.has(crop)
  const weeks = c.picking || (c.season ? Math.max(1, (c.season[1] < c.season[0] ? 52 : 0) + Math.round(daysBetween(`2027-${c.season[0]}`, `2027-${c.season[1]}`) / 7)) : 8)
  return { n: Math.ceil(grams / (stock ? each : each / weeks)), weekly: !stock }
}
