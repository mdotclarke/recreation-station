import { useMemo } from 'react'
import { addDays } from '../../lib/dates'
import type { GardenStore, Meal } from '../types'
import type { GardenYear } from '../year'
import { RECIPES, type Recipe } from './recipes'
import type { Guests } from './scale'
import { inTime, plan, poolsOf, type Larder, type Week } from './supply'
import { weekOf } from './weeks'

/** How far back the menu can be read, and how far ahead it can be planned. */
const BACK = 26, AHEAD = 60
export type Kitchen = {
  recipes: Recipe[]; byId: Map<string, Recipe>; today: string; thisWeek: string; first: string; last: string
  week: (monday: string) => Week
  /** Calendar months, 0 to 11, in which the garden should have a recipe's main plants. */
  months: (r: Recipe) => Set<number>
  mealsIn: (monday: string) => Meal[]
  /** The guests planned for a week, or the latest ones before it. */
  guestsIn: (monday: string) => Guests
}
const NONE: Larder = new Map()

export function useKitchen(store: GardenStore, year: GardenYear): Kitchen {
  const { recipes: own, meals, log, settings, features } = store, { batches, now } = year
  const recipes = useMemo(() => { const mine = new Map(own.map(r => [r.id, r])); return [...RECIPES.map(r => mine.get(r.id) ?? r), ...own.filter(r => !RECIPES.some(x => x.id === r.id))] }, [own])
  const byId = useMemo(() => new Map(recipes.map(r => [r.id, r])), [recipes])
  const thisWeek = weekOf(now), first = addDays(thisWeek, -7 * BACK), last = addDays(thisWeek, 7 * AHEAD)
  const pools = useMemo(() => poolsOf(batches, features, log, settings, first, addDays(last, 6)), [batches, features, log, settings, first, last])
  const weeks = useMemo(() => plan(pools, meals, byId, first, last), [pools, meals, byId, first, last])
  const ready = useMemo(() => Array.from({ length: 52 }, (_, i) => { const from = addDays(thisWeek, i * 7), to = addDays(from, 6); return { from, to, month: Number(addDays(from, 3).slice(5, 7)) - 1, crops: new Set(pools.filter(p => p.from <= to && p.to >= from).map(p => p.crop)) } }), [pools, thisWeek])
  return {
    recipes, byId, today: now, thisWeek, first, last,
    week: monday => weeks.get(monday) ?? { larder: NONE, lines: new Map() },
    months: r => { const needs = r.items.filter(i => i.main && i.crops.length); return new Set(needs.length ? ready.filter(w => inTime(r, w.from, w.to) && needs.every(i => i.crops.some(k => w.crops.has(k)))).map(w => w.month) : []) },
    mealsIn: monday => meals.filter(m => weekOf(m.on_date) === monday),
    guestsIn: monday => {
      const before = [...meals].sort((a, b) => a.on_date.localeCompare(b.on_date)), m = before.find(x => weekOf(x.on_date) === monday) ?? before.filter(x => x.on_date < monday).pop() ?? before[0]
      return m ? { adults: m.adults, children: m.children } : { adults: 10, children: 0 }
    },
  }
}
