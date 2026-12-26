import { useState } from 'react'
import { Modal } from '../components/ui'
import { fmt, today } from '../lib/dates'
import { cropOf } from './plants'
import { daysBetween, growingDays, progress, stageOf } from './forecast'
import { perSpot } from './layout'
import { Neighbours } from './Neighbours'
import { draftError, draftRow, PlantFields, type Draft } from './PlantFields'
import { PlantPic } from './PlantPic'
import type { GardenStore, MeasuredBed } from './types'
import { plantName, type Batch } from './year'

const long = { day: 'numeric', month: 'short', year: 'numeric' } as const
const DEMAND = { low: 'Light feeder', medium: 'Medium feeder', high: 'Hungry feeder' }

export function PlantDetails({ batch, id, bed, store, canEdit, onClose, onMove, onPlant }: {
  batch: Batch; id: string; bed: MeasuredBed; store: GardenStore; canEdit: boolean; onClose: () => void; onMove: () => void; onPlant?: (key: string) => void
}) {
  const p = batch.plants.find(x => x.id === id) ?? batch.first
  const crop = cropOf(p.crop), f = batch.forecast, now = today()
  const stage = stageOf(p.planted_on, f, now)
  const [mode, setMode] = useState<'view' | 'edit' | 'clear'>('view')
  const [all, setAll] = useState(batch.plants.length > 1)
  const [error, setError] = useState<string | null>(null)
  const [d, setD] = useState<Draft>({ crop: p.crop, variety: p.variety ?? '', method: p.method, planted_on: p.planted_on, packet: p.packet_days ? String(p.packet_days) : '', notes: p.notes ?? '' })
  const ids = all ? batch.plants.map(x => x.id) : [p.id]
  const act = async (r: Promise<string | null>) => { const err = await r; if (err) setError(err); else onClose() }
  const save = () => { const bad = draftError(d); if (bad) setError(bad); else act(store.updatePlants(ids, draftRow(d))) }
  const [lo, hi] = growingDays(crop, p.method, p.packet_days).map(Math.round)

  const scope = batch.plants.length > 1 && <label className="checkbox"><input type="checkbox" checked={all} onChange={e => setAll(e.target.checked)} />
    All {batch.plants.length * perSpot(crop)} planted together</label>

  const footer = !canEdit ? undefined : mode === 'view' ? <>
    <button className="btn" onClick={() => setMode('edit')}>Edit</button><button className="btn" onClick={onMove}>Move</button><span style={{ flex: 1 }} />
    <button className="btn" onClick={() => setMode('clear')}>Clear</button></>
    : mode === 'edit' ? <><button className="btn ghost" onClick={() => setMode('view')}>Back</button><span style={{ flex: 1 }} /><button className="btn primary" onClick={save}>Save</button></>
      : <button className="btn ghost" onClick={() => setMode('view')}>Back</button>

  return (
    <Modal title={plantName(p)} onClose={onClose} footer={footer}>
      {mode === 'edit' ? <div className="form">{scope}<PlantFields open d={d} settings={store.settings} set={x => { setD(o => ({ ...o, ...x })); setError(null) }} /></div>
        : mode === 'clear' ? <div className="form">{scope}
          <button className="btn primary wide" disabled={p.planted_on > now} onClick={() => act(store.updatePlants(ids, { finished_on: now }))}>It's finished: clear and keep the record</button>
          <p className="muted small">The bed remembers what grew here, so the planner can warn you about crop rotation.</p>
          <button className="btn danger wide" onClick={() => act(store.removePlants(ids))}>Added by mistake: delete it</button></div>
          : <>
            <div className="crop-head"><PlantPic crop={crop} size={72} /><div>
              <strong>{crop.key === 'other' ? plantName(p) : [crop.name, p.variety].filter(Boolean).join(', ')}</strong>
              <div className="muted small">{stage === 'planned' ? 'Going in' : p.method === 'seed' ? 'Sown' : 'Planted'} {fmt(p.planted_on, long)} · {bed.name} · {batch.plants.length * perSpot(crop)} {batch.plants.length * perSpot(crop) === 1 ? 'plant' : 'plants'}</div></div></div>

            <div className="harvest"><span className="small">{stage === 'ready' ? 'Ready to pick since about' : 'First harvest forecast'}</span>
              <strong>{!f.from || !f.to ? 'Not expected to ripen' : stage === 'ready' ? fmt(f.from, long) : `${fmt(f.from)} to ${fmt(f.to, long)}`}</strong>
              {f.from && <><div className="bar"><span style={{ width: `${progress(p.planted_on, f, now) * 100}%` }} /></div>
                <span className="small">{stage === 'planned' ? `${daysBetween(p.planted_on, f.from)} days after it goes in.` : stage === 'growing' ? `About ${daysBetween(now, f.from)} days to go.` : ''}
                  {f.pickingEnds && f.to && f.pickingEnds > f.to && ` Picking until about ${fmt(f.pickingEnds)}.`}</span></>}
            </div>
            {f.warnings.map(w => <p key={w} className="small warn">{w}</p>)}
            <p className="small"><strong>Ready when:</strong> {crop.ready}</p>

            <h4>Feeding</h4>
            <p><span className="tag green demand">{DEMAND[crop.demand]}</span> Soil pH {crop.ph[0]} to {crop.ph[1]}{crop.nitrogen && `. Uses about ${crop.nitrogen} g of nitrogen per m² over the season, including what the soil supplies`}.</p>
            <ol className="feeds">
              <li><span>Before {fmt(p.planted_on)}</span><div>{crop.prepare}</div></li>
              {f.feeds.map((x, i) => <li key={i} className={!x.every && x.date < now ? 'past' : ''}><span>About {fmt(x.date)}</span>
                <div><strong>{x.what}</strong><div className="muted small">{x.when}{x.every && `, then every ${x.every === 7 ? 'week' : `${x.every / 7} weeks`} while it crops`}</div></div></li>)}
            </ol>
            {!crop.feeds.length && <p className="small">No extra feeding needed.</p>}
            {crop.avoid && <p className="small"><strong>Avoid:</strong> {crop.avoid}</p>}

            <Neighbours crop={crop} near={store.plants.filter(x => x.bed_id === bed.id && !x.finished_on).map(x => x.crop)} onPick={onPlant} />

            <h4>Water</h4><p className="small">{crop.water}</p>
            {p.notes && <><h4>Notes</h4><p className="small doc-body">{p.notes}</p></>}
            <p className="muted small basis">{crop.season && !p.packet_days ? `The harvest window is the usual season for this crop, adjusted for zone ${store.settings.zone}.`
              : `Based on ${lo} to ${hi} good growing days${p.packet_days ? ' from your packet' : ''}, slowed for cooler months in zone ${store.settings.zone}.`} Feeding is general guidance. A soil test comes first.</p>
          </>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </Modal>
  )
}
