import { useState, type ReactNode } from 'react'
import { Field, Modal } from '../components/ui'
import { fmt } from '../lib/dates'
import { stepsOf, type Step } from './care'
import { lasting } from './crops'
import { entryFor, firstPicking, tickOf, UNITS } from './log'
import { cropOf } from './plants'
import type { GardenStore } from './types'
import { plantName, type Batch, type GardenYear } from './year'

/** The tick beside a job, and everything a tick sets off. Show `after` once on the page. `onClear` takes over from clearing at once. */
export function useJobs(store: GardenStore, year: GardenYear, canEdit: boolean, onClear?: () => void): { tick: (x: Step) => ReactNode; harvest: (b: Batch | null) => void; after: ReactNode } {
  const [error, setError] = useState<string | null>(null)
  const [picking, setPicking] = useState<{ batch: Batch | null } | null>(null)
  const [cleared, setCleared] = useState<Batch | null>(null)
  const [busy, setBusy] = useState(false)
  const run = async (f: () => Promise<string | null>) => { setBusy(true); setError(await f()); setBusy(false) }

  const toggle = (x: Step) => run(async () => {
    const done = tickOf(year.ticks, x), ids = x.batch.plants.map(p => p.id)
    if (done) return store.removeLog([done.id])
    if (x.key === 'clear') {
      const err = await store.updatePlants(ids, { finished_on: year.now })
      if (!err) setCleared(x.batch)
      return err
    }
    // Planted ahead of the plan: the real day takes over, and the rest of the calendar moves with it.
    const early = x.key === 'start' && x.date > year.now
    return await store.addLog([entryFor(x.batch, 'done', x.key === 'start' && !early ? x.date : year.now, { step: x.key })])
      ?? (early ? store.updatePlants(ids, { planted_on: year.now }) : null)
  })
  const plantedToday = (x: Step) => run(async () => await store.addLog([entryFor(x.batch, 'done', year.now, { step: 'start' })]) ?? store.updatePlants(x.batch.plants.map(p => p.id), { planted_on: year.now }))

  const tick = (x: Step) => {
    const done = tickOf(year.ticks, x), name = `${x.what}, ${plantName(x.batch.first).toLowerCase()}`
    if (!canEdit) return done ? <span className="check on" role="img" aria-label="Done">✓</span> : null
    // A harvest holds an amount, so it is changed in the harvest log.
    if (done && x.kind === 'Harvest') return <span className="check on" role="img" aria-label="Harvest logged">✓</span>
    return <span className="tick"><button className={`check ${done ? 'on' : ''}`} disabled={busy} aria-pressed={!!done} aria-label={done ? `Done: ${name}` : `Tick off: ${name}`} onClick={() => x.kind === 'Harvest' ? setPicking({ batch: x.batch }) : x.key === 'clear' && onClear ? onClear() : toggle(x)}>{done ? '✓' : ''}</button>
      {x.key === 'start' && !done && x.date < year.now && <button className="link-btn small" disabled={busy} onClick={() => plantedToday(x)}>Did it today</button>}</span>
  }
  const undoClear = () => run(async () => { const err = await store.updatePlants(cleared!.plants.map(p => p.id), { finished_on: null }); if (!err) setCleared(null); return err })
  return {
    tick, harvest: batch => setPicking({ batch }),
    after: <>
      {cleared && <div className="undo-bar" role="status"><span>{plantName(cleared.first)} cleared from the plan. The record stays for crop rotation.</span><button className="link-btn" onClick={undoClear}>Undo</button></div>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {picking && <HarvestForm store={store} year={year} batch={picking.batch} onClose={() => setPicking(null)} />}
    </>,
  }
}

/** Records a picking. The first one of a season also corrects the forecast. */
export function HarvestForm({ store, year, batch, onClose }: { store: GardenStore; year: GardenYear; batch: Batch | null; onClose: () => void }) {
  const growing = year.batches.filter(b => b.first.planted_on < year.now)
  const [id, setId] = useState(batch?.id ?? (growing.length === 1 ? growing[0].id : ''))
  const b = year.batches.find(x => x.id === id)
  const [on, setOn] = useState(year.now)
  const usual = b && [...store.log].reverse().find(e => e.kind === 'harvest' && e.crop === b.first.crop && e.unit)?.unit
  const [unit, setUnit] = useState<string | null>(null)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [first, setFirst] = useState<boolean | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const step = b && on ? firstPicking(stepsOf(b, store.settings, `${Number(on.slice(0, 4)) + 1}-12-31`), year.ticks, on) : null
  const isFirst = !!step && (first ?? true), bed = (x: Batch) => store.beds.find(q => q.id === x.first.bed_id)?.name ?? ''
  const save = async () => {
    const n = amount.trim() ? Number(amount.replace(',', '.')) : null
    if (!b) return setError('Choose what you picked.')
    if (!on || on > year.now) return setError('Choose the day you picked it, today or earlier.')
    if (on <= b.first.planted_on) return setError(`It went in on ${fmt(b.first.planted_on)}, so the harvest has to be later.`)
    if (n !== null && !(n > 0 && n < 100000)) return setError('Write the amount as a number, or leave it empty.')
    setSaving(true)
    const err = await store.addLog([entryFor(b, 'harvest', on, { step: isFirst ? step : null, amount: n, unit: n === null ? null : unit ?? usual ?? 'kg', note: note.trim() || null })])
    setSaving(false)
    if (err) setError(err); else onClose()
  }
  return <Modal title={b ? `Harvest: ${plantName(b.first).toLowerCase()}` : 'Log a harvest'} onClose={onClose} footer={<><span style={{ flex: 1 }} /><button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" disabled={saving} onClick={save}>Save harvest</button></>}>
    <div className="form">
      {!batch && (growing.length ? <Field label="What did you pick?"><select value={id} onChange={e => { setId(e.target.value); setError(null) }}><option value="">Choose a planting</option>{growing.map(x => <option key={x.id} value={x.id}>{plantName(x.first)}, {bed(x)}</option>)}</select></Field>
        : <p>Nothing is in the ground yet, so there is nothing to pick.</p>)}
      <Field label="Day"><input type="date" max={year.now} value={on} onChange={e => { setOn(e.target.value); setError(null) }} /></Field>
      <div className="grid2 keep"><Field label="Amount (optional)"><input inputMode="decimal" value={amount} onChange={e => { setAmount(e.target.value); setError(null) }} placeholder="e.g. 2.5" /></Field>
        <Field label="Unit"><select value={unit ?? usual ?? 'kg'} onChange={e => setUnit(e.target.value)}>{UNITS.map(u => <option key={u}>{u}</option>)}</select></Field></div>
      {step && <label className="checkbox"><input type="checkbox" checked={isFirst} onChange={e => setFirst(e.target.checked)} /> This is the first picking{b && lasting(cropOf(b.first.crop)) ? ' this season' : ''}</label>}
      {isFirst && <p className="muted small">The first picking date corrects this planting's calendar, and the forecast for the next time you grow it. If you are entering it well after it was ready, untick this.</p>}
      <Field label="Note"><input value={note} onChange={e => setNote(e.target.value)} /></Field>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  </Modal>
}
