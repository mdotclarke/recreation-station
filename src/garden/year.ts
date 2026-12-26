import { useMemo } from 'react'
import { addDays, today } from '../lib/dates'
import type { Crop } from './crops'
import { lasting } from './crops'
import { forecast, harvestMonths, harvestsBetween, nextWindow, type Forecast, type Planted, type Window } from './forecast'
import { CROPS, cropOf } from './plants'
import type { GardenSettings, GardenStore, Plant } from './types'

export const plantName = (p: { crop: string; variety: string | null }) =>
  p.crop === 'other' ? p.variety || 'Other plant' : cropOf(p.crop).name

/** Plants of one kind that went into one bed on the same day: they share a forecast and feeds. */
export type Batch = { id: string; plants: Plant[]; first: Plant; forecast: Forecast }
export function batchesOf(plants: Plant[], settings: GardenSettings, now = today()): Batch[] {
  const groups = new Map<string, Plant[]>()
  for (const p of plants) {
    if (p.finished_on) continue
    const k = [p.bed_id, p.crop, p.variety, p.planted_on, p.method, p.packet_days].join('|')
    groups.set(k, [...groups.get(k) ?? [], p])
  }
  return [...groups].map(([id, list]) => ({ id, plants: list, first: list[0], forecast: forecast(list[0], settings, now) }))
}

/** Fewer different crops than this to pick fresh in a month counts as a gap. */
export const ENOUGH = 3
export type Row = { key: string; name: string; crop: Crop; fresh: Set<number>; stored: Set<number>; batches: Batch[]; saved?: boolean }
/** Thin months in a row, with plants that would help. `later` means nothing planted now would be in time. */
export type Run = { slots: number[]; plants: Crop[]; later: boolean }
/** What the beds will give over the next 12 months. Slot 0 is this month, and `months` turns slots into calendar months. */
export type GardenYear = {
  now: string; start: string; months: number[]; batches: Batch[]; rows: Row[]
  counts: number[]; runs: Run[]; byBed: Map<string, Set<number>>
}

const pad = (n: number) => String(n).padStart(2, '0')
/** Which of the next 12 months these stretches touch for more than a few days. */
export function slots(spans: Window[], start: string): Set<number> {
  const y = Number(start.slice(0, 4)), m = Number(start.slice(5, 7)) - 1, out = new Set<number>()
  for (let i = 0; i < 12; i++) {
    const first = `${y + Math.floor((m + i) / 12)}-${pad((m + i) % 12 + 1)}-01`, last = addDays(first, 27)
    // A window only a few days long still counts in the month where it falls.
    if (spans.some(w => w.from <= last && w.to >= addDays(first, 3)) || spans.some(w => w.from >= first && w.to <= last)) out.add(i)
  }
  return out
}
const yearEnd = (start: string) => addDays(`${Number(start.slice(0, 4)) + 1}-${start.slice(5, 7)}-01`, -1)

/** Months of the coming year in which one planting can be picked fresh, or eaten from store. */
export function pickingSlots(p: Planted, s: GardenSettings, start: string, now: string): { fresh: Set<number>; stored: Set<number> } {
  const keeps = cropOf(p.crop).stores
  const spans = harvestsBetween(p, s, addDays(start, -300), yearEnd(start))
  return {
    fresh: slots(spans.filter(w => w.to >= now).map(w => ({ from: w.from < start ? start : w.from, to: w.to })), start),
    stored: keeps ? slots(spans.map(w => ({ from: w.to, to: addDays(w.to, keeps * 30) })), start) : new Set(),
  }
}

/** Months of the next 12 in which this crop could be picked if it went in at its next good dates. */
export function comingMonths(crop: Crop, s: GardenSettings, now: string): Set<number> {
  const w = nextWindow(crop, crop.from, null, s, now), out = new Set<number>()
  if (!w) return out
  const start = `${now.slice(0, 7)}-01`
  for (let d = w.from > now ? w.from : now; d <= w.to; d = addDays(d, 28))
    for (const i of slots(harvestsBetween({ crop: crop.key, method: crop.from, planted_on: d, packet_days: null }, s, start, addDays(start, 364)), start)) out.add(i)
  return out
}

