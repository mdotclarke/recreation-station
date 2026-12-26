import { MONTHS, parse, today } from '../lib/dates'

/** Twelve small boxes, J to D, with the harvest months filled in. */
export function MonthStrip({ months, small }: { months: Set<number>; small?: boolean }) {
  const now = parse(today()).getMonth()
  const list = MONTHS.filter((_, i) => months.has(i))
  return <span className={`months ${small ? 'small-strip' : ''}`} role="img" aria-label={list.length ? `Harvest: ${list.length === 12 ? 'all year' : list.join(', ')}` : 'No outdoor harvest in this zone'}>
    {MONTHS.map((m, i) => <i key={m} className={`${months.has(i) ? 'on' : ''} ${i === now ? 'now' : ''}`}>{m[0]}</i>)}</span>
}
