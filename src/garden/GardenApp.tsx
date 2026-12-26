import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { parse, today } from '../lib/dates'
import { Calendar } from './Calendar'
import { Catalogue, NO_FILTERS, type Filters } from './Catalogue'
import { FORAGE, monthsOf, photosOf, photoUrl, seasonLength } from './forage'
import { Forage } from './ForagePage'
import { GardenPlanner } from './GardenPlanner'
import { HarvestYear } from './HarvestYear'
import { learn } from './log'
import { RotationPlan } from './RotationPlan'
import { SeedsPage } from './Seeds'
import type { GardenStore } from './types'
import { SampleNote } from './SampleNote'
import type { Weather } from './weather'
import { useGardenYear, type Batch, type GardenYear } from './year'

/** The same garden, with every forecast corrected by the harvests logged so far. */
export function useLearning(store: GardenStore): GardenStore {
  const { log, plants, settings } = store
  const learned = useMemo(() => learn(log, plants, settings), [log, plants, settings])
  const better = useMemo(() => ({ ...settings, learned }), [settings, learned])
  return { ...store, settings: better }
}

export type Tab = { id: string; label: string; content: ReactNode }

/**
 * Jardin Sauvage: the garden's pages behind one set of tabs. The open tab is in the address, so Back works.
 * What is planted in the beds feeds one forecast (useGardenYear), and every page reads that.
 */
