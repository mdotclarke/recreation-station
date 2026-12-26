import { useEffect, useState, type ReactNode } from 'react'
import { Catalogue, NO_FILTERS, type Filters } from './Catalogue'
import { Forage } from './Forage'
import { GardenPlanner } from './GardenPlanner'
import { HarvestYear } from './HarvestYear'
import type { GardenStore } from './types'

export type Tab = { id: string; label: string; content: ReactNode }

/** Jardin Sauvage: the garden's pages behind one set of tabs. The open tab is in the address, so Back works. */
export function GardenApp({ store, canEdit, note, extra = [] }: { store: GardenStore; canEdit: boolean; note?: ReactNode; extra?: Tab[] }) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [plant, setPlant] = useState<string | null>(null)
  const [wild, setWild] = useState<string | null>(null)
  /** Chosen in the catalogue and waiting for squares in a bed. */
  const [planting, setPlanting] = useState<string | null>(null)
  const hash = () => window.location.hash.slice(1)
  const [at, setAt] = useState(hash)
  useEffect(() => {
    const on = () => setAt(hash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const go = (id: string) => { window.location.hash = id; setAt(id); window.scrollTo({ top: 0 }) }
  const showPlant = (key: string) => { setWild(null); setPlant(key); go('plants') }

  const tabs: Tab[] = [
    { id: 'beds', label: 'Beds', content: <GardenPlanner store={store} canEdit={canEdit} planting={planting} onPlanting={setPlanting} /> },
    { id: 'plants', label: 'Plants', content: <Catalogue store={store} canEdit={canEdit} filters={filters} setFilters={setFilters} open={plant} setOpen={setPlant}
      onPlant={key => { setPlant(null); setPlanting(key); go('beds') }} onForage={key => { setPlant(null); setWild(key); go('forage') }} /> },
    { id: 'harvest', label: 'Harvest', content: <HarvestYear store={store} onCatalogue={showPlant} onBrowse={f => { setFilters({ ...NO_FILTERS, ...f }); setPlant(null); go('plants') }} /> },
    { id: 'forage', label: 'Forage', content: <Forage open={wild} setOpen={setWild} onCatalogue={showPlant} /> },
    ...extra,
  ]
  const tab = tabs.find(t => t.id === at) ?? tabs[0]
  const waiting = store.loading && tab.id !== 'forage'
  return <>
    <header className="wild-head">
      <div><h1>Jardin Sauvage</h1></div>
      <Meadow />
    </header>
    <nav className="tabs" aria-label="Garden pages">{tabs.map(t =>
      <a key={t.id} href={`#${t.id}`} className={t === tab ? 'on' : ''} aria-current={t === tab ? 'page' : undefined}
        onClick={e => { e.preventDefault(); go(t.id) }}>{t.label}</a>)}</nav>
    {note}
    {waiting ? <section className="card"><div className="empty">Loading the garden…</div></section> : tab.content}
  </>
}

/** A strip of the plants in the guide: fennel, poppy, wild garlic, nettle and a parasol mushroom. */
function Meadow() {
  return <svg className="meadow" viewBox="0 0 320 90" aria-hidden="true" preserveAspectRatio="xMaxYMax slice">
    <path d="M0 90c30-16 70-22 120-21s130 3 200-13v34z" fill="#3d5f45" />
    <g fill="none" stroke="#a9c08a" strokeWidth="2" strokeLinecap="round">
      <path d="M46 78V26M46 40l-10-10M46 40l10-10M46 30l-5-9M46 30l5-9" /><path d="M104 76c0-14-3-22-3-34M150 74c1-10 4-16 4-24M214 74V36M278 66c0-12 3-20 2-32" />
      <path d="M214 66c-8 0-12-4-14-9 7 0 12 3 14 9zM214 66c8 0 12-4 14-9-7 0-12 3-14 9zM214 53c-7 0-10-3-12-8 6 0 10 3 12 8zM214 53c7 0 10-3 12-8-6 0-10 3-12 8z" fill="#7fa06a" />
    </g>
    <g fill="#d9b64a"><circle cx="35" cy="28" r="3.4" /><circle cx="57" cy="28" r="3.4" /><circle cx="41" cy="19" r="3.4" /><circle cx="51" cy="19" r="3.4" /><circle cx="46" cy="24" r="3.4" /></g>
    <path d="M88 38c0-12 26-12 26 0 0 9-8 11-13 11s-13-2-13-11z" fill="#c9572f" /><circle cx="101" cy="40" r="3.4" fill="#2a2a24" />
    <g fill="#f8f2e4">{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="154" cy="42" rx="3" ry="7" transform={`rotate(${a} 154 48)`} />)}</g><circle cx="154" cy="48" r="2.6" fill="#d9b64a" />
    <path d="M250 70c1-10 1-18 0-26" stroke="#e8dcc4" strokeWidth="5" strokeLinecap="round" /><path d="M230 46c2-18 38-18 40 0-12 4-28 4-40 0z" fill="#b98b62" /><path d="M244 54h12" stroke="#e8dcc4" strokeWidth="3" strokeLinecap="round" />
    <g fill="#8f7cc0"><circle cx="280" cy="32" r="3" /><circle cx="276" cy="38" r="3" /><circle cx="284" cy="39" r="3" /><circle cx="277" cy="45" r="3" /><circle cx="283" cy="47" r="3" /></g>
  </svg>
}
