import { addDays, fmt, iso, parse } from '../lib/dates'
import { lasting } from './crops'
import { dateAt, daysBetween, harvestsBetween, inWindow, nextWindow, tooEarly, zoneShift } from './forecast'
import { cropOf } from './plants'
import { AT_ONCE, PICK_EVERY, TENDING } from './tending'
import type { GardenSettings } from './types'
import { wateringOn, waterText } from './water'
import type { Batch } from './year'

export type StepKind = 'Prepare' | 'Sow indoors' | 'Harden off' | 'Sow' | 'Plant' | 'Protect' | 'Support' | 'Tend' | 'Prune' | 'Feed' | 'Harvest' | 'Store' | 'Clear'
/** One dated thing to do for one planting. `key` stays the same when dates move, so a tick stays with it. */
export type Step = { key: string; date: string; kind: StepKind; what: string; why?: string; batch: Batch }
/** Something that repeats while it lasts, such as watering or picking. */
export type Routine = { key: string; from: string; to: string; kind: 'Water' | 'Pick' | 'Tend' | 'Protect'; often: string; why?: string; batch: Batch }

const PREPARE_DAYS = 14

/** Everything one planting needs from bed preparation to clearing, in order. Lasting plants go on until `until`. */
export function stepsOf(batch: Batch, s: GardenSettings, until: string): Step[] {
  const { first: p, forecast: f } = batch, crop = cropOf(p.crop), stays = lasting(crop), out: Step[] = []
  const add = (key: string, date: string | null, kind: StepKind, what: string, why?: string) => { if (date && date <= until) out.push({ key, date, kind, what, why, batch }) }
  add('prepare', addDays(p.planted_on, -PREPARE_DAYS), 'Prepare', 'Get the soil ready', crop.prepare)
  if (p.method === 'plant' && crop.nursery) {
    add('indoors', addDays(p.planted_on, -crop.nursery), 'Sow indoors', 'Start seed under cover', `Ready to plant out in about ${crop.nursery} days. Skip this if you buy young plants`)
    add('harden', addDays(p.planted_on, -9), 'Harden off', 'Stand young plants outside by day', 'A week or so of this toughens them. Bring them in at night')
  }
  add('start', p.planted_on, p.method === 'seed' ? 'Sow' : 'Plant', p.method === 'seed' ? 'Sow into the bed' : 'Plant in the bed', `${crop.spacing >= 100 ? `${crop.spacing / 100} m` : `${crop.spacing} cm`} apart. Water in well`)

  const seasons = stays ? harvestsBetween(p, s, p.planted_on, until) : f.from && f.pickingEnds ? [{ from: f.from, to: f.pickingEnds }] : []
  const shift = zoneShift(s), firstYear = Number(p.planted_on.slice(0, 4))
  ;(TENDING[crop.key] ?? []).forEach((c, i) => {
    const key = `care${i}`
    // Thinning is only for plants sown where they grow.
    if (c.what.startsWith('Thin ') && p.method !== 'seed') return
    if (c.date) {
      for (let y = firstYear; y <= Number(until.slice(0, 4)); y++) {
        const autumn = c.date > '09-15', d = addDays(`${y}-${c.date}`, autumn ? -shift : shift)
        if (d >= addDays(p.planted_on, 45)) add(`${key}-${y}`, d, c.kind, c.what, c.why)
      }
    } else if (c.after != null) add(key, addDays(p.planted_on, c.after), c.kind, c.what, c.why)
    else if (f.from && !stays) {
      const d = c.at != null ? dateAt(p, s, f.from, c.at) : c.before != null ? addDays(f.from, -c.before) : f.pickingEnds && addDays(f.pickingEnds, c.end ?? 0)
      if (!c.every) add(key, d || null, c.kind, c.what, c.why)
    }
  })
  if (stays) seasons.forEach((w, y) => {
    crop.feeds.forEach((x, i) => {
      for (let d = addDays(w.from, -Math.round((1 - x.at) * 90)), n = 0; n < 30 && (n === 0 || d <= w.to); d = addDays(d, x.every ?? 0), n++) {
        if (d > p.planted_on) add(`feed${i}-${y}-${n}`, d, 'Feed', x.what, x.when)
        if (!x.every) break
      }
    })
    add(`harvest-${y}`, w.from, 'Harvest', 'First picking', crop.ready)
  })
  else {
    f.feeds.forEach((x, i) => {
      for (let d = x.date, n = 0; n < 40 && (n === 0 || (f.pickingEnds && d < f.pickingEnds)); d = addDays(d, x.every ?? 0), n++) {
        add(`feed${i}-${n}`, d, 'Feed', x.what, n ? undefined : x.when)
        if (!x.every) break
      }
    })
    add('harvest', f.from, 'Harvest', AT_ONCE.has(crop.key) ? 'Lift or cut the crop' : 'First picking', crop.ready)
    add('clear', f.pickingEnds, 'Clear', 'Clear the plants', crop.family === 'Legume' ? 'Cut the stems and leave the roots, which feed the soil' : 'Its place is then free for the next crop')
  }
  const rank: Partial<Record<StepKind, number>> = { Support: 0, Prepare: 0, Sow: 1, Plant: 1, Clear: 8, Store: 9 }
  return out.sort((a, b) => a.date.localeCompare(b.date) || (rank[a.kind] ?? 5) - (rank[b.kind] ?? 5))
}

