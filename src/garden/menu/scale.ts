import { cropOf } from '../plants'
import { CHILD } from './kids'
import { PANTRY, type Allergen, type Pantry, type Unit } from './pantry'
import type { Item, Recipe } from './recipes'

export type Guests = { adults: number; children: number }
/** Adult portions to cook. A child counts for part of one, and each recipe can say how much. */
export const portionsOf = (r: Pick<Recipe, 'child'>, g: Guests) => g.adults + g.children * (r.child ?? CHILD)
export const guestText = ({ adults, children }: Guests) => [adults && `${adults} ${adults === 1 ? 'adult' : 'adults'}`, children && `${children} ${children === 1 ? 'child' : 'children'}`].filter(Boolean).join(' and ') || 'nobody'

/** An amount someone can weigh out. Things counted by the piece round up. */
export function tidy(n: number, unit: Unit): number {
  if (unit === 'pc') return Math.ceil(n - 0.15) || (n > 0 ? 1 : 0)
  const step = n < 10 ? 1 : n < 100 ? 5 : n < 1000 ? 10 : 50
  return n > 0 ? Math.max(step === 1 ? 0.5 : 1, Math.round(n / step) * step) : 0
}
const say = (n: number) => String(Math.round(n * 100) / 100)
export const qty = (n: number, unit: Unit): string => {
  const x = tidy(n, unit)
  return unit === 'pc' ? String(x) : x >= 1000 ? `${say(x / 1000)} ${unit === 'g' ? 'kg' : 'l'}` : `${say(x)} ${unit}`
}

const AMOUNT = /\{\s*([\d.]+)\s*(kg|g|ml|l)?\s*\}/g
/** Steps with the amounts in braces worked out for this many portions. `keep` leaves them in braces, for editing. */
export const scaleText = (text: string, by: number, keep = false) => text.replace(AMOUNT, (whole, n: string, u?: string) => {
  if (!Number(n)) return whole
  const big = u === 'kg' || u === 'l', base: Unit = !u ? 'pc' : u === 'kg' || u === 'g' ? 'g' : 'ml', out = by === 1 ? `${n}${u ? ` ${u}` : ''}` : qty(Number(n) * (big ? 1000 : 1) * by, base)
  return keep ? `{${out}}` : out
})
/** The same recipe written for another number of portions. */
export const rewrite = (r: Recipe, serves: number): Recipe => serves === r.serves || !serves ? r : {
  ...r, serves, items: r.items.map(i => ({ ...i, amount: tidy(i.amount * serves / r.serves, i.unit) })), steps: r.steps.map(s => scaleText(s, serves / r.serves, true)),
}

const pantryOf = (i: Item): Pantry | undefined => i.pantry && PANTRY[i.pantry]
/** "Chard, spinach or kale", unless the recipe gives it a name. */
export function itemName(i: Item): string {
  if (i.name) return i.name
  if (!i.crops.length) return pantryOf(i)?.name ?? 'Something else'
  const names = i.crops.slice(0, 3).map((k, n) => n ? cropOf(k).name.toLowerCase() : cropOf(k).name)
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names[0]
}

const GREEN: Record<string, Allergen> = { celery: 'celery', celeriac: 'celery', mizuna: 'mustard' }
export type Diet = { vegan: boolean; vegetarian: boolean; glutenFree: boolean; allergens: Allergen[]; /** Ingredients of the team's own that nobody has looked up. */ unknown: string[] }
/** Worked out from the ingredients. For ones the app doesn't know, the recipe's writer says whom it suits. */
export function dietOf(r: Recipe): Diet {
  const bought = r.items.filter(i => !i.crops.length), unknown = bought.filter(i => !i.pantry).map(itemName), sure = (said?: boolean) => !unknown.length || !!said
  const allergens = [...new Set([...bought.flatMap(i => pantryOf(i)?.has ?? []), ...r.items.flatMap(i => i.crops.flatMap(k => GREEN[k] ?? []))])].sort()
  const vegan = !bought.some(i => pantryOf(i)?.animal)
  return { vegan: vegan && sure(r.vegan), vegetarian: sure(r.vegetarian || r.vegan), glutenFree: !allergens.includes('gluten') && sure(r.gluten_free), allergens, unknown }
}
export const dietText = (d: Diet) => [d.vegan ? 'Vegan' : d.vegetarian ? 'Vegetarian' : '', d.glutenFree ? 'gluten free' : ''].filter(Boolean).join(', ').replace(/^g/, 'G')
