import type { Crop } from './crops'
import { cropOf } from './plants'
import type { Plant } from './types'

export type Spot = { col: number; row: number }
const CELL_CM = 30
export const spotKey = (s: Spot) => `${s.col},${s.row}`

/** Small crops go in several to a square, larger ones take a square or more each. */
export const perSpot = (c: Crop) => c.spacing >= CELL_CM ? 1 : Math.floor(CELL_CM / c.spacing) ** 2

const distance = (a: Spot, b: Spot) => Math.hypot(a.col - b.col, a.row - b.row) * CELL_CM
/** Rounding to the grid shouldn't count as crowding, so allow a few cm. */
const TOLERANCE = 5

/** Picks which of the chosen spots to plant so that the crop keeps its spacing. */
export function spreadOut(spots: Spot[], crop: Crop): Spot[] {
  const kept: Spot[] = []
  for (const s of [...spots].sort((a, b) => a.row - b.row || a.col - b.col))
    if (kept.every(k => distance(k, s) >= crop.spacing - TOLERANCE)) kept.push(s)
  return kept
}

/** Plants already in the bed that would sit too close to a new crop at these spots. */
export function crowding(spots: Spot[], crop: Crop, plants: Plant[]): Plant[] {
  return plants.filter(p => {
    const need = (Math.max(cropOf(p.crop).spacing, CELL_CM) + Math.max(crop.spacing, CELL_CM)) / 2
    return spots.some(s => distance(s, p) < need - TOLERANCE)
  })
}
