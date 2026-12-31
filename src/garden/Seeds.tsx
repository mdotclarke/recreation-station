import { useMemo, useState } from 'react'
import { Field, Modal } from '../components/ui'
import { addDays, fmt } from '../lib/dates'
import { CopyText } from './CopyText'
import { OTHER } from './crops'
import { PlantPic } from './PlantPic'
import { CROPS, cropOf } from './plants'
import { ORDER_DAYS, seedId, seedList, type Need } from './seedlist'
import type { GardenStore, Seed } from './types'
import type { Batch, GardenYear } from './year'

const long = { day: 'numeric', month: 'short', year: 'numeric' } as const
const blank = (id: string, crop: string, variety: string | null): Seed => ({ id, crop, variety, have: true, amount: null, use_by: null })

/** What the plantings on the plan need before they can go in, and what is already in the seed box. */
export function SeedsPage({ store, year, canEdit, onBatch, onBeds }: { store: GardenStore; year: GardenYear; canEdit: boolean; onBatch: (b: Batch) => void; onBeds: () => void }) {
  const [edit, setEdit] = useState<Seed | 'new' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const needs = useMemo(() => seedList(year.batches, store.seeds, year.ticks, year.now), [year, store.seeds])
  const spare = store.seeds.filter(s => s.have && !needs.some(n => n.id === s.id))
  const stale = (n: Need) => n.seed?.have && n.seed.use_by !== null && n.seed.use_by < Number(n.start.slice(0, 4))
  const got = needs.filter(n => n.seed?.have && !stale(n)), missing = needs.filter(n => !got.includes(n))
  const have = async (n: Need, on: boolean) => setError(await store.saveSeed({ ...n.seed ?? blank(n.id, n.crop.key, n.variety ?? (n.crop.key === 'other' ? n.name : null)), have: on }))
  const title = (n: Need) => [n.name, n.variety].filter(Boolean).join(', ')
  const row = (n: Need) => { const on = !!n.seed?.have, by = addDays(n.start, -ORDER_DAYS), beds = [...new Set(n.batches.map(b => store.beds.find(x => x.id === b.first.bed_id)?.name))].join(', ')
    return <li key={n.id} className="seed-row">
      {canEdit && <button className={`check ${on ? 'on' : ''}`} aria-pressed={on} aria-label={on ? `Got it: ${title(n)}` : `I have this: ${title(n)}`} onClick={() => have(n, !on)}>{on ? '✓' : ''}</button>}
      <PlantPic crop={n.crop} size={48} />
      <span><button className="link-btn" onClick={() => onBatch(n.batches[0])}><strong>{title(n)}</strong></button><span className="up-text">{n.get[0].toUpperCase() + n.get.slice(1)} for {n.plants} {n.plants === 1 ? 'plant' : 'plants'}</span>
        <span className="muted small up-text">{n.how} from {fmt(n.start, long)} · {beds}{on && n.seed?.amount ? ` · You have ${n.seed.amount}` : ''}</span>
        {n.late && <span className="small up-text">It's past the time to raise {n.batches.length > 1 ? 'some of them' : 'it'} from seed, so buy young plants.</span>}
        {!on && <span className={`small up-text ${by <= year.now ? 'warn' : ''}`}>{by <= year.now ? 'Get it now, it\'s needed soon.' : `Get it by ${fmt(by)}.`}</span>}
        {stale(n) && <span className="small warn up-text">The packet was good until {n.seed!.use_by}. Test a few seeds on damp paper, or buy fresh.</span>}</span>
      {canEdit && on && <button className="btn small" onClick={() => setEdit(n.seed!)}>Packet</button>}</li> }
  return <>
    <section className="card">
      <div className="card-head"><div><h2>Seeds and plants to get</h2><span className="muted small">For what is planned in your beds and hasn't gone in yet</span></div>
        {missing.length > 0 && <CopyText label="Copy the list" text={['Garden shopping list', ...missing.map(n => `- ${title(n)}: ${n.get}, needed ${fmt(n.start, long)}`)].join('\n')} />}</div>
      {!needs.length ? <><div className="empty">Everything on the plan is already in the ground. Plan a planting with a later date and what it needs appears here.</div><button className="btn primary" onClick={onBeds}>Plan the beds</button></> : <>
        {missing.length > 0 ? <ul className="plain">{missing.map(row)}</ul> : <p>You have everything for the plan.</p>}
        {got.length > 0 && <><h4>Got it</h4><ul className="plain">{got.map(row)}</ul></>}
        <p className="muted small">Seed counts allow two for every plant sown in the bed, and half as many again for ones raised indoors.</p></>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </section>
    {(canEdit || spare.length > 0) && <section className="card">
      <div className="card-head"><div><h2>Also in your seed box</h2><span className="muted small">Seeds you have that aren't on the plan</span></div>{canEdit && <button className="btn small" onClick={() => setEdit('new')}>Add seeds</button>}</div>
      {spare.length ? <ul className="plain">{spare.map(s => <li key={s.id} className="seed-row"><PlantPic crop={cropOf(s.crop)} size={40} /><span><strong>{s.crop === 'other' ? s.variety : [cropOf(s.crop).name, s.variety].filter(Boolean).join(', ')}</strong>
        <span className="muted small up-text">{[s.amount, s.use_by && `good until ${s.use_by}`].filter(Boolean).join(' · ') || 'No packet details'}</span></span>{canEdit && <button className="btn small" onClick={() => setEdit(s)}>Packet</button>}</li>)}</ul> : <p className="muted">Nothing extra.</p>}
    </section>}
    {edit && <SeedEditor store={store} seed={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
  </>
}

function SeedEditor({ store, seed, onClose }: { store: GardenStore; seed: Seed | null; onClose: () => void }) {
  const [d, setD] = useState({ crop: seed?.crop ?? '', variety: seed?.variety ?? '', amount: seed?.amount ?? '', use_by: seed?.use_by ? String(seed.use_by) : '' })
  const [error, setError] = useState<string | null>(null)
  const act = async (r: Promise<string | null>) => { const err = await r; if (err) setError(err); else onClose() }
  const save = () => {
    const variety = d.variety.trim() || null, year = d.use_by.trim() ? Number(d.use_by) : null
    if (!d.crop) return setError('Choose the plant.')
    if (d.crop === 'other' && !variety) return setError('Write what the plant is.')
    if (year !== null && !(Number.isInteger(year) && year >= 2000 && year <= 2100)) return setError('Write the year on the packet, such as 2028.')
    act(store.saveSeed({ id: seed?.id ?? seedId(d.crop, variety), crop: d.crop, variety, have: true, amount: d.amount.trim() || null, use_by: year }))
  }
  return <Modal title={seed ? 'Seed packet' : 'Add seeds'} onClose={onClose} footer={<>{seed && <button className="btn danger ghost" onClick={() => act(store.removeSeed(seed.id))}>All used up</button>}<span style={{ flex: 1 }} /><button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Save</button></>}>
    <div className="form">
      {seed ? <strong>{seed.crop === 'other' ? seed.variety : [cropOf(seed.crop).name, seed.variety].filter(Boolean).join(', ')}</strong> : <div className="grid2">
        <Field label="Plant"><select value={d.crop} onChange={e => { setD({ ...d, crop: e.target.value }); setError(null) }}><option value="">Choose</option>{[...CROPS.filter(c => !c.noBed).sort((a, b) => a.name.localeCompare(b.name)), OTHER].map(c => <option key={c.key} value={c.key}>{c.name}</option>)}</select></Field>
        <Field label={d.crop === 'other' ? 'Plant name' : 'Variety'}><input value={d.variety} onChange={e => setD({ ...d, variety: e.target.value })} /></Field></div>}
      <div className="grid2 keep"><Field label="How much"><input value={d.amount} onChange={e => setD({ ...d, amount: e.target.value })} placeholder="e.g. half a packet" /></Field>
        <Field label="Good until (year)"><input inputMode="numeric" value={d.use_by} onChange={e => { setD({ ...d, use_by: e.target.value }); setError(null) }} /></Field></div>
      {error && <p className="form-error" role="alert">{error}</p>}</div>
  </Modal>
}
