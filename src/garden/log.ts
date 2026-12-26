import { addDays } from '../lib/dates'
import type { Step } from './care'
import { daysBetween, growingDays, growth, harvestsBetween, seasonsOf } from './forecast'
import { cropOf } from './plants'
import type { GardenSettings, Learned, LogEntry, NewLog, Plant } from './types'
import type { Batch } from './year'
import { zoneOf } from './zones'

const tick = (plant: string, crop: string | null, step: string) => `${plant}|${crop}|${step}`
/** Finished jobs, looked up by plant, crop and step. Changing what a planting is leaves its old ticks behind. */
export function tickKeys(log: LogEntry[]): Map<string, LogEntry> {
  const out = new Map<string, LogEntry>()
  for (const e of log) if (e.step) for (const p of e.plant_ids) out.set(tick(p, e.crop, e.step), e)
  return out
}
export const tickOf = (ticks: Map<string, LogEntry>, x: Pick<Step, 'batch' | 'key'>): LogEntry | undefined => {
  for (const p of x.batch.plants) { const e = ticks.get(tick(p.id, p.crop, x.key)); if (e) return e }
}

export const entryFor = (batch: Batch, kind: LogEntry['kind'], on_date: string, more: Partial<NewLog> = {}): NewLog => ({
  kind, on_date, step: null, plant_ids: batch.plants.map(p => p.id), crop: batch.first.crop, variety: batch.first.variety, bed_id: batch.first.bed_id, amount: null, unit: null, note: null, ...more,
})

/** Jobs stay on the list this long after their date. After that the moment has gone. */
export const LATE_DAYS = 30
const BEFORE_PLANTING = new Set(['prepare', 'indoors', 'harden'])
/** Jobs whose date has passed without a tick. */
export function overdue(steps: Step[], ticks: Map<string, LogEntry>, now: string): Step[] {
  return steps.filter(x => {
    if (x.date >= now || x.date < addDays(now, -LATE_DAYS) || tickOf(ticks, x)) return false
    const { first: p } = x.batch, made = p.created_at?.slice(0, 10)
    // Work due before the planting was put on the plan was never on this list.
    if (made && x.date < made) return false
    // Older records and plants added after the fact are in the ground already. A plan whose day has passed still needs a yes.
    if (x.key === 'start') return !!made && made < p.planted_on
    if (BEFORE_PLANTING.has(x.key)) return p.planted_on > now
    // Picking and clearing are shown by the planting itself.
    return x.kind !== 'Harvest'
    // A missed feed is made up by the next one, so only the latest counts.
  }).filter((x, i, all) => x.kind !== 'Feed' || !all.some((y, j) => j > i && y.batch === x.batch && y.kind === 'Feed' && y.what === x.what))
}

