/**
 * Direct sun on the plan, from the sun's path and what stands in its way. Trees, hedges and buildings
 * count as solid up to their height. Hills around the garden are not known, so real hours can be fewer.
 * Hours are judged at midsummer, as the RHS does: over 6 is full sun, 3 to 6 part shade.
 */
import type { Crop } from './crops'
import type { Feature, GardenSettings, MeasuredBed } from './types'
import { footprint } from './types'

/** Latitude of the middle of the Ardèche, used until the garden's own place is set. */
const LATITUDE = 44.8
const RAD = Math.PI / 180
const STEP = 0.5
/** Below this height the sun gives little, and hills usually hide it. */
const LOW = 5

type Ray = { /** Direction to the sun on the plan, x right and y down. */ dx: number; dy: number; /** Rise per metre. */ rise: number }
/** The sun every half hour of a day in the middle of a month (0 to 11). */
export function raysIn(month: number, s: GardenSettings): Ray[] {
  const lat = (s.lat ?? LATITUDE) * RAD, day = Math.round(month * 30.4 + 21), tilt = 23.44 * Math.sin((360 / 365) * (day + 284) * RAD) * RAD
  const out: Ray[] = []
  for (let h = 3; h <= 21; h += STEP) {
    const turn = (h - 12) * 15 * RAD
    const up = Math.asin(Math.sin(lat) * Math.sin(tilt) + Math.cos(lat) * Math.cos(tilt) * Math.cos(turn))
    if (up < LOW * RAD) continue
    // Bearing from north, clockwise.
    const bearing = Math.atan2(Math.sin(turn), Math.cos(turn) * Math.sin(lat) - Math.tan(tilt) * Math.cos(lat)) + Math.PI - s.north * RAD
    out.push({ dx: Math.sin(bearing), dy: -Math.cos(bearing), rise: Math.tan(up) })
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

/** Hours of direct sun a bed gets on average on a midsummer day. */
export function bedSun(bed: MeasuredBed, features: Feature[], s: GardenSettings): number {
  const f = footprint(bed), rays = raysIn(5, s), things = shady(features)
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
