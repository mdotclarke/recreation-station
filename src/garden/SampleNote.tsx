import { useState } from 'react'
import type { GardenStore } from './types'

/** Says that the opening garden is made up, and clears it away in one tap. */
export function SampleNote({ store }: { store: GardenStore }) {
  const [sure, setSure] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const beds = store.beds.filter(b => b.id.startsWith('sample-')), plants = store.plants.filter(p => p.id.startsWith('sample-'))
  if (!plants.length) return null
  const run = async (r: Promise<string | null>) => setError(await r)
  // Beds that hold plants of your own stay.
  const empty = beds.filter(b => !store.plants.some(p => p.bed_id === b.id && !p.id.startsWith('sample-')))
  // Ticks and harvests of the samples go with them.
  const clearPlants = async () => {
    const log = store.log.filter(e => e.plant_ids.length && e.plant_ids.every(id => id.startsWith('sample-'))).map(e => e.id)
    return (log.length ? await store.removeLog(log) : null) ?? store.removePlants(plants.map(p => p.id))
  }
  const clearAll = async () => await clearPlants() ?? await store.arrangeBeds([], empty.map(b => b.id))
  return <div className="notice sample-note"><span><strong>This garden still has made-up sample plants.</strong> Clear them, and every page shows only what you plant.</span>
    {sure ? <div className="row-gap"><button className="btn small primary" onClick={() => run(clearPlants())}>Clear the plants, keep the beds</button>
      <button className="btn small" onClick={() => run(clearAll())}>Clear plants and beds</button><button className="btn small ghost" onClick={() => setSure(false)}>Cancel</button></div>
      : <button className="btn small primary" onClick={() => setSure(true)}>Clear the samples</button>}
    {error && <p className="form-error" role="alert">{error}</p>}</div>
}