/** The harvest job a first picking on this date belongs to, or null when that season's first is already logged. */
export function firstPicking(steps: Step[], ticks: Map<string, LogEntry>, on: string): string | null {
  const near = steps.filter(x => x.kind === 'Harvest').sort((a, b) => Math.abs(daysBetween(a.date, on)) - Math.abs(daysBetween(b.date, on)))[0]
  return near && !tickOf(ticks, near) ? near.key : null
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
/**
 * Compares first pickings with what the forecast said, crop by crop. One season can be a fluke, so a
 * single harvest moves the forecast half way, two move it two thirds, and so on.
 */
export function learn(log: LogEntry[], plants: Plant[], settings: GardenSettings): Learned {
  const s = { ...settings, learned: undefined }, firsts: Learned['firsts'] = {}, seen = new Map<string, { pace: number[]; days: number[] }>()
  for (const e of log) {
    if (e.kind !== 'harvest' || !e.step) continue
    const p = plants.find(x => e.plant_ids.includes(x.id) && x.crop === e.crop)
    if (!p || e.on_date <= p.planted_on) continue
    for (const id of e.plant_ids) if (!firsts[id] || e.on_date < firsts[id]) firsts[id] = e.on_date
    const crop = cropOf(p.crop)
    // "Other" plants differ, and a packet figure is about one variety.
    if (crop.key === 'other' || p.packet_days) continue
    const got = seen.get(crop.key) ?? { pace: [], days: [] }
    if (crop.season) {
      // A season joined late, just after planting, says nothing about when it usually starts.
      const starts = seasonsOf(crop, p.planted_on, addDays(e.on_date, 90), s).map(w => w.from).filter(d => d !== addDays(p.planted_on, 60))
      const off = starts.map(d => daysBetween(d, e.on_date)).sort((a, b) => Math.abs(a) - Math.abs(b))[0]
      if (off !== undefined && Math.abs(off) <= 60) got.days.push(clamp(off, -45, 45))
    } else {
      let grown = 0
      for (let d = p.planted_on; d < e.on_date; d = addDays(d, 1)) grown += growth(crop, d, zoneOf(s.zone).offset)
      const [lo, hi] = growingDays(crop, p.method, null)
      // Anywhere inside the forecast range is on time.
      got.pace.push(clamp(grown < lo ? grown / lo : grown > hi ? grown / hi : 1, 0.6, 1.6))
    }
    seen.set(crop.key, got)
  }
  const lean = (l: number[], base: number) => l.reduce((sum, x) => sum + x - base, 0) / (l.length + 1)
  return { firsts, crops: Object.fromEntries([...seen].map(([k, g]) => [k, { pace: 1 + lean(g.pace, 1), days: Math.round(lean(g.days, 0)), n: g.pace.length + g.days.length }])) }
}

/** What the forecast owes to earlier harvests, in words, or null when nothing has moved. */
export function learnedText(crop: string, s: GardenSettings): string | null {
  const l = s.learned?.crops[crop]
  if (!l) return null
  const from = `your ${l.n === 1 ? 'own harvest' : `${l.n} own harvests`}`, pct = Math.round((l.pace - 1) * 100)
  if (pct) return `Set ${Math.abs(pct)}% ${pct > 0 ? 'slower' : 'faster'} than usual, from ${from}.`
  if (l.days) return `Moved ${Math.abs(l.days)} ${Math.abs(l.days) === 1 ? 'day' : 'days'} ${l.days > 0 ? 'later' : 'earlier'}, from ${from}.`
  return `On time so far, going by ${from}.`
}

export type Total = { key: string; crop: string; name: string; units: [unit: string, amount: number][]; times: number; last: string }
/** What has been picked between two dates, by crop. */
export function totals(log: LogEntry[], from: string, to: string): Total[] {
  const out = new Map<string, Total>()
  for (const e of log) {
    if (e.kind !== 'harvest' || e.on_date < from || e.on_date > to || !e.crop) continue
    const name = e.crop === 'other' ? e.variety || 'Other plant' : cropOf(e.crop).name, key = e.crop === 'other' ? `other:${name}` : e.crop
    const t = out.get(key) ?? { key, crop: e.crop, name, units: [], times: 0, last: '' }
    if (e.amount && e.unit) { const u = t.units.find(x => x[0] === e.unit); if (u) u[1] += e.amount; else t.units.push([e.unit, e.amount]) }
    t.times++; if (e.on_date > t.last) t.last = e.on_date
    out.set(key, t)
  }
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name))
}
export const amountText = (n: number, unit: string) => `${Math.round(n * 100) / 100} ${unit === 'pieces' && n === 1 ? 'piece' : unit === 'bunches' && n === 1 ? 'bunch' : unit === 'litres' && n === 1 ? 'litre' : unit}`
export const UNITS = ['kg', 'g', 'pieces', 'bunches', 'litres']

/** Is this planting being picked on this date, or due within a few days? */
export const pickable = (b: Batch, s: GardenSettings, day: string) => b.first.planted_on < day && harvestsBetween(b.first, s, day, addDays(day, 14)).length > 0