/** What repeats for one planting between two dates: watering, picking, tying in, and cover on cold nights. */
export function routinesOf(batch: Batch, s: GardenSettings, from: string, to: string): Routine[] {
  const { first: p, forecast: f } = batch, crop = cropOf(p.crop), out: Routine[] = []
  const add = (key: string, a: string, b: string, kind: Routine['kind'], often: string, why?: string) => {
    if (a <= to && b >= from && a <= b) out.push({ key, from: a < from ? from : a, to: b > to ? to : b, kind, often, why, batch })
  }
  // Watering changes with the weather and the plant's size, so take the middle of the part of this stretch it is growing in.
  const end = !lasting(crop) && f.pickingEnds && f.pickingEnds < to ? f.pickingEnds : to, start = p.planted_on > from ? p.planted_on : from
  if (start <= end) {
    const w = wateringOn(p, f, s, addDays(start, Math.floor(daysBetween(start, end) / 2)))
    if (w) add('water', start, end, 'Water', waterText(w), w.need === 'soak' || w.need === 'moist' ? crop.water : undefined)
  }
  const last = tooEarly(p, s)
  if (last && f.from) add('cover', dateAt(p, s, f.from, crop.key === 'potato' ? 0.15 : 0), last, 'Protect', `Cover on cold nights until about ${fmt(last)}`, 'Fleece or a tunnel. Frost kills the leaves')
  const every = PICK_EVERY[crop.key]
  if (!AT_ONCE.has(crop.key)) for (const w of harvestsBetween(p, s, from, to)) add(`pick-${w.from}`, w.from, w.to, 'Pick', every ? `Every ${every} days` : 'As you need it', crop.ready)
  if (f.from && f.pickingEnds && !lasting(crop)) (TENDING[crop.key] ?? []).forEach((c, i) => {
    if (c.every && c.at != null) add(`care${i}`, dateAt(p, s, f.from!, c.at), f.pickingEnds!, 'Tend', `${c.what}, every ${c.every === 7 ? 'week' : `${c.every} days`}`, c.why)
  })
  return out
}

/** What is wrong with a planting's date or place, in words, with a better date where there is one. */
export function troubleWith(batch: Batch, s: GardenSettings, now: string): { text: string; better: string | null } | null {
  const { first: p } = batch, crop = cropOf(p.crop)
  // "Expect" notes are about how much to hope for, not about anything to put right.
  const wrong = batch.forecast.warnings.filter(w => !w.startsWith('Expect'))
  const outside = !wrong.length && crop.key !== 'other' && !p.packet_days && !inWindow(crop, p, s)
  const w = p.planted_on >= now && (outside || wrong.length) ? nextWindow(crop, p.method, p.packet_days, s, now) : null
  const better = w && (w.from > now ? w.from : now), text = wrong.join(' ')
  if (outside) return p.planted_on >= now ? { text: w ? `Outside its best dates here, ${fmt(w.from)} to ${fmt(w.to)}.` : 'It needs cover to grow in this zone.', better } : null
  return text && p.planted_on > addDays(now, -30) ? { text, better: better !== p.planted_on && !inWindow(crop, p, s) ? better : null } : null
}

/** First and last day of the month that starts `n` months after a month's first day. */
export function monthAt(start: string, n: number): { from: string; to: string } {
  const d = parse(start), first = new Date(d.getFullYear(), d.getMonth() + n, 1)
  return { from: iso(first), to: iso(new Date(first.getFullYear(), first.getMonth() + 1, 0)) }
}
