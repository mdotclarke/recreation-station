import { useMemo, type ReactNode } from 'react'
import { addDays, fmt, MONTHS, parse } from '../lib/dates'
import { monthAt, routinesOf, stepsOf, type Step, type StepKind } from './care'
import { lasting } from './crops'
import { cropOf } from './plants'
import type { GardenSettings } from './types'
import type { Batch } from './year'

/** The colour of each kind of job, the same everywhere. */
export const TONE: Record<StepKind | 'Water' | 'Pick', string> = {
  Prepare: 'soil', 'Sow indoors': 'start', 'Harden off': 'start', Sow: 'start', Plant: 'start', Protect: 'guard', Support: 'tend', Tend: 'tend', Prune: 'tend',
  Feed: 'feed', Water: 'water', Harvest: 'pick', Pick: 'pick', Store: 'pick', Clear: 'soil',
}
export const Kind = ({ kind }: { kind: keyof typeof TONE }) => <span className={`job-kind ${TONE[kind]}`}>{kind}</span>

/** One planting's whole life as a list: every dated job, with watering month by month beneath. */
export function Timeline({ batch, settings, now, tick }: { batch: Batch; settings: GardenSettings; now: string; tick?: (x: Step) => ReactNode }) {
  const { first: p, forecast: f } = batch, stays = lasting(cropOf(p.crop))
  const { steps, water } = useMemo(() => {
    const from = p.planted_on > now ? p.planted_on : now, until = addDays(from, 365)
    const steps = stepsOf(batch, settings, stays ? until : '9999')
    const end = stays ? until : f.pickingEnds ?? until
    // Months with the same advice read as one line.
    const water: { from: string; to: string; text: string }[] = []
    for (let i = 0, m = monthAt(`${from.slice(0, 7)}-01`, 0); i < 13 && m.from <= end; m = monthAt(`${from.slice(0, 7)}-01`, ++i)) {
      const w = routinesOf(batch, settings, m.from, m.to).find(r => r.kind === 'Water'), last = water[water.length - 1]
      if (w && last?.text === w.often) last.to = m.from; else if (w) water.push({ from: m.from, to: m.from, text: w.often })
    }
    return { steps: stays ? steps.filter(x => x.date >= addDays(from, -30)) : steps, water }
  }, [batch, settings, now, p.planted_on, f.pickingEnds, stays])
  const mon = (d: string) => MONTHS[parse(d).getMonth()]
  return <>
    <ol className={`timeline-list ${tick ? 'ticks' : ''}`}>{steps.map(x => <li key={x.key} className={x.date < now ? 'past' : ''}><time dateTime={x.date}>{fmt(x.date)}</time>
      <div><Kind kind={x.kind} /> <strong>{x.what}</strong>{x.why && <div className="muted small">{x.why}</div>}</div>{tick?.(x)}</li>)}</ol>
    {water.length > 0 && <><h4>Water</h4><dl className="water-list">{water.map(w => <div key={w.from}><dt>{w.from === w.to ? mon(w.from) : `${mon(w.from)} to ${mon(w.to)}`}</dt><dd>{w.text}</dd></div>)}</dl></>}
  </>
}
