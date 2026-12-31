import type { Bed } from '../lib/types'
import { pack } from './layout'
import { cropOf } from './plants'
import { footprint, isMeasured, roomFor, type Plant } from './types'

/** Ready-made ways to lay beds out in a growing space. All measurements are in metres. */
export type Slot = { x: number; y: number; w: number; h: number; round?: boolean; open?: boolean }
export type LayoutId = 'rows' | 'columns' | 'path' | 'potager' | 'u' | 'open'
export const LAYOUTS: { id: LayoutId; name: string; about: string }[] = [
  { id: 'rows', name: 'Long rows', about: 'Side by side beds, easy to net and water' },
  { id: 'columns', name: 'Short rows', about: 'More beds, simpler to rotate crops' },
  { id: 'path', name: 'Middle path', about: 'A wide way through for a barrow' },
  { id: 'potager', name: 'Potager', about: 'Four quarters around a round bed' },
  { id: 'u', name: 'Horseshoe', about: 'Beds on three sides, with an island' },
  { id: 'open', name: 'Open ground', about: 'One growing space with no beds' },
]

const r1 = (n: number) => Math.round(n * 10) / 10
const down = (n: number) => Math.floor(n * 10 + 0.001) / 10
/** How many beds with paths between them fit in a stretch, and where each one starts. */
function fit(length: number, bed: number, path: number): number[] {
  const n = Math.max(1, Math.floor((length + path) / (bed + path) + 0.001))
  const start = (length - n * bed - (n - 1) * path) / 2
  return Array.from({ length: n }, (_, i) => r1(Math.max(0, start) + i * (bed + path)))
}
/** Long beds are split so nobody has to walk too far round one. */
const LONGEST = 8
function split(length: number, path: number): { at: number; size: number }[] {
  const n = Math.ceil(length / LONGEST), size = down((length - (n - 1) * path) / n)
  return Array.from({ length: n }, (_, i) => ({ at: r1(i * (size + path)), size }))
}

export function slotsFor(id: LayoutId, W: number, H: number, bed: number, path: number): Slot[] {
  const m = Math.min(0.4, W / 10, H / 10), w = W - 2 * m, h = H - 2 * m, b = Math.min(bed, down(w), down(h))
  let out: Slot[] = []
  if (id === 'open') out = [{ x: 0, y: 0, w: down(w), h: down(h), open: true }]
  const flat = id === 'rows' ? w >= h : w < h
  if (id === 'rows' || id === 'columns') out = flat
    ? fit(h, b, path).flatMap(y => split(w, path).map(s => ({ x: s.at, y, w: s.size, h: b })))
    : fit(w, b, path).flatMap(x => split(h, path).map(s => ({ x, y: s.at, w: b, h: s.size })))
  if (id === 'path') {
    const wide = Math.max(1, path * 2)
    if (w >= h) { const half = down((w - wide) / 2); out = fit(h, b, path).flatMap(y => [{ x: 0, y, w: half, h: b }, { x: r1(half + wide), y, w: half, h: b }]) }
    else { const half = down((h - wide) / 2); out = fit(w, b, path).flatMap(x => [{ x, y: 0, w: b, h: half }, { x, y: r1(half + wide), w: b, h: half }]) }
  }
  if (id === 'potager') {
    const d = r1(Math.max(0.6, Math.min(1.6, Math.min(w, h) * 0.26))), gap = path, qw = down((w - gap) / 2), qh = down((h - gap) / 2)
    // The round bed sits where the paths cross, so the quarters stop short of it.
    const back = Math.max(0, r1((d - gap) / 2 + path * 0.8)), wide = w >= h
    const a = wide ? { w: r1(qw - back), h: qh } : { w: qw, h: r1(qh - back) }
    const x2 = r1(w - a.w), y2 = r1(h - a.h)
    out = [{ x: 0, y: 0, ...a }, { x: x2, y: 0, ...a }, { x: 0, y: y2, ...a }, { x: x2, y: y2, ...a }, { x: r1((w - d) / 2), y: r1((h - d) / 2), w: d, h: d, round: true }]
  }
  if (id === 'u') {
    out = [{ x: 0, y: 0, w: down(w), h: b }, { x: 0, y: r1(b + path), w: b, h: down(h - b - path) }, { x: r1(w - b), y: r1(b + path), w: b, h: down(h - b - path) }]
    const iw = down(w - 2 * b - 2 * path), ih = down(h - b - 2 * path)
    if (iw >= 0.6 && ih >= 0.6) out.push(...fit(iw, Math.min(iw, b), path).map(x => ({ x: r1(b + path + x), y: r1(b + path), w: Math.min(iw, b), h: ih })))
  }
  return out.filter(s => s.w >= 0.3 && s.h >= 0.3).map(s => ({ ...s, x: r1(s.x + m), y: r1(s.y + m) }))
}

