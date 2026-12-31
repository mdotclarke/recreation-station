import { createPortal } from 'react-dom'
import { useState, type FormEvent } from 'react'
import { Modal } from '../components/ui'
import { fmt, today } from '../lib/dates'
import { PlantPic } from './PlantPic'
import { cropOf } from './plants'
import { PLACE, SOURCES, SUGGESTED, timeFor, type Suggested } from './suggested'
import type { GardenStore, PlantSet } from './types'

/** The sets above the plant list: open one, make one, and change the open one. */
export function SetBar({ store, set, advice, filling, over, onOpen, onFill, onError }: {
  store: GardenStore; set: PlantSet | null; /** The suggested set that is open. */ advice: Suggested | null; filling: PlantSet | null
  /** The set a plant is being held over. */
  over: string | null
  onOpen: (id: string | null) => void; onFill: (s: PlantSet | null) => void; onError: (e: string | null) => void
}) {
  const [naming, setNaming] = useState<'new' | 'rename' | null>(null), [name, setName] = useState('')
  const [gone, setGone] = useState<PlantSet | null>(null)
  const [why, setWhy] = useState(false)
  const { sets } = store, title = name.trim()
  const taken = sets.some(s => s.name.toLowerCase() === title.toLowerCase() && (naming === 'new' || s.id !== set?.id))
  const ask = (what: 'new' | 'rename') => { setNaming(what); setName(what === 'rename' ? set?.name ?? '' : ''); setGone(null) }
  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!title || taken) return
    const next = naming === 'rename' && set ? { ...set, name: title } : { id: crypto.randomUUID(), name: title, crops: [], sort: Math.max(0, ...sets.map(s => s.sort)) + 1 }
    const err = await store.saveSet(next)
    onError(err)
    if (err) return
    setNaming(null)
    if (naming === 'new') onFill(next)
  }
  const remove = async (s: PlantSet) => { const err = await store.removeSet(s.id); onError(err); if (!err) { setGone(s); onOpen(null) } }
  /** Keeps a suggested set as one of the garden's own, free to change. */
  const copy = async (s: Suggested) => {
    let called = s.name
    for (let i = 2; sets.some(x => x.name.toLowerCase() === called.toLowerCase()); i++) called = `${s.name} ${i}`
    const next = { id: crypto.randomUUID(), name: called, crops: s.crops, sort: Math.max(0, ...sets.map(x => x.sort)) + 1 }, err = await store.saveSet(next)
    onError(err)
    if (!err) onOpen(next.id)
  }
  const open = set?.id ?? advice?.id
  const tab = (s: PlantSet | null) => <button key={s?.id ?? 'all'} data-set={s?.id} className={`${s?.id === open ? 'on' : ''} ${s && over === s.id ? 'over' : ''}`} aria-pressed={s?.id === open}
    onClick={() => { setNaming(null); setGone(null); onOpen(s?.id ?? null) }}>{s ? s.name : 'All plants'}</button>

  if (filling) return <div className="set-bar filling"><p>Tap the plants for <strong>{filling.name}</strong>.<span className="muted small"> {filling.crops.length} chosen</span></p><button className="btn small primary" onClick={() => onFill(null)}>Done</button></div>
  return <div className="set-bar">
    {naming ? <form onSubmit={save}><input autoFocus maxLength={40} aria-label="Name of the set" placeholder="Spring, salads…" value={name} onChange={e => setName(e.target.value)} />
      <button className="btn small primary" disabled={!title || taken}>Save</button><button type="button" className="btn small" onClick={() => setNaming(null)}>Cancel</button>
      {taken && title && <p className="small warn">You already have a set called {title}.</p>}</form>
      : <div className="set-tabs" role="group" aria-label="Sets of plants">{tab(null)}{sets.map(tab)}<button className="set-new" onClick={() => ask('new')}>+ New set</button>
        <span className="set-label">Suggested</span>{SUGGESTED.map(s => <button key={s.id} className={s.id === open ? 'on' : ''} aria-pressed={s.id === open} onClick={() => { setNaming(null); setGone(null); onOpen(s.id) }}>{s.name}</button>)}</div>}
    {advice && !naming && <div className="set-tools small"><span className="muted">{advice.crops.length} plants for {PLACE.name}</span>
      <button className="link-btn" onClick={() => setWhy(true)}>Why these</button><button className="link-btn" onClick={() => copy(advice)}>Copy to my sets</button></div>}
    {advice && why && <Why s={advice} store={store} onClose={() => setWhy(false)} />}
    {set && !naming && <div className="set-tools small"><span className="muted">{set.crops.length} {set.crops.length === 1 ? 'plant' : 'plants'}</span>
      <button className="link-btn" onClick={() => onFill(set)}>Add or remove</button><button className="link-btn" onClick={() => ask('rename')}>Rename</button><button className="link-btn" onClick={() => remove(set)}>Delete</button></div>}
    {gone && <p className="small" role="status">{gone.name} deleted. <button className="link-btn" onClick={async () => { const err = await store.saveSet(gone); onError(err); if (!err) { onOpen(gone.id); setGone(null) } }}>Undo</button></p>}
  </div>
}

/** What is in a suggested set, when each plant goes in, and what the choice rests on. */
function Why({ s, store, onClose }: { s: Suggested; store: GardenStore; onClose: () => void }) {
  const now = today()
  // Out of the plant list, which sits under the menu bar.
  return createPortal(<Modal title={s.name} onClose={onClose}>
    <p>{s.about}</p>
    <ul className="plain">{s.crops.map(k => { const w = timeFor(s, k, store.settings, now), crop = cropOf(k)
      return <li key={k} className="seed-row"><PlantPic crop={crop} size={44} /><span><strong>{crop.name}</strong> <span className="small muted">{w ? `${crop.from === 'seed' ? 'Sow' : 'Plant'} ${fmt(w.from)} to ${fmt(w.to)}` : 'Needs cover in this zone'}</span><span className="small up-text">{s.notes[k]}</span></span></li> })}</ul>
    <h4>How they were chosen</h4>
    <p className="small">We found no published list for {PLACE.name} itself. This one starts from what small organic market gardens in the region grow outdoors, and leaves out aubergine, pepper and melon, which want more heat than the village gives outdoors. The dates are this app's forecasts for zone {store.settings.zone}. Growers nearby will know better, so check with one before you buy in quantity.</p>
    <ul className="bullets small">{SOURCES.map(x => <li key={x.url}><a href={x.url} target="_blank" rel="noreferrer">{x.label}</a></li>)}</ul>
  </Modal>, document.body)
}
