import { useState } from 'react'
import { Modal } from '../components/ui'
import { fmt, MONTHS } from '../lib/dates'
import { goodFor } from './companions'
import { OTHER, type Crop } from './crops'
import { nextWindow } from './forecast'
import { PlantPic } from './PlantPic'
import { CROPS } from './plants'
import type { GardenStore } from './types'
import type { GardenYear } from './year'

/** Choose what to plant. What suits the bed comes first, then saved plants and ones that fill thin months. */
export function CropPicker({ store, year, title, bed = [], onPick, onClose }: { store: GardenStore; year: GardenYear; title: string; bed?: string[]; onPick: (key: string) => void; onClose: () => void }) {
  const [find, setFind] = useState('')
  const q = find.trim().toLowerCase()
  const beds = CROPS.filter(c => !c.noBed)
  const run = year.runs.find(r => !r.later && r.plants.length)
  const saved = beds.filter(c => store.picks.includes(c.key))
  const mates = goodFor(bed, Number.parseInt(store.settings.zone)).slice(0, 6).map(p => p.crop)
  const when = (c: Crop) => { const w = nextWindow(c, c.from, null, store.settings, year.now); return w ? `${fmt(w.from)} to ${fmt(w.to)}` : 'Under cover' }
  const grid = (list: Crop[]) => <div className="crop-pick">{list.map(c => <button key={c.key} onClick={() => onPick(c.key)}><PlantPic crop={c} size={58} /><span>{c.name}</span>{c !== OTHER && <small>{when(c)}</small>}</button>)}</div>
  return <Modal title={title} onClose={onClose}>
    <input className="search" type="search" placeholder="Find a plant" aria-label="Find a plant" value={find} onChange={e => setFind(e.target.value)} />
    <p className="muted small">Dates show when each one can go outside in zone {store.settings.zone}.</p>
    {q ? grid([...beds.filter(c => `${c.name} ${c.fr} ${c.latin}`.toLowerCase().includes(q)), OTHER]) : <>
      {mates.length > 0 && <><h4>Good beside what's in this bed</h4>{grid(mates)}</>}
      {saved.length > 0 && <><h4>Your saved plants</h4>{grid(saved)}</>}
      {run && <><h4>For thin months: {run.slots.map(i => MONTHS[year.months[i]]).join(', ')}</h4>{grid(run.plants)}</>}
      <h4>Everything</h4>{grid([...beds, OTHER])}</>}
  </Modal>
}
