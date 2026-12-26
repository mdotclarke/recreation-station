import type { Bed } from '../lib/types'
import type { Crop } from './crops'
import { cropOf } from './plants'
import { spotAt, type Plant } from './types'

export type Spot = { col: number; row: number }
const CELL_CM = 30

/** Small crops go in several to a 30 cm spot, larger ones take a spot or more each. */
export const perSpot = (c: Crop) => c.spacing >= CELL_CM ? 1 : Math.floor(CELL_CM / c.spacing) ** 2
/** Room one planted spot takes, in cm. */
export const roomOf = (c: Crop) => Math.max(c.spacing, CELL_CM)

const distance = (a: Spot, b: Spot) => Math.hypot(a.col - b.col, a.row - b.row) * CELL_CM
/** Leaves a few cm of slack, so that rounding never counts as crowding. */
const TOLERANCE = 5

/** Plants already in the bed that would sit too close to a new crop at these spots. */
export function crowding(spots: Spot[], crop: Crop, plants: Plant[]): Plant[] {
  return plants.filter(p => {
    const need = (roomOf(cropOf(p.crop)) + roomOf(crop)) / 2
    return spots.some(s => distance(s, p) < need - TOLERANCE)
  })
}

export type Pattern = 'rows' | 'staggered' | 'edge' | 'line' | 'hand'
export const PATTERNS: Record<Pattern, string> = { rows: 'Rows', staggered: 'Staggered', edge: 'Along the edge', line: 'Single line', hand: 'By hand' }
/** Part of a bed, in cm along and across it. */
export type Area = { x: number; y: number; w: number; h: number }
type Shape = Bed['shape']

const toSpot = (x: number, y: number): Spot => ({ col: Math.round((x / CELL_CM - 0.5) * 100) / 100, row: Math.round((y / CELL_CM - 0.5) * 100) / 100 })
export const spotOf = (alongM: number, acrossM: number) => toSpot(alongM * 100, acrossM * 100)

/** Evenly spaced points centred in a stretch, keeping clear of both ends. */
function along(length: number, step: number, inset: number): number[] {
  const n = Math.max(1, Math.floor((length - 2 * inset) / step + 1.01))
  const start = (length - (n - 1) * step) / 2
  return Array.from({ length: n }, (_, i) => start + i * step)
}

/** Is this point inside the bed, with a little soil around it? Everything in cm. */
export function insideBed(x: number, y: number, bed: { w: number; h: number; shape?: Shape }, margin = 10): boolean {
  if (bed.shape !== 'round') return x >= margin && y >= margin && x <= bed.w - margin && y <= bed.h - margin
  const a = bed.w / 2, b = bed.h / 2
  return ((x - a) / Math.max(1, a - margin)) ** 2 + ((y - b) / Math.max(1, b - margin)) ** 2 <= 1
}

/** Lays a crop out over part of a bed. `ease` stretches or tightens the recommended spacing. */
export function arrange(pattern: Pattern, crop: Crop, area: Area, bed: { w: number; h: number; shape?: Shape }, ease: number, growing: Plant[]): Spot[] {
  const step = Math.max(CELL_CM, roomOf(crop) * ease)
  const inset = Math.min(Math.max(15, step / 2), 30)
  const points: [number, number][] = []
  const xs = along(area.w, step, inset)
  if (pattern === 'rows') for (const y of along(area.h, step, inset)) for (const x of xs) points.push([x, y])
  if (pattern === 'line') for (const x of xs) points.push([x, area.h / 2])
  if (pattern === 'staggered') along(area.h, step * 0.87, inset).forEach((y, i) => {
    // The whole zigzag is half a step wider than one row, so shift it back to stay centred.
    const shift = step / 4
    for (const x of xs) points.push([x + (i % 2 ? shift : -shift), y])
  })
  if (pattern === 'edge') {
    if (bed.shape === 'round') {
      const a = Math.max(1, area.w / 2 - inset), b = Math.max(1, area.h / 2 - inset)
      const round = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))), n = Math.max(1, Math.floor(round / step))
      for (let i = 0; i < n; i++) points.push([area.w / 2 + a * Math.cos(i / n * 2 * Math.PI), area.h / 2 + b * Math.sin(i / n * 2 * Math.PI)])
    } else {
      const w = Math.max(0, area.w - 2 * inset), h = Math.max(0, area.h - 2 * inset)
      const nx = Math.max(1, Math.floor(w / step)), ny = Math.max(1, Math.floor(h / step))
      for (let i = 0; i <= nx; i++) points.push([inset + w * i / nx, inset], [inset + w * i / nx, inset + h])
      for (let i = 1; i < ny; i++) points.push([inset, inset + h * i / ny], [inset + w, inset + h * i / ny])
    }
  }
  const spots: Spot[] = []
  for (const [x, y] of points) {
    if (!insideBed(area.x + x, area.y + y, bed)) continue
    const s = toSpot(area.x + x, area.y + y)
    if (spots.every(o => distance(o, s) >= step - TOLERANCE) && !crowding([s], crop, growing).length) spots.push(s)
  }
  return spots
}

/** The largest stretch of a bed with nothing growing in it, so that a new crop starts in the free part. */
export function freeArea(bed: { w: number; h: number }, growing: Plant[]): Area {
  const whole = { x: 0, y: 0, w: bed.w, h: bed.h }
  const taken = growing.map(p => { const r = Math.min(roomOf(cropOf(p.crop)) / 2, 30), x = spotAt(p).along * 100; return [x - r, x + r] }).sort((a, b) => a[0] - b[0])
  let best = { x: 0, w: 0 }, from = 0
  for (const [a, b] of [...taken, [bed.w, bed.w]]) {
    if (a - from > best.w) best = { x: Math.max(0, from), w: a - Math.max(0, from) }
    from = Math.max(from, b)
  }
  return best.w >= 40 ? { ...whole, x: Math.round(best.x / 5) * 5, w: Math.round(best.w / 5) * 5 } : whole
}

/** Finds places for a number of plants, filling the bed from one end in tidy rows across it. */
export function pack(crop: Crop, count: number, bed: { w: number; h: number; shape?: Shape }, growing: Plant[]): Spot[] {
  const step = roomOf(crop), inset = Math.min(Math.max(15, step / 2), 30), spots: Spot[] = []
  const ys = along(bed.h, step, inset)
  for (let x = Math.min(inset, bed.w / 2); x <= bed.w - 15 && spots.length < count; x += 5) for (const y of ys) {
    if (spots.length >= count || !insideBed(x, y, bed)) continue
    const s = toSpot(x, y)
    if (spots.every(o => distance(o, s) >= step - 1) && !crowding([s], crop, growing).length) spots.push(s)
  }
  return spots
}
