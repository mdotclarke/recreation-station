import { useState } from 'react'
import { fmt } from '../lib/dates'
import { amountText, learnedText, totals } from './log'
import { PlantPic } from './PlantPic'
import { cropOf } from './plants'
import type { GardenStore } from './types'

/** What was really picked, by year. */
export function HarvestLog({ store, now, canEdit, onLog }: { store: GardenStore; now: string; canEdit: boolean; onLog: () => void }) {
  const picked = store.log.filter(e => e.kind === 'harvest').sort((a, b) => b.on_date.localeCompare(a.on_date))
  const years = [...new Set([now.slice(0, 4), ...picked.map(e => e.on_date.slice(0, 4))])].sort().reverse()
  const [y, setY] = useState(picked[0]?.on_date.slice(0, 4) ?? years[0])
  const [error, setError] = useState<string | null>(null)
  const list = totals(store.log, `${y}-01-01`, `${y}-12-31`), entries = picked.filter(e => e.on_date.startsWith(y))
  return <section className="card">
    <div className="card-head"><h2>Picked so far</h2><div className="row-gap">{years.length > 1 && <select aria-label="Year" value={y} onChange={e => setY(e.target.value)}>{years.map(x => <option key={x}>{x}</option>)}</select>}
      {canEdit && <button className="btn small primary" onClick={onLog}>Log a harvest</button>}</div></div>
    {list.length ? <><ul className="plain">{list.map(t => <li key={t.key} className="seed-row"><PlantPic crop={cropOf(t.crop)} size={44} /><span><strong>{t.name}</strong><span className="up-text">{t.units.length ? t.units.map(([u, n]) => amountText(n, u)).join(' and ') : 'Amount not written down'}, {t.times === 1 ? `picked ${fmt(t.last)}` : `${t.times} pickings, last on ${fmt(t.last)}`}</span>
      {learnedText(t.crop, store.settings) && <span className="muted small up-text">Forecast: {learnedText(t.crop, store.settings)}</span>}</span></li>)}</ul>
      <details className="fold"><summary>Every picking</summary><ul className="plain picks">{entries.map(e => <li key={e.id} className="seed-row"><span>{fmt(e.on_date)}: {e.crop === 'other' ? e.variety : cropOf(e.crop!).name}{e.amount && e.unit ? `, ${amountText(e.amount, e.unit)}` : ''}{e.step ? ' (first picking)' : ''}{e.note && <span className="muted small up-text">{e.note}</span>}</span>
        {canEdit && <button className="link-btn small" onClick={async () => setError(await store.removeLog([e.id]))}>Delete</button>}</li>)}</ul></details></>
      : <p className="muted">Nothing logged in {y}. Each first picking you log moves the forecasts closer to your garden.</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </section>
}