/** The growing space: what was set, or enough to hold the beds already drawn. */
export function plotOf(settings: { plot_w: number | null; plot_h: number | null }, beds: Bed[]): { w: number; h: number } {
  const drawn = beds.filter(isMeasured)
  const w = Math.max(0, ...drawn.map(b => b.x_m + footprint(b).w)), h = Math.max(0, ...drawn.map(b => b.y_m + footprint(b).h))
  return { w: settings.plot_w ?? Math.max(8, Math.ceil(w + 0.4)), h: settings.plot_h ?? Math.max(5, Math.ceil(h + 0.4)) }
}

export const nextName = (beds: { name: string }[]) => {
  let n = 1
  while (beds.some(b => b.name === `Bed ${n}`)) n++
  return `Bed ${n}`
}

export type Fitted = {
  beds: Bed[]; remove: string[]
  /** Plants that end up in a new spot, with their new places. */
  moved: Plant[]
  /** How many plants the layout has no room for. */
  homeless: number
}
/** Moves the current beds into a layout. Beds keep their plants where they fit, and plants that don't are laid out again. */
export function fitBeds(slots: Slot[], beds: Bed[], plants: Plant[]): Fitted {
  const free = [...slots], out: Bed[] = [], moved: Plant[] = []
  const place = (b: Bed, s: Slot): Bed => ({
    ...b, x_m: s.x, y_m: s.y, rotated: s.h > s.w, length_m: Math.max(s.w, s.h), width_m: Math.min(s.w, s.h),
    shape: s.round ? 'round' : 'rect', edging: s.open ? 'none' : b.edging && b.edging !== 'none' ? b.edging : 'wood',
  })
  const records = (b: Bed) => plants.filter(p => p.bed_id === b.id)
  const take = (s: Slot) => free.splice(free.indexOf(s), 1)[0]
  const used = beds.filter(b => records(b).length).map(b => ({ b, need: roomFor(records(b)) })).sort((a, b) => b.need.length - a.need.length)
  const loose: Plant[] = [], packed: Bed[] = []
  const later: Bed[] = []
  for (const { b, need } of used) {
    const ok = free.filter(s => (!s.round || b.shape === 'round') && Math.max(s.w, s.h) >= need.length - 0.05 && Math.min(s.w, s.h) >= need.width - 0.05)
      .sort((p, q) => p.w * p.h - q.w * q.h || p.y - q.y || p.x - q.x)[0]
    if (ok) out.push(place(b, take(ok))); else later.push(b)
  }
  // The rest get what is left, biggest first, and their plants find new places.
  const drop: string[] = []
  for (const b of later) {
    loose.push(...records(b).filter(p => !p.finished_on))
    const s = [...free].sort((p, q) => q.w * q.h - p.w * p.h)[0], past = records(b).filter(p => p.finished_on)
    if (s) { const n = place(b, take(s)); out.push(n); packed.push(n) } else {
      // No bed left for it: its planting record moves to a bed that stays, so crop rotation still knows.
      drop.push(b.id)
      if (out[0]) moved.push(...past.map(p => ({ ...p, bed_id: out[0].id })))
    }
  }
  const empty = beds.filter(b => !records(b).length), kept = empty.slice(0, free.length)
  kept.forEach(b => out.push(place(b, free.shift()!)))
  let sort = Math.max(0, ...beds.map(b => b.sort))
  for (const s of free) out.push(place({ id: crypto.randomUUID(), name: nextName([...beds, ...out]), location: null, size: null, notes: null, sort: ++sort, length_m: null, width_m: null, x_m: 0, y_m: 0, rotated: false }, s))

  const settled = plants.filter(p => !p.finished_on && !loose.includes(p))
  let homeless = 0
  // Plants of one kind stay together: first in their own bed, then wherever there is room.
  const groups = new Map<string, Plant[]>()
  for (const p of loose) { const k = `${p.bed_id}|${p.crop}|${p.planted_on}`; groups.set(k, [...groups.get(k) ?? [], p]) }
  for (const group of [...groups.values()].sort((a, b) => cropOf(b[0].crop).spacing - cropOf(a[0].crop).spacing)) {
    let rest = group
    for (const bed of [...out].sort((a, b) => Number(b.id === group[0].bed_id) - Number(a.id === group[0].bed_id) || Number(packed.includes(b)) - Number(packed.includes(a)))) {
      if (!rest.length) break
      const size = { w: bed.length_m! * 100, h: bed.width_m! * 100, shape: bed.shape }
      const spots = pack(cropOf(group[0].crop), rest.length, size, settled.filter(p => p.bed_id === bed.id))
      const now = rest.slice(0, spots.length).map((p, i) => ({ ...p, bed_id: bed.id, ...spots[i] }))
      moved.push(...now); settled.push(...now); rest = rest.slice(spots.length)
    }
    homeless += rest.length
  }
  return { beds: out, remove: [...empty.slice(kept.length).map(b => b.id), ...drop], moved, homeless }
}
