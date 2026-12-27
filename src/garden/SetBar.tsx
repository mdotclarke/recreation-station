import { useState, type FormEvent } from 'react'
import type { GardenStore, PlantSet } from './types'

/** The sets above the plant list: open one, make one, and change the open one. */
export function SetBar({ store, set, filling, over, onOpen, onFill, onError }: {
  store: GardenStore; set: PlantSet | null; filling: PlantSet | null
  /** The set a plant is being held over. */
  over: string | null
  onOpen: (id: string | null) => void; onFill: (s: PlantSet | null) => void; onError: (e: string | null) => void
}) {
  const [naming, setNaming] = useState<'new' | 'rename' | null>(null), [name, setName] = useState('')
  const [gone, setGone] = useState<PlantSet | null>(null)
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
  const tab = (s: PlantSet | null) => <button key={s?.id ?? 'all'} data-set={s?.id} className={`${s?.id === set?.id ? 'on' : ''} ${s && over === s.id ? 'over' : ''}`} aria-pressed={s?.id === set?.id}
    onClick={() => { setNaming(null); setGone(null); onOpen(s?.id ?? null) }}>{s ? s.name : 'All plants'}</button>

  if (filling) return <div className="set-bar filling"><p>Tap the plants for <strong>{filling.name}</strong>.<span className="muted small"> {filling.crops.length} chosen</span></p><button className="btn small primary" onClick={() => onFill(null)}>Done</button></div>
  return <div className={`set-bar ${sets.length ? '' : 'none'}`}>
    {naming ? <form onSubmit={save}><input autoFocus maxLength={40} aria-label="Name of the set" placeholder="Spring, salads…" value={name} onChange={e => setName(e.target.value)} />
      <button className="btn small primary" disabled={!title || taken}>Save</button><button type="button" className="btn small" onClick={() => setNaming(null)}>Cancel</button>
      {taken && title && <p className="small warn">You already have a set called {title}.</p>}</form>
      : <div className="set-tabs" role="group" aria-label="Sets of plants">{sets.length > 0 && <>{tab(null)}{sets.map(tab)}</>}<button className="set-new" onClick={() => ask('new')}>+ New set</button></div>}
    {set && !naming && <div className="set-tools small"><span className="muted">{set.crops.length} {set.crops.length === 1 ? 'plant' : 'plants'}</span>
      <button className="link-btn" onClick={() => onFill(set)}>Add or remove</button><button className="link-btn" onClick={() => ask('rename')}>Rename</button><button className="link-btn" onClick={() => remove(set)}>Delete</button></div>}
    {gone && <p className="small" role="status">{gone.name} deleted. <button className="link-btn" onClick={async () => { const err = await store.saveSet(gone); onError(err); if (!err) { onOpen(gone.id); setGone(null) } }}>Undo</button></p>}
  </div>
}
