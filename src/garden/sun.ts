/**
 * Direct sun on the plan, from the sun's path and what stands in its way. Trees, hedges and buildings
 * count as solid up to their height. The hills are counted at Le Sablas, and not known anywhere else.
 * Hours are judged at midsummer, as the RHS does: over 6 is full sun, 3 to 6 part shade.
 */
import type { Crop } from './crops'
import type { Feature, GardenSettings, MeasuredBed } from './types'
import { footprint } from './types'
import { parse } from '../lib/dates'
import { GARDEN } from './suggested'

const RAD = Math.PI / 180
const STEP = 0.5
/** Below this height the sun gives little. */
const LOW = 5
/**
 * How high the hills stand around the valley floor at Le Sablas, in degrees, every 10 degrees from north by east.
 * Worked out from the open Terrain Tiles height map, as the average of 37 spots within about 300 m of the hamlet.
 * Trees are not in it. Winter hours differ a lot from spot to spot: those spots get from none to over 5 in December.
 */
const HILLS = [22, 18, 14, 10, 7, 4, 4, 8, 12, 16, 19, 21, 22, 23, 23, 23, 22, 22, 21, 20, 18, 15, 12, 10, 7, 8, 11, 14, 17, 18, 20, 22, 24, 25, 25, 24]
/** The hills count until the garden is given a place away from Le Sablas. */
export const inHills = (s: GardenSettings) => s.lat === null || s.lon === null || (Math.abs(s.lat - GARDEN.lat) < 0.015 && Math.abs(s.lon - GARDEN.lon) < 0.015)
function skyline(bearing: number): number {
  const at = (((bearing / RAD) % 360) + 360) % 360 / 10, i = Math.floor(at)
  return HILLS[i % 36] * (1 - at + i) + HILLS[(i + 1) % 36] * (at - i)
}

const dayOfYear = (date: string) => { const d = parse(date); return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5) }

type Ray = { /** Direction to the sun on the plan, x right and y down. */ dx: number; dy: number; /** Rise per metre. */ rise: number }
/** The sun every half hour of a day. */
export function raysOn(date: string, s: GardenSettings): Ray[] {
  const lat = (s.lat ?? GARDEN.lat) * RAD, day = dayOfYear(date), tilt = 23.44 * Math.sin((360 / 365) * (day + 284) * RAD) * RAD
  const out: Ray[] = [], hills = inHills(s)
  for (let h = 3; h <= 21; h += STEP) {
    const turn = (h - 12) * 15 * RAD
    const up = Math.asin(Math.sin(lat) * Math.sin(tilt) + Math.cos(lat) * Math.cos(tilt) * Math.cos(turn))
    if (up < LOW * RAD) continue
    // Bearing from north, clockwise.
    const bearing = Math.atan2(Math.sin(turn), Math.cos(turn) * Math.sin(lat) - Math.tan(tilt) * Math.cos(lat)) + Math.PI
    if (hills && up < skyline(bearing) * RAD) continue
    const onPlan = bearing - s.north * RAD
    out.push({ dx: Math.sin(onPlan), dy: -Math.cos(onPlan), rise: Math.tan(up) })
  }
  return out
}

const ROUND = new Set<Feature['kind']>(['tree'])
/** Does the line from a point towards the sun pass through this, below its top? */
function blocks(f: Feature, x: number, y: number, r: Ray): boolean {
  const reach = f.tall_m / r.rise
  let near: number, far: number
  if (ROUND.has(f.kind)) {
    // Scaled so that the crown is a circle of radius 1.
    const a = f.w_m / 2, b = f.h_m / 2, px = (x - f.x_m - a) / a, py = (y - f.y_m - b) / b, vx = r.dx / a, vy = r.dy / b
    const A = vx * vx + vy * vy, B = px * vx + py * vy, C = px * px + py * py - 1, d = B * B - A * C
    if (d <= 0) return false
    near = (-B - Math.sqrt(d)) / A; far = (-B + Math.sqrt(d)) / A
  } else {
    near = -Infinity; far = Infinity
    for (const [p, v, lo, hi] of [[x, r.dx, f.x_m, f.x_m + f.w_m], [y, r.dy, f.y_m, f.y_m + f.h_m]]) {
      if (Math.abs(v) < 1e-9) { if (p < lo || p > hi) return false; continue }
      const t = [(lo - p) / v, (hi - p) / v].sort((m, n) => m - n)
      near = Math.max(near, t[0]); far = Math.min(far, t[1])
    }
  }
  return far > Math.max(near, 0) && Math.max(near, 0) < reach
}

export const shady = (features: Feature[]) => features.filter(f => f.tall_m >= 0.8 && ['tree', 'hedge', 'building'].includes(f.kind))
export const sunAt = (x: number, y: number, things: Feature[], rays: Ray[]) => rays.filter(r => !things.some(f => blocks(f, x, y, r))).length * STEP

/** Hours of direct sun a bed gets on average on a day. */
export function bedSun(bed: MeasuredBed, features: Feature[], s: GardenSettings, date: string): number {
  const f = footprint(bed), rays = raysOn(date, s), things = shady(features)
  const at = [0.15, 0.5, 0.85].flatMap(i => [0.2, 0.8].map(j => sunAt(bed.x_m + f.w * i, bed.y_m + f.h * j, things, rays)))
  return at.reduce((a, b) => a + b, 0) / at.length
}
export const sunWord = (hours: number) => hours > 6 ? 'full sun' : hours >= 3 ? 'part shade' : 'shade'
/** Is this too dark for the crop? */
export const tooDark = (crop: Crop, hours: number) => (crop.light === 'part' ? hours < 3 : crop.light === 'shade' ? false : hours <= 6)

/** Metres from the edge of a bed to the nearest water, or null when none is drawn. */
export function toWater(bed: MeasuredBed, features: Feature[]): number | null {
  const b = footprint(bed), gap = (a: number, w: number, c: number, v: number) => Math.max(0, c - a - w, a - c - v)
  const all = features.filter(f => f.kind === 'water').map(f => Math.hypot(gap(bed.x_m, b.w, f.x_m, f.w_m), gap(bed.y_m, b.h, f.y_m, f.h_m)))
  return all.length ? Math.min(...all) : null
}