export function useGardenYear({ plants, settings }: GardenStore): GardenYear {
  return useMemo(() => {
    const now = today(), start = `${now.slice(0, 7)}-01`, m = Number(start.slice(5, 7)) - 1
    const months = Array.from({ length: 12 }, (_, i) => (m + i) % 12)
    const batches = batchesOf(plants, settings, now)
    const rows = new Map<string, Row>(), byBed = new Map<string, Set<number>>()
    for (const b of batches) {
      const p = b.first, key = p.crop === 'other' ? `other:${p.variety}` : p.crop
      const row = rows.get(key) ?? { key, name: plantName(p), crop: cropOf(p.crop), fresh: new Set<number>(), stored: new Set<number>(), batches: [] }
      const { fresh, stored } = pickingSlots(p, settings, start, now)
      const bed = byBed.get(p.bed_id) ?? new Set<number>()
      for (const i of fresh) { row.fresh.add(i); bed.add(i) }
      for (const i of stored) row.stored.add(i)
      row.batches.push(b); rows.set(key, row); byBed.set(p.bed_id, bed)
    }
    for (const r of rows.values()) for (const i of r.fresh) r.stored.delete(i)
    const list = [...rows.values()].sort((a, b) => Math.min(12, ...a.fresh, ...a.stored) - Math.min(12, ...b.fresh, ...b.stored) || a.name.localeCompare(b.name))
    const counts = months.map((_, i) => list.filter(r => r.fresh.has(i)).length)
    return { now, start, months, batches, rows: list, counts, byBed, runs: runsOf(list, counts, months, settings, now) }
  }, [plants, settings])
}

/** Months in a row that are short, split where nothing planted now could help any more. */
function runsOf(list: Row[], counts: number[], months: number[], settings: GardenSettings, now: string): Run[] {
  const have = new Set(list.map(r => r.key)), families = new Set(list.map(r => r.crop.family)), zone = Number.parseInt(settings.zone)
  const others = CROPS.filter(c => !c.noBed && !(c.hardy && zone < c.hardy) && !have.has(c.key))
    .map(crop => ({ crop, soon: comingMonths(crop, settings, now), ever: harvestMonths(crop, settings, now) }))
  type Other = typeof others[number]
  /** Plants that cover most of a run, and families not grown yet, come first. */
  const suggest = (at: number[]) => {
    const soon = (x: Other) => at.filter(i => x.soon.has(i)).length
    const later = !others.some(soon)
    const covers = (x: Other) => later ? at.filter(i => x.ever.has(months[i])).length : soon(x)
    const score = (x: Other) => covers(x) + (families.has(x.crop.family) ? 0 : 1.5)
    const plants: Crop[] = []
    for (const x of others.filter(covers).sort((a, b) => score(b) - score(a) || a.crop.name.localeCompare(b.crop.name)))
      if (plants.length < 6 && !plants.some(c => c.family === x.crop.family)) plants.push(x.crop)
    return { plants, later }
  }
  const runs: Run[] = []
  counts.forEach((n, i) => {
    if (n >= ENOUGH) return
    const s = suggest([i]), last = runs[runs.length - 1]
    if (last && last.slots[last.slots.length - 1] === i - 1 && last.later === s.later && last.slots.length < 4) last.slots.push(i)
    else runs.push({ slots: [i], ...s })
  })
  for (const r of runs) r.plants = suggest(r.slots).plants
  return runs
}

export type Job = { date: string; kind: 'Sow indoors' | 'Sow' | 'Plant' | 'Feed' | 'Harvest' | 'Clear'; text: string; batch: Batch }
/** Everything the beds need until a date, in order. */
export function jobsOf(batches: Batch[], from: string, until: string): Job[] {
  return batches.flatMap(batch => {
    const { forecast: f, first: p } = batch, crop = cropOf(p.crop), out: Job[] = []
    const add = (date: string | null, kind: Job['kind'], text: string) => { if (date && date >= from && date <= until) out.push({ date, kind, text, batch }) }
    if (p.method === 'plant' && crop.nursery) add(addDays(p.planted_on, -crop.nursery), 'Sow indoors', `To plant out about ${crop.nursery} days later`)
    add(p.planted_on, p.method === 'seed' ? 'Sow' : 'Plant', p.method === 'seed' ? 'Straight into the bed' : crop.prepare)
    for (const feed of f.feeds) {
      // A repeating feed is listed once a month, so it doesn't bury everything else.
      let month = ''
      for (let d = feed.date, i = 0; i < 60 && (i === 0 || (f.pickingEnds && d <= f.pickingEnds)); d = addDays(d, feed.every ?? 0), i++) {
        if (d.slice(0, 7) !== month && d >= from) { month = d.slice(0, 7); add(d, 'Feed', feed.what + (feed.every ? `, every ${feed.every === 7 ? 'week' : `${feed.every / 7} weeks`} while it crops` : '')) }
        if (!feed.every) break
      }
    }
    add(f.from, 'Harvest', `Ready from about now. ${crop.ready}`)
    if (!lasting(crop) && f.pickingEnds) add(f.pickingEnds, 'Clear', 'Picking is about over, so its place is free for the next crop')
    return out
  }).sort((a, b) => a.date.localeCompare(b.date))
}
