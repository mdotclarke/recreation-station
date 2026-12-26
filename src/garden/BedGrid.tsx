import { useState } from 'react'
import { fmt, today } from '../lib/dates'
import { cropOf } from './plants'
import { CropIcon } from './CropIcon'
import { stageOf } from './forecast'
import { plantName, type Batch } from './GardenPlanner'
import { perSpot, spotKey, type Spot } from './layout'
import { PlantDetails } from './PlantDetails'
import { PlantForm } from './PlantForm'
import { CELL_M, gridOf, type GardenStore, type MeasuredBed } from './types'

const CELL = 54

/** One bed close up: tap empty squares to choose where to plant, tap a plant to see its details. */
export function BedGrid({ bed, store, canEdit, onEditBed, batches, openId, onOpen, crop: chosen, onPlanted }: {
  bed: MeasuredBed; store: GardenStore; canEdit: boolean; onEditBed: () => void
  batches: Batch[]; openId: string | null; onOpen: (id: string | null) => void
  /** Chosen in the catalogue: planting starts with this crop. */
  crop: string | null; onPlanted: () => void
}) {
  const [picked, setPicked] = useState<Spot[]>([])
  const [planting, setPlanting] = useState(false)
  const [moving, setMoving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { cols, rows } = gridOf(bed)
  const now = today()
  const living = store.plants.filter(p => p.bed_id === bed.id && !p.finished_on)
  const at = new Map(living.map(p => [spotKey(p), p]))
  const batchOf = (id: string) => batches.find(b => b.plants.some(p => p.id === id))
  const open = openId ? batchOf(openId) : undefined
  const has = (s: Spot) => picked.some(p => spotKey(p) === spotKey(s))

  const tap = async (s: Spot) => {
    const plant = at.get(spotKey(s))
    if (moving) {
      if (plant) return setError('That square is taken. Tap an empty one.')
      const err = await store.updatePlants([moving], { col: s.col, row: s.row })
      setError(err)
      if (!err) setMoving(null)
      return
    }
    if (plant) return onOpen(plant.id)
    if (canEdit) setPicked(has(s) ? picked.filter(p => spotKey(p) !== spotKey(s)) : [...picked, s])
  }
  const wholeRow = () => {
    const out: Spot[] = []
    for (const row of new Set(picked.map(p => p.row)))
      for (let col = 0; col < cols; col++) if (!at.has(spotKey({ col, row }))) out.push({ col, row })
    setPicked(out)
  }

  return (
    <section className="card">
      <div className="card-head"><div><h3>{bed.name}</h3><span className="muted small">{bed.length_m} × {bed.width_m} m{bed.location ? ` · ${bed.location}` : ''}</span></div>
        {canEdit && <button className="btn small" onClick={onEditBed}>Edit bed</button>}</div>

      <div className="bed-bar">
        {moving ? <><span>Tap the new square.</span><button className="btn small" onClick={() => { setMoving(null); setError(null) }}>Cancel</button></>
          : picked.length ? <>
            <button className="btn primary" onClick={() => setPlanting(true)}>Plant {picked.length === 1 ? 'this square' : `${picked.length} squares`}</button>
            <button className="btn" onClick={wholeRow}>Whole row</button>
            <button className="btn ghost" onClick={() => setPicked([])}>Clear</button>
          </> : <span className="muted small">{canEdit ? 'Tap empty squares to plant them, or tap a plant for its forecast and feeding.' : 'Tap a plant for its forecast and feeding.'}</span>}
      </div>
      {error && <p className="form-error">{error}</p>}

      <div className="bed-scroll">
        <div className="bed" style={{ gridTemplateColumns: `repeat(${cols}, ${CELL}px)`, width: cols * CELL }}>
          {Array.from({ length: rows * cols }, (_, i) => {
            const s = { col: i % cols, row: Math.floor(i / cols) }
            const p = at.get(spotKey(s))
            const place = `row ${s.row + 1}, ${(s.col * CELL_M).toFixed(1)} m along`
            if (!p) return <button key={i} className={`spot ${has(s) ? 'picked' : ''}`} aria-pressed={has(s)} aria-label={`Empty square, ${place}`} onClick={() => tap(s)} />
            const crop = cropOf(p.crop), b = batchOf(p.id)
            const stage = b ? stageOf(p.planted_on, b.forecast, now) : 'growing'
            const n = perSpot(crop)
            return (
              <button key={i} className={`spot has ${stage} ${moving === p.id ? 'picked' : ''}`} onClick={() => tap(s)} aria-label={`${plantName(p)}, ${place}`}>
                {crop.spacing > 30 && <i className="canopy" style={{ width: crop.spacing / 30 * CELL, height: crop.spacing / 30 * CELL, background: crop.color }} />}
                <CropIcon crop={crop} size={28} /><span>{plantName(p)}</span>{n > 1 && <em>{n}</em>}
              </button>)
          })}
        </div>
        <div className="ruler" style={{ width: cols * CELL }}>{Array.from({ length: Math.ceil(cols / 5) }, (_, i) =>
          <span key={i} style={{ left: i * 5 * CELL }}>{(i * 5 * CELL_M).toFixed(1)} m</span>)}</div>
      </div>
      <p className="muted small">Each square is 30 cm. A small number shows how many plants fit in one square, and the soft circle is the room a big plant needs.</p>

      {batches.length > 0 && <ul className="plain batch-list">{batches.map(b => {
        const f = b.forecast, st = stageOf(b.first.planted_on, f, now), n = b.plants.length * perSpot(cropOf(b.first.crop))
        return <li key={b.id}><button className="up-row" onClick={() => onOpen(b.first.id)}>
          <CropIcon crop={cropOf(b.first.crop)} size={30} />
          <span><strong>{plantName(b.first)}</strong>{b.first.crop !== 'other' && b.first.variety && <span className="muted"> {b.first.variety}</span>} <span className="muted small">× {n}</span>
            <span className="muted small up-text">{st === 'planned' ? 'Going in' : b.first.method === 'seed' ? 'Sown' : 'Planted'} {fmt(b.first.planted_on, { day: 'numeric', month: 'short', year: 'numeric' })}</span></span>
          <span className={`stage ${st}`}>{st === 'ready' ? 'Ready to pick' : st === 'over' ? 'Picking over' : f.from ? `Harvest from ${fmt(f.from)}` : 'Won\'t ripen'}</span>
        </button></li>
      })}</ul>}

      {planting && <PlantForm bed={bed} spots={picked} store={store} crop={chosen} onClose={() => setPlanting(false)} onSaved={() => { setPlanting(false); setPicked([]); onPlanted() }} />}
      {open && openId && <PlantDetails batch={open} id={openId} bed={bed} store={store} canEdit={canEdit} onClose={() => onOpen(null)}
        onMove={() => { setMoving(openId); setPicked([]); onOpen(null) }} />}
    </section>
  )
}
