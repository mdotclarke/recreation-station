import { useMemo, useState } from 'react'
import { Modal } from '../components/ui'
import { fmt, MONTHS, today } from '../lib/dates'
import { lasting, type Crop, type Info } from './crops'
import { photosOf, photoUrl } from './forage'
import { harvestMonths, nextWindow } from './forecast'
import { Dishes } from './menu/Dishes'
import { MonthStrip } from './MonthStrip'
import { Neighbours } from './Neighbours'
import { PlantPic } from './PlantPic'
import { CROPS, wildOf } from './plants'
import type { GardenStore } from './types'
import { ENOUGH, type Batch, type GardenYear } from './year'

export type Filters = { find: string; from: 'all' | 'grown' | 'wild'; type: '' | Info['type']; month: string; light: '' | Info['light']; dry: boolean; pollinators: boolean; lasting: boolean; quick: boolean; saved: boolean; planted: boolean }
export const NO_FILTERS: Filters = { find: '', from: 'all', type: '', month: '', light: '', dry: false, pollinators: false, lasting: false, quick: false, saved: false, planted: false }

export const TYPES: Record<Info['type'], string> = { vegetable: 'Vegetables', salad: 'Salads', herb: 'Herbs', fruit: 'Fruit', nut: 'Nuts', flower: 'Edible flowers' }
const LIGHT = { sun: 'Full sun', part: 'Sun or part shade', shade: 'Copes with shade' }
const LIFE = { annual: 'One season', perennial: 'Comes back every year', shrub: 'Shrub', tree: 'Tree' }
const isQuick = (c: Crop) => !lasting(c) && c.days[1] <= 60
/** Plants for shade also grow in part shade, and so on down. */
const suits = (c: Crop, light: Info['light']) => light === 'sun' ? c.light !== 'shade' : light === 'part' ? c.light !== 'sun' : c.light === 'shade'

