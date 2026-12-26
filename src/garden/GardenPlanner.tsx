import { useMemo, useState } from 'react'
import type { Bed } from '../lib/types'
import { fmt, today } from '../lib/dates'
import { lasting } from './crops'
import { cropOf } from './plants'
import { CropIcon } from './CropIcon'
import { forecast, nextFeed, type Forecast } from './forecast'
import { BedGrid } from './BedGrid'
import { BedEditor, SettingsEditor } from './editors'
import { GardenPlan } from './GardenPlan'
import { isMeasured, type GardenSettings, type GardenStore, type Plant } from './types'

export const plantName = (p: { crop: string; variety: string | null }) =>
  p.crop === 'other' ? p.variety || 'Other plant' : cropOf(p.crop).name

/** Plants of one kind that went into one bed on the same day: they share a forecast and feeds. */
export type Batch = { id: string; plants: Plant[]; first: Plant; forecast: Forecast }
export function batchesOf(plants: Plant[], settings: GardenSettings): Batch[] {
  const groups = new Map<string, Plant[]>()
  for (const p of plants) {
    if (p.finished_on) continue
    const k = [p.bed_id, p.crop, p.variety, p.planted_on, p.method, p.packet_days].join('|')
    groups.set(k, [...groups.get(k) ?? [], p])
  }
  return [...groups].map(([id, list]) => ({ id, plants: list, first: list[0], forecast: forecast(list[0], settings) }))
}

export function GardenPlanner({ store, canEdit, planting = null, onPlanting }: {
  store: GardenStore; canEdit: boolean
  /** A crop chosen in the catalogue, waiting for squares. */
  planting?: string | null; onPlanting?: (key: string | null) => void
}) {
  const [bedId, setBedId] = useState<string | null>(null)
  const [editBed, setEditBed] = useState<Bed | 'new' | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [openPlant, setOpenPlant] = useState<string | null>(null)
  const { beds, plants, settings } = store
  const measured = beds.filter(isMeasured)
  const unmeasured = beds.filter(b => !isMeasured(b))
  const bed = measured.find(b => b.id === bedId) ?? measured[0]
  const batches = useMemo(() => batchesOf(plants, settings), [plants, settings])
  const pick = (id: string) => { setBedId(id); setOpenPlant(null) }

  if (store.loading) return <section className="card"><div className="empty">Loading the garden…</div></section>
  if (store.error) return <section className="card"><h3>Bed planner</h3>
    <p className="muted">The planner's tables aren't in the database yet. Run <code>supabase/garden-planner.sql</code> (see SETUP.md), then reload.</p>
    <p className="muted small">{store.error}</p></section>

  return <>
    {planting && <div className="notice planting"><CropIcon crop={cropOf(planting)} size={30} /><span>{bed ? <>Tap squares in a bed for <strong>{cropOf(planting).name.toLowerCase()}</strong>, then Plant.</> : 'Add a bed first, then choose its squares.'}</span>
      <button className="btn small" onClick={() => onPlanting?.(null)}>Cancel</button></div>}
    <section className="card">
      <div className="card-head"><h3>Garden plan</h3>
        <div className="row-gap">
          <button className="btn small" onClick={() => setSettingsOpen(true)}>Zone {settings.zone}</button>
          {canEdit && <button className="btn small primary" onClick={() => setEditBed('new')}>+ Bed</button>}
        </div></div>
      {measured.length
        ? <GardenPlan beds={measured} plants={plants} selected={bed?.id} onSelect={pick} canEdit={canEdit} onMove={store.updateBed} />
        : <div className="empty">No beds drawn yet. Add a bed with its length and width to start planting.</div>}
      {unmeasured.length > 0 && <p className="small muted unmeasured">Not measured yet: {unmeasured.map(b =>
        canEdit ? <button key={b.id} className="btn small" onClick={() => setEditBed(b)}>{b.name}</button> : <span key={b.id}> {b.name}</span>)}</p>}
    </section>

    {bed && <BedGrid key={bed.id} bed={bed} store={store} canEdit={canEdit} onEditBed={() => setEditBed(bed)}
      batches={batches.filter(b => b.first.bed_id === bed.id)} openId={openPlant} onOpen={setOpenPlant} crop={planting} onPlanted={() => onPlanting?.(null)} />}

    <Upcoming batches={batches} beds={beds} onOpen={b => { setBedId(b.first.bed_id); setOpenPlant(b.first.id) }} />

    {editBed && <BedEditor bed={editBed === 'new' ? null : editBed} store={store} onClose={() => setEditBed(null)} onSaved={id => id && pick(id)} />}
    {settingsOpen && <SettingsEditor store={store} canEdit={canEdit} onClose={() => setSettingsOpen(false)} />}
  </>
}

function Upcoming({ batches, beds, onOpen }: { batches: Batch[]; beds: Bed[]; onOpen: (b: Batch) => void }) {
  const now = today()
  const events = batches.flatMap(b => {
    const { forecast: f, first: p } = b
    const out: { date: string; kind: string; text: string; batch: Batch }[] = []
    if (p.planted_on >= now) out.push({ date: p.planted_on, kind: 'Plant', text: p.method === 'seed' ? 'Sow' : lasting(cropOf(p.crop)) ? 'Plant' : 'Plant out', batch: b })
    for (const feed of f.feeds) {
      const date = nextFeed(feed, f.pickingEnds, now)
      if (date) out.push({ date, kind: 'Feed', text: feed.what, batch: b })
    }
    if (f.from && f.from >= now) out.push({ date: f.from, kind: 'Harvest', text: 'Ready from about now', batch: b })
    return out
  }).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8)
  if (!events.length) return null
  return (
    <section className="card">
      <div className="card-head"><h3>Next in the beds</h3></div>
      <ul className="plain">{events.map((e, i) => (
        <li key={i}><button className="up-row" onClick={() => onOpen(e.batch)}>
          <span className="up-date">{fmt(e.date)}</span>
          <CropIcon crop={cropOf(e.batch.first.crop)} size={26} />
          <span><strong>{e.kind}: {plantName(e.batch.first)}</strong>
            <span className="muted small"> {beds.find(b => b.id === e.batch.first.bed_id)?.name}</span>
            <span className="muted small up-text">{e.text}</span></span>
        </button></li>))}</ul>
    </section>
  )
}