export function GardenApp({ store: saved, canEdit, note, weather, extra = [] }: { store: GardenStore; canEdit: boolean; weather?: Weather; note?: ReactNode; extra?: Tab[] }) {
  const store = useLearning(saved), year = useGardenYear(store)
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [plant, setPlant] = useState<string | null>(null)
  const [wild, setWild] = useState<string | null>(null)
  /** Chosen on another page and waiting for its place in a bed. */
  const [planting, setPlanting] = useState<string | null>(null)
  const [bedId, setBedId] = useState<string | null>(null)
  const [openPlant, setOpenPlant] = useState<string | null>(null)
  const hash = () => window.location.hash.slice(1)
  const [at, setAt] = useState(hash)
  useEffect(() => {
    const on = () => setAt(hash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const go = (id: string) => { window.location.hash = id; setAt(id); window.scrollTo({ top: 0 }) }
  const showPlant = (key: string) => { setWild(null); setPlant(key); go('plants') }
  const showWild = (key: string) => { setPlant(null); setWild(key); go('forage') }
  const place = (key: string) => { setPlant(null); setOpenPlant(null); setPlanting(key); go('beds') }
  const showBatch = (b: Batch) => { setPlant(null); setPlanting(null); setBedId(b.first.bed_id); setOpenPlant(b.first.id); go('beds') }

  const tabs: Tab[] = [
    { id: 'calendar', label: 'Calendar', content: <Calendar store={store} year={year} canEdit={canEdit} weather={weather} onPlanting={showBatch} onBeds={() => go('beds')} /> },
    { id: 'beds', label: 'Beds', content: <GardenPlanner store={store} year={year} canEdit={canEdit} planting={planting} onPlanting={setPlanting} bedId={bedId} onBed={setBedId} openPlant={openPlant} onOpenPlant={setOpenPlant} onForage={showWild} /> },
    { id: 'plants', label: 'Plants', content: <Catalogue store={store} year={year} canEdit={canEdit} filters={filters} setFilters={setFilters} open={plant} setOpen={setPlant} onPlant={place} onBatch={showBatch} onForage={showWild} /> },
    { id: 'harvest', label: 'Harvest', content: <HarvestYear store={store} year={year} canEdit={canEdit} onBatch={showBatch} onBeds={() => go('beds')} onBrowse={f => { setFilters({ ...NO_FILTERS, ...f }); setPlant(null); go('plants') }} /> },
    { id: 'rotation', label: 'Rotation', content: <RotationPlan store={store} year={year} canEdit={canEdit} onBeds={() => go('beds')} /> },
    { id: 'seeds', label: 'Seeds', content: <SeedsPage store={store} year={year} canEdit={canEdit} onBatch={showBatch} onBeds={() => go('beds')} /> },
    { id: 'forage', label: 'Wild', content: <Forage open={wild} setOpen={setWild} onCatalogue={showPlant} /> },
    ...extra,
  ]
  const tab = tabs.find(t => t.id === at) ?? tabs[0]
  const waiting = store.loading && tab.id !== 'forage'
  return <>
    <header className="wild-head"><h1>Jardin Sauvage</h1><Pictures year={year} onPlanting={showBatch} onWild={showWild} /></header>
    <nav className="tabs" aria-label="Garden pages">{tabs.map(t =>
      <a key={t.id} href={`#${t.id}`} className={t === tab ? 'on' : ''} aria-current={t === tab ? 'page' : undefined}
        onClick={e => { e.preventDefault(); go(t.id) }}>{t.label}</a>)}</nav>
    {note}
    {canEdit && <SampleNote store={store} />}
    {waiting ? <section className="card"><div className="empty">Loading the garden…</div></section> : tab.content}
    <Meadow />
  </>
}

/** Photos of what grows in the beds. Until there is something, wild plants in season stand in. */
function Pictures({ year, onPlanting, onWild }: { year: GardenYear; onPlanting: (b: Batch) => void; onWild: (key: string) => void }) {
  const month = parse(today()).getMonth()
  const mine = year.rows.flatMap(r => { const p = photosOf(r.crop.key)[0]; return p ? [{ key: r.key, name: r.name, photo: p, open: () => onPlanting(r.batches[0]) }] : [] })
  const wild = FORAGE.filter(f => monthsOf(f.season).has(month) && photosOf(f.key).length).sort((a, b) => seasonLength(a) - seasonLength(b))
    .map(f => ({ key: f.key, name: `${f.name}, in season now`, photo: photosOf(f.key)[0], open: () => onWild(f.key) }))
  return <div className="in-season" aria-label={mine.length ? 'In your beds' : 'In season in the wild'}>{(mine.length ? mine : wild).slice(0, 6).map(f =>
    <button key={f.key} onClick={f.open} aria-label={f.name} title={f.name}><img src={photoUrl(f.photo)} alt="" /></button>)}</div>
}

/** The meadow at the foot of every page: fennel, poppy, wild garlic, nettle and a parasol mushroom. */
function Meadow() {
  return <div className="meadow"><svg viewBox="0 0 320 90" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
    <ellipse cx="160" cy="118" rx="900" ry="54" fill="#d4eab5" />
    <g fill="none" stroke="#6fa552" strokeWidth="2" strokeLinecap="round">
      <path d="M46 78V26M46 40l-10-10M46 40l10-10M46 30l-5-9M46 30l5-9" /><path d="M104 76c0-14-3-22-3-34M150 74c1-10 4-16 4-24M214 74V36M278 66c0-12 3-20 2-32" />
      <path d="M214 66c-8 0-12-4-14-9 7 0 12 3 14 9zM214 66c8 0 12-4 14-9-7 0-12 3-14 9zM214 53c-7 0-10-3-12-8 6 0 10 3 12 8zM214 53c7 0 10-3 12-8-6 0-10 3-12 8z" fill="#8cc06a" />
    </g>
    <g fill="#f5c43c"><circle cx="35" cy="28" r="3.4" /><circle cx="57" cy="28" r="3.4" /><circle cx="41" cy="19" r="3.4" /><circle cx="51" cy="19" r="3.4" /><circle cx="46" cy="24" r="3.4" /></g>
    <path d="M88 38c0-12 26-12 26 0 0 9-8 11-13 11s-13-2-13-11z" fill="#ea5a3c" /><circle cx="101" cy="40" r="3.4" fill="#2a2a24" />
    <g fill="#ffffff" stroke="#d9dccb" strokeWidth=".8">{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="154" cy="42" rx="3" ry="7" transform={`rotate(${a} 154 48)`} />)}</g><circle cx="154" cy="48" r="2.6" fill="#f5c43c" />
    <path d="M250 70c1-10 1-18 0-26" stroke="#f1e3c8" strokeWidth="5" strokeLinecap="round" /><path d="M230 46c2-18 38-18 40 0-12 4-28 4-40 0z" fill="#c4915f" /><path d="M244 54h12" stroke="#f1e3c8" strokeWidth="3" strokeLinecap="round" />
    <g fill="#9a7fd4"><circle cx="280" cy="32" r="3" /><circle cx="276" cy="38" r="3" /><circle cx="284" cy="39" r="3" /><circle cx="277" cy="45" r="3" /><circle cx="283" cy="47" r="3" /></g>
  </svg></div>
}