export function Catalogue({ store, year, onBatch, canEdit, filters: f, setFilters, open, setOpen, onPlant, onForage, onDish }: {
  onDish: (id: string) => void; store: GardenStore; year: GardenYear; onBatch: (b: Batch) => void; canEdit: boolean; filters: Filters; setFilters: (f: Filters) => void
  open: string | null; setOpen: (key: string | null) => void; onPlant: (key: string) => void; onForage: (key: string) => void
}) {
  const { settings, picks } = store
  const [error, setError] = useState<string | null>(null)
  const months = useMemo(() => new Map(CROPS.map(c => [c.key, harvestMonths(c, settings)])), [settings])
  const inBeds = new Map(year.rows.map(r => [r.key, r]))
  const thin = new Set(year.counts.flatMap((n, i) => n < ENOUGH ? [year.months[i]] : []))
  const bedNames = (key: string) => [...new Set(inBeds.get(key)?.batches.map(b => store.beds.find(x => x.id === b.first.bed_id)?.name))].join(', ')
  const set = (p: Partial<Filters>) => setFilters({ ...f, ...p })
  const q = f.find.trim().toLowerCase()
  const list = CROPS.filter(c => (!q || `${c.name} ${c.fr} ${c.latin} ${c.family}`.toLowerCase().includes(q))
    && (f.from === 'all' || (f.from === 'wild') === !!wildOf(c.key)) && (!f.type || c.type === f.type)
    && (!f.month || months.get(c.key)!.has(Number(f.month))) && (!f.light || suits(c, f.light))
    && (!f.dry || c.dry) && (!f.pollinators || c.pollinators) && (!f.lasting || lasting(c)) && (!f.quick || isQuick(c)) && (!f.saved || picks.includes(c.key)) && (!f.planted || inBeds.has(c.key)))
  const toggle = async (key: string) => setError(await store.setPick(key, !picks.includes(key)))
  const chip = (k: 'dry' | 'pollinators' | 'lasting' | 'quick' | 'saved' | 'planted', label: string) =>
    <button className={`toggle ${f[k] ? 'on' : ''}`} aria-pressed={f[k]} onClick={() => set({ [k]: !f[k] })}>{label}</button>
  const crop = open ? CROPS.find(c => c.key === open) : undefined
  const active = JSON.stringify(f) !== JSON.stringify(NO_FILTERS)

  return <>
    <section className="card">
      <div className="card-head"><h2>Plants</h2>
        <div className="seg" role="group" aria-label="Wild or cultivated">{([['all', 'All'], ['grown', 'Cultivated'], ['wild', 'Wild']] as const).map(([k, l]) =>
          <button key={k} className={f.from === k ? 'on' : ''} aria-pressed={f.from === k} onClick={() => set({ from: k })}>{l}</button>)}</div></div>
      <div className="filters">
        <label className="field"><span>Find by name</span><input type="search" value={f.find} onChange={e => set({ find: e.target.value })} placeholder="English, French or Latin" /></label>
        <label className="field"><span>Kind</span><select value={f.type} onChange={e => set({ type: e.target.value as Filters['type'] })}><option value="">Any</option>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="field"><span>Harvest in</span><select value={f.month} onChange={e => set({ month: e.target.value })}><option value="">Any month</option>{MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}</select></label>
        <label className="field"><span>Light you have</span><select value={f.light} onChange={e => set({ light: e.target.value as Filters['light'] })}><option value="">Any</option><option value="sun">Full sun</option><option value="part">Part shade</option><option value="shade">Shade</option></select></label>
      </div>
      <div className="toggles">{chip('dry', 'Handles drought')}{chip('pollinators', 'Feeds bees')}{chip('lasting', 'Comes back every year')}{chip('quick', 'Ready in 60 days')}{chip('saved', `Saved (${picks.length})`)}{chip('planted', `In my beds (${inBeds.size})`)}</div>
      <p className="muted small">{list.length} of {CROPS.length} plants. Harvest months are for zone {settings.zone}. {active && <button className="link-btn" onClick={() => setFilters(NO_FILTERS)}>Clear filters</button>}</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="plant-grid">{list.map(c => {
        const photo = photosOf(c.key)[0], saved = picks.includes(c.key)
        return <div key={c.key} className="plant-card">
          <button className="plant-open" onClick={() => setOpen(c.key)}>
            {photo ? <img src={photoUrl(photo)} alt="" loading="lazy" /> : <span className="plant-icon"><PlantPic crop={c} size={60} /></span>}
            <span><strong>{c.name}</strong><span className="muted small">{c.fr}</span><MonthStrip months={months.get(c.key)!} small />
              {inBeds.has(c.key) ? <span className="tag green">{bedNames(c.key)}</span> : year.rows.length > 0 && !c.noBed && [...months.get(c.key)!].filter(m => thin.has(m)).length >= 3 && <span className="tag gold">Fills thin months</span>}</span></button>
          {canEdit && <button className={`save ${saved ? 'on' : ''}`} aria-pressed={saved} aria-label={`Save ${c.name}`} onClick={() => toggle(c.key)}>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-5-6 5z" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg></button>}
        </div>
      })}</div>
      {!list.length && <div className="empty">No plant matches all of that. Try removing a filter.</div>}
    </section>
    {crop && <PlantSheet batches={inBeds.get(crop.key)?.batches ?? []} onBatch={onBatch} onPair={setOpen} crop={crop} months={months.get(crop.key)!} store={store} canEdit={canEdit} onClose={() => setOpen(null)} onSave={() => toggle(crop.key)} onPlant={() => onPlant(crop.key)} onForage={() => onForage(crop.key)} onDish={onDish} />}
  </>
}

/** Everything about one plant, before it is planted. */
export function PlantSheet({ batches, onBatch, onPair, crop, months, store, canEdit, onClose, onSave, onPlant, onForage, onDish }: {
  onDish: (id: string) => void; batches: Batch[]; onBatch: (b: Batch) => void; onPair: (key: string) => void
  crop: Crop; months: Set<number>; store: GardenStore; canEdit: boolean; onClose: () => void; onSave: () => void; onPlant: () => void; onForage: () => void
}) {
  const [error, setError] = useState<string | null>(null)
  const saved = store.picks.includes(crop.key), wild = wildOf(crop.key), photo = photosOf(crop.key)[0]
  const w = nextWindow(crop, crop.from, null, store.settings, today())
  const cold = crop.hardy && Number.parseInt(store.settings.zone) < crop.hardy
  const rows: [string, string][] = [
    ['You eat', crop.parts!], ['Light', LIGHT[crop.light!]], ['Life', LIFE[crop.life!]],
    ['Goes in', w ? `${crop.from === 'seed' ? 'Sow' : 'Plant'} ${fmt(w.from)} to ${fmt(w.to)}` : 'Needs cover in this zone'],
    ['First harvest', crop.wait ? `After ${crop.wait === 1 ? 'a year' : `${crop.wait} years`}` : lasting(crop) ? 'The next season' : `${crop.days[0]} to ${crop.days[1]} days in good weather`],
    ['Room', `${crop.spacing >= 100 ? `${crop.spacing / 100} m` : `${crop.spacing} cm`} apart`],
    ['Water', crop.water], ['Family', crop.family],
    ...(crop.stores ? [['Keeps', `About ${crop.stores} months`] as [string, string]] : []),
  ]
  return (
    <Modal title={crop.name} onClose={onClose} footer={canEdit ? <><button className="btn" onClick={onSave}>{saved ? 'Remove from saved' : 'Save for later'}</button><span style={{ flex: 1 }} />
      {!crop.noBed && <button className="btn primary" onClick={onPlant}>Plant in a bed</button>}</> : undefined}>
      <div className="crop-head">{photo ? <img className="thumb" src={photoUrl(photo)} alt={crop.name} /> : <PlantPic crop={crop} size={96} />}
        <div><strong>{crop.fr}</strong><div className="muted small"><i>{crop.latin}</i></div>{photo && <a className="small" href={`https://www.inaturalist.org/photos/${photo.id}`} target="_blank" rel="noreferrer">Photo: {photo.by}, {photo.licence}</a>}</div></div>
      {batches.length > 0 && <div className="in-beds">{batches.map(b => <button key={b.id} className="up-row" onClick={() => onBatch(b)}><span><strong>In {store.beds.find(x => x.id === b.first.bed_id)?.name}</strong><span className="muted small up-text">Planted {fmt(b.first.planted_on, { day: 'numeric', month: 'short', year: 'numeric' })}</span></span>
        <span className="stage">{b.forecast.from ? `Harvest from ${fmt(b.forecast.from)}` : 'Won\'t ripen'}</span></button>)}</div>}
      <h4>Harvest in zone {store.settings.zone}</h4>
      <MonthStrip months={months} />
      {crop.noBed && <p className="notice small">Too big or too particular for a bed. {crop.life === 'tree' || crop.life === 'shrub' ? 'Give it a place of its own in the ground.' : 'Look for it in the wild instead.'}</p>}
      {cold && <p className="small warn">Winters in zone {store.settings.zone} can kill it. It is hardy to zone {crop.hardy}.</p>}
      <dl className="details plant-facts">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <p className="small"><strong>Ready when:</strong> {crop.ready}</p>
      {crop.caution && <p className="notice small">{crop.caution}</p>}
      {(crop.dry || crop.pollinators) && <p className="small">{[crop.dry && 'Handles drought once settled.', crop.pollinators && 'Its flowers feed bees and other pollinators.'].filter(Boolean).join(' ')}</p>}
      {canEdit && !crop.noBed && store.sets.length > 0 && <><h4>Your sets</h4><div className="toggles">{store.sets.map(s => { const on = s.crops.includes(crop.key)
        return <button key={s.id} className={`toggle ${on ? 'on' : ''}`} aria-pressed={on} onClick={async () => setError(await store.saveSet({ ...s, crops: on ? s.crops.filter(k => k !== crop.key) : [...s.crops, crop.key] }))}>{on ? '✓ ' : ''}{s.name}</button> })}</div>
        {error && <p className="form-error" role="alert">{error}</p>}</>}
      <Dishes crop={crop.key} store={store} onDish={onDish} />
      <Neighbours crop={crop} onPick={onPair} />
      {wild && <p className="small"><button className="link-btn" onClick={onForage}>How to recognise it in the wild</button></p>}
    </Modal>
  )
}
