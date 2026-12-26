import { useMemo, useState } from 'react'
import { addDays, fmt, today } from '../lib/dates'
import { CopyText } from './CopyText'
import { comingUp, inStore } from './kitchen'
import { PlantPic } from './PlantPic'
import { cropOf } from './plants'
import type { GardenStore } from './types'
import type { Batch, GardenYear } from './year'

const LENGTHS = [[7, '1 week'], [14, '2 weeks'], [28, '4 weeks'], [56, '8 weeks']] as const

/** Upcoming harvests for the cook: what, when and roughly how much, for any dates being planned. */
export function ForKitchen({ store, year, onBatch, empty }: { store: GardenStore; year: GardenYear; onBatch?: (b: Batch) => void; empty?: string }) {
  const now = today()
  const [from, setFrom] = useState(now), [days, setDays] = useState(28)
  const start = from && from > now ? from : now, end = addDays(start, days - 1)
  const list = useMemo(() => comingUp(year.batches, store.log, store.settings, start, end), [year.batches, store.log, store.settings, start, end])
  const next = useMemo(() => list.length ? [] : comingUp(year.batches, store.log, store.settings, end, addDays(end, 365)).slice(0, 3), [list, year.batches, store.log, store.settings, end])
  const store_ = useMemo(() => inStore(store.log, start), [store.log, start])
  const when = (c: { from: string; to: string }) => c.from <= start ? c.to >= end ? 'The whole time' : `Until ${fmt(c.to)}` : c.to >= end ? `From ${fmt(c.from)}` : `${fmt(c.from)} to ${fmt(c.to)}`
  const title = (c: { name: string; variety: string | null }) => [c.name, c.variety].filter(Boolean).join(', ')
  const text = [`From the garden, ${fmt(start)} to ${fmt(end)}`, ...list.map(c => `- ${title(c)}: ${when(c).toLowerCase()}, ${c.amount}`), ...store_.map(c => `- ${c.name}, from store: ${c.amount || 'amount not logged'}, keeps to about ${fmt(c.until)}`)].join('\n')
  return <section className="card">
    <div className="card-head"><div><h2>For the kitchen</h2><span className="muted small">What the beds should give for the dates you are planning</span></div>{(list.length > 0 || store_.length > 0) && <CopyText label="Copy for the cook" text={text} />}</div>
    <div className="kitchen-dates"><label className="field"><span>Menus from</span><input type="date" min={now} value={from} onChange={e => setFrom(e.target.value)} /></label>
      <div className="seg" role="group" aria-label="How long">{LENGTHS.map(([d, l]) => <button key={d} className={d === days ? 'on' : ''} aria-pressed={d === days} onClick={() => setDays(d)}>{l}</button>)}</div></div>
    {list.length ? <ul className="plain kitchen">{list.map(c => { const body = <><PlantPic crop={cropOf(c.batch.first.crop)} size={52} /><span><strong>{title(c)}</strong><span className="up-text">{when(c)}, {c.amount}</span><span className="muted small up-text">{c.how}. {c.ready}{c.keeps ? ` Keeps about ${c.keeps} ${c.keeps === 1 ? 'month' : 'months'}.` : ''}</span></span></>
      return <li key={c.batch.id}>{onBatch ? <button className="up-row" onClick={() => onBatch(c.batch)}>{body}</button> : <div className="up-row still">{body}</div>}</li> })}</ul>
      : <p>{year.batches.length ? `Nothing fresh from the beds in these dates.${next.length ? ` Next: ${next.map(c => `${c.name.toLowerCase()} from ${fmt(c.from)}`).join(', ')}.` : ''}` : empty ?? 'Nothing is planted yet.'}</p>}
    {store_.length > 0 && <><h4>From store</h4><ul className="plain">{store_.map((c, i) => <li key={i} className="seed-row"><PlantPic crop={cropOf(c.crop)} size={40} /><span><strong>{c.name}</strong><span className="up-text">{c.amount && `${c.amount}, `}picked {fmt(c.picked)}, keeps to about {fmt(c.until)}</span></span></li>)}</ul><p className="muted small">Less whatever has been eaten since.</p></>}
    {list.length > 0 && <p className="muted small">Dates are forecasts. Amounts are the number of plants until you log harvests, and after that what your last pickings gave.</p>}
  </section>
}
