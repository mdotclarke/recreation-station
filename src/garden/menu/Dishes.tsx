import type { GardenStore } from '../types'
import { RECIPES } from './recipes'

/** Recipes that are about this plant, with the team's own. */
export function Dishes({ crop, store, onDish }: { crop: string; store: GardenStore; onDish: (id: string) => void }) {
  const mine = new Map(store.recipes.map(r => [r.id, r])), all = [...RECIPES.map(r => mine.get(r.id) ?? r), ...store.recipes.filter(r => !RECIPES.some(x => x.id === r.id))]
  const list = all.filter(r => r.items.some(i => i.main && i.crops.includes(crop)))
  if (!list.length) return null
  return <><h4>In the kitchen</h4><p className="dish-links">{list.map((r, i) => <span key={r.id}>{i > 0 && ', '}<button className="link-btn" onClick={() => onDish(r.id)}>{r.name}</button></span>)}</p></>
}
