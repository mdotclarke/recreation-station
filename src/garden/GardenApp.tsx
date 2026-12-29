import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { parse, today } from '../lib/dates'
import { Calendar } from './Calendar'
import { Catalogue, NO_FILTERS, type Filters } from './Catalogue'
import { FORAGE, monthsOf, photosOf, photoUrl, seasonLength } from './forage'
import { Border } from './Drawings'
import { Finds } from './Finds'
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

export type Page = { id: string; label: string; content: ReactNode }
/** One item in the menu, with one page or several that belong together. */
type Group = { label: string; pages: Page[] }

/**
 * Jardin Sauvage: the garden's pages behind a short menu. The open page is in the address, so Back works.
 * What is planted in the beds feeds one forecast (useGardenYear), and every page reads that.
 */
export function GardenApp({ store: saved, canEdit, note, weather, extra = [] }: { store: GardenStore; canEdit: boolean; weather?: Weather; note?: ReactNode; /** Pages the team app adds to Season. */ extra?: Page[] }) {
  const store = useLearning(saved), year = useGardenYear(store)
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [plant, setPlant] = useState<string | null>(null)
  const [wild, setWild] = useState<string | null>(null)
  /** Chosen in the wild guide and waiting for its spot on the map. */
  const [finding, setFinding] = useState<string | null>(null)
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

  const pages: Record<string, Page> = Object.fromEntries(([
    { id: 'calendar', label: 'Calendar', content: <Calendar store={store} year={year} canEdit={canEdit} weather={weather} onPlanting={showBatch} onBeds={() => go('beds')} /> },
    { id: 'beds', label: 'Garden plan', content: <GardenPlanner store={store} year={year} canEdit={canEdit} planting={planting} onPlanting={setPlanting} bedId={bedId} onBed={setBedId} openPlant={openPlant} onOpenPlant={setOpenPlant} onForage={showWild} /> },
    { id: 'plants', label: 'Plants', content: <Catalogue store={store} year={year} canEdit={canEdit} filters={filters} setFilters={setFilters} open={plant} setOpen={setPlant} onPlant={place} onBatch={showBatch} onForage={showWild} /> },
    { id: 'harvest', label: 'Harvest', content: <HarvestYear store={store} year={year} canEdit={canEdit} onBatch={showBatch} onBeds={() => go('beds')} onBrowse={f => { setFilters({ ...NO_FILTERS, ...f }); setPlant(null); go('plants') }} /> },
    { id: 'rotation', label: 'Rotation', content: <RotationPlan store={store} year={year} canEdit={canEdit} onBeds={() => go('beds')} /> },
    { id: 'seeds', label: 'Seeds', content: <SeedsPage store={store} year={year} canEdit={canEdit} onBatch={showBatch} onBeds={() => go('beds')} /> },
    { id: 'forage', label: 'Field guide', content: <Forage open={wild} setOpen={setWild} onCatalogue={showPlant} finds={store.finds} onFinds={() => { setWild(null); go('finds') }} onFind={canEdit ? key => { setWild(null); setFinding(key); go('finds') } : undefined} /> },
    { id: 'finds', label: 'Finds map', content: <Finds store={store} canEdit={canEdit} tiles={!!weather} start={finding} onStarted={() => setFinding(null)} onGuide={showWild} /> },
    ...extra,
  ] satisfies Page[]).map(p => [p.id, p]))
  // Rotation is about which bed each crop moves to. Picking and seeds follow the calendar.
  const menu: Group[] = [
    { label: 'Beds', pages: [pages.beds, pages.rotation] },
    { label: 'Plants', pages: [pages.plants] },
    { label: 'Season', pages: [pages.calendar, pages.harvest, pages.seeds, ...extra.map(e => pages[e.id])] },
    { label: 'Wild', pages: [pages.forage, pages.finds] },
  ]
  const tab = pages[at] ?? pages.beds, group = menu.find(g => g.pages.includes(tab))!
  const link = (p: Page, label: string, on: boolean) => <a key={p.id} href={`#${p.id}`} className={on ? 'on' : ''} aria-current={p === tab ? 'page' : undefined}
    onClick={e => { e.preventDefault(); go(p.id) }}>{label}</a>
  const waiting = store.loading && tab.id !== 'forage'
  return <>
    <header className="wild-head"><h1>Jardin Sauvage</h1><Border /></header>
    <nav className="tabs" aria-label="Garden pages">{menu.map(g => link(g.pages[0], g.label, g === group))}</nav>
    {group.pages.length > 1 && <nav className="subtabs" aria-label={group.label}>{group.pages.map(p => link(p, p.label, p === tab))}</nav>}
    {note}
    {canEdit && group.label !== 'Wild' && <SampleNote store={store} />}
    {waiting ? <section className="card"><div className="empty">Loading the garden…</div></section> : tab.content}
    {tab.id !== 'beds' && tab.id !== 'forage' && tab.id !== 'finds' && <Pictures year={year} onPlanting={showBatch} onWild={showWild} />}
  </>
}

/** Photos of what grows in the beds. Until there is something, wild plants in season stand in. */
function Pictures({ year, onPlanting, onWild }: { year: GardenYear; onPlanting: (b: Batch) => void; onWild: (key: string) => void }) {
  const month = parse(today()).getMonth()
  const mine = year.rows.flatMap(r => { const p = photosOf(r.crop.key)[0]; return p ? [{ key: r.key, name: r.name, photo: p, open: () => onPlanting(r.batches[0]) }] : [] })
  const wild = FORAGE.filter(f => monthsOf(f.season).has(month) && photosOf(f.key).length).sort((a, b) => seasonLength(a) - seasonLength(b))
    .map(f => ({ key: f.key, name: f.name, photo: photosOf(f.key)[0], open: () => onWild(f.key) }))
  const show = (mine.length ? mine : wild).slice(0, 6)
  return show.length > 0 && <section className="plates" aria-label={mine.length ? 'In your beds' : 'In season in the wild'}><h2>{mine.length ? 'In your beds' : 'In season in the wild'}</h2>
    <div>{show.map(f => <button key={f.key} onClick={f.open}><img src={photoUrl(f.photo)} alt="" loading="lazy" /><span>{f.name}</span></button>)}</div></section>
}
