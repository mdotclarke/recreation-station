/**
 * Which bed takes which crops over the next years. It only moves the groups already planted, so that
 * plant families stay away from the same soil for three years and follow each other in the RHS order:
 * potatoes, then peas, beans, onions and roots, then cabbages (rhs.org.uk/vegetables/crop-rotation).
 */
import { addDays } from '../lib/dates'
import { lasting } from './crops'
import { cropOf } from './plants'
import { roomOf } from './layout'
import { forecast } from './forecast'
import { isMeasured, type GardenStore, type MeasuredBed, type Plant } from './types'
import { plantName } from './year'

/** Years a family should stay out of a bed. */
export const BREAK = 3
export const YEARS = 4
/** The families that need a break, by their place in the RHS order. It lets squashes, salads and sweetcorn go anywhere. */
const STAGE: Record<string, number> = { Nightshade: 0, Legume: 1, Allium: 1, Carrot: 1, Beet: 1, Cabbage: 2 }
const FREE_CROPS = new Set(['pepper', 'chilli', 'aubergine'])

export type Group = { /** The bed the crops grow in now. */ from: string; crops: { key: string; name: string }[]; families: string[]; area: number }
export type Cell = { bed: string; year: number; group: Group | null; /** Already planted or planned in the bed. */ real: boolean; /** Families back too soon, and the year they were last here. */ clash: { family: string; last: number }[] }
export type Rotation = { years: number[]; beds: MeasuredBed[]; cells: Map<string, Cell>; stays: { bed: MeasuredBed; names: string[] }[]; clashes: number; byHand: boolean }

/** The families that matter for rotation. */
const familiesOf = (plants: Plant[]) => [...new Set(plants.filter(p => !FREE_CROPS.has(p.crop)).map(p => cropOf(p.crop).family).filter(f => f in STAGE))]
const seasonOf = (p: Plant, s: GardenStore['settings']) => Number((p.finished_on ?? forecast(p, s, p.planted_on).from ?? p.planted_on).slice(0, 4))
export const cellKey = (bed: string, year: number) => `${bed}|${year}`

export function rotationOf(store: GardenStore, now: string): Rotation {
  // From autumn on, the plan is about next year.
  const first = Number(addDays(now, 75).slice(0, 4)), years = Array.from({ length: YEARS }, (_, i) => first + i)
  const measured = store.beds.filter(isMeasured), yearly = store.plants.filter(p => !lasting(cropOf(p.crop)))
  const stays = measured.flatMap(bed => {
    const names = [...new Set(store.plants.filter(p => p.bed_id === bed.id && !p.finished_on && lasting(cropOf(p.crop))).map(plantName))]
    return names.length ? [{ bed, names }] : []
  })
  const here = new Map(yearly.map(p => [p.id, seasonOf(p, store.settings)]))
  const inYear = (bed: string, y: number) => yearly.filter(p => p.bed_id === bed && !p.finished_on && (here.get(p.id)! === y || (y === first && here.get(p.id)! < y)))
  const groupOf = (bed: string, plants: Plant[]): Group => ({
    from: bed, families: familiesOf(plants), area: plants.reduce((a, p) => a + (roomOf(cropOf(p.crop)) / 100) ** 2, 0),
    crops: [...new Map(plants.map(p => [p.crop === 'other' ? `other:${p.variety}` : p.crop, { key: p.crop, name: plantName(p) }])).values()],
  })
  // Beds given over to plants that stay are left out, unless yearly crops share them.
  const beds = measured.filter(b => yearly.some(p => p.bed_id === b.id && !p.finished_on) || !stays.some(x => x.bed.id === b.id))
  const groups = beds.map(b => groupOf(b.id, inYear(b.id, first))).filter(g => g.crops.length)
  /** The last year each family grew in each bed. */
  const last = new Map<string, Map<string, number>>(measured.map(b => [b.id, new Map()]))
  const mark = (bed: string, families: string[], y: number) => { const m = last.get(bed); if (m) for (const f of families) m.set(f, Math.max(y, m.get(f) ?? 0)) }
  for (const p of yearly) if (p.finished_on && here.get(p.id)! < first) mark(p.bed_id, familiesOf([p]), here.get(p.id)!)

  const cells = new Map<string, Cell>(), stageIn = new Map<string, number>()
  const clashOf = (bed: string, g: Group | null, y: number) => g ? g.families.flatMap(family => { const l = last.get(bed)!.get(family); return l && y - l < BREAK && l < y ? [{ family, last: l }] : [] }) : []
  const stageOf = (g: Group) => { return g.families.length ? STAGE[g.families[0]] : -1 }
  let byHand = false
  const put = (bed: string, y: number, group: Group | null, real: boolean) => {
    cells.set(cellKey(bed, y), { bed, year: y, group, real, clash: clashOf(bed, group, y) })
  }
  const close = (y: number) => { for (const b of beds) { const g = cells.get(cellKey(b.id, y))?.group; if (g) { mark(b.id, g.families, y); stageIn.set(b.id, stageOf(g)) } } }
  for (const b of beds) put(b.id, first, groups.find(g => g.from === b.id) ?? null, true)
  close(first)

  for (const y of years.slice(1)) {
    const planned = beds.filter(b => inYear(b.id, y).length), open = beds.filter(b => !planned.includes(b))
    for (const b of planned) put(b.id, y, groupOf(b.id, inYear(b.id, y)), true)
    const cost = (b: MeasuredBed, g: Group | null) => {
      if (!g) return 0
      const was = stageIn.get(b.id) ?? -1, is = stageOf(g), home = g.from === b.id
      return clashOf(b.id, g, y).reduce((a, c) => a + 40 + 10 * (BREAK - y + c.last), 0) + Math.max(0, g.area / (b.length_m * b.width_m) - 1) * 12
        + (was >= 0 && is >= 0 && is !== (was + 1) % 3 ? 3 : 0) + (home && g.families.length ? 1 : 0)
    }
    // Every group gets one bed, and beds left over rest. Try each shift, then swap pairs while it helps.
    const slots: (Group | null)[] = [...groups, ...Array(Math.max(0, open.length - groups.length)).fill(null)].slice(0, open.length)
    let best = slots, least = Infinity
    for (let shift = 0; shift < open.length; shift++) {
      const at = slots.map((_, i) => slots[(i + shift) % slots.length])
      for (let better = true; better;) {
        better = false
        for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++)
          if (cost(open[i], at[j]) + cost(open[j], at[i]) < cost(open[i], at[i]) + cost(open[j], at[j]) - 1e-6) { [at[i], at[j]] = [at[j], at[i]]; better = true }
      }
      const sum = at.reduce((a, g, i) => a + cost(open[i], g), 0)
      if (sum < least - 1e-6) { least = sum; best = at }
    }
    // Changes made by hand hold as long as the beds in them are still here.
    const hand = store.settings.rotation?.[y]
    if (hand && open.every(b => hand[b.id] === '' || groups.some(g => g.from === hand[b.id]))) { best = open.map(b => groups.find(g => g.from === hand[b.id]) ?? null); byHand = true }
    open.forEach((b, i) => put(b.id, y, best[i] ?? null, false))
    close(y)
  }
  return { years, beds, cells, stays, byHand, clashes: [...cells.values()].reduce((a, c) => a + c.clash.length, 0) }
}
