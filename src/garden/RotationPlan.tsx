import { useMemo, useState } from 'react'
import { Modal } from '../components/ui'
import { PlantPic } from './PlantPic'
import { cropOf } from './plants'
import { BREAK, cellKey, rotationOf, type Cell } from './rotation'
import type { GardenStore } from './types'
import type { GardenYear } from './year'

const list = (l: string[]) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`

/** Moves this year's crops round the beds over the next years. */
export function RotationPlan({ store, year, canEdit, onBeds }: { store: GardenStore; year: GardenYear; canEdit: boolean; onBeds: () => void }) {
  const plan = useMemo(() => rotationOf(store, year.now), [store, year.now])
  const [open, setOpen] = useState<Cell | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { beds, years, cells, stays } = plan, bedName = (id: string) => store.beds.find(b => b.id === id)?.name ?? ''
  const at = (bed: string, y: number) => cells.get(cellKey(bed, y))!
  const planted = beds.some(b => at(b.id, years[0]).group)
  if (!planted) return <section className="card"><h2>Crop rotation</h2><div className="empty">The plan moves your yearly crops from bed to bed. Plant some first, and the next three years appear here.</div><button className="btn primary" onClick={onBeds}>Plan the beds</button></section>

  const save = async (rotation: GardenStore['settings']['rotation']) => { const err = await store.saveSettings({ ...store.settings, rotation }); setError(err); if (!err) setOpen(null) }
  /** Swaps what two beds hold in one year, and keeps the rest of that year as it stands. */
  const swap = (a: string, b: string, y: number) => {
    const now = Object.fromEntries(beds.filter(x => !at(x.id, y).real).map(x => [x.id, at(x.id, y).group?.from ?? '']));
    [now[a], now[b]] = [now[b], now[a]]
    // Later years are worked out again from here.
    save({ ...Object.fromEntries(Object.entries(store.settings.rotation).filter(([k]) => Number(k) < y)), [y]: now })
  }
  const clashText = (c: Cell) => c.clash.map(x => `${x.family} grew here in ${x.last}`).join('. ')
  const bad = [...cells.values()].filter(c => c.clash.length && c.year > years[0]), stuck = [...new Set(bad.flatMap(c => c.clash.map(x => x.family)))]
  const pics = (c: Cell) => c.group ? <span className="rot-pics">{c.group.crops.slice(0, 4).map(k => <PlantPic key={k.key + k.name} crop={cropOf(k.key)} size={36} />)}</span> : null
  const what = (c: Cell) => c.group ? list(c.group.crops.map((k, i) => i ? k.name.toLowerCase() : k.name)) : 'Free'
  return <>
    <section className="card">
      <div className="card-head"><div><h2>Crop rotation</h2><span className="muted small">Your own crops, moved round so that each family stays out of a bed for {BREAK} years</span></div>
        {canEdit && plan.byHand && <button className="btn small" onClick={() => save({})}>Back to the suggested plan</button>}</div>
      <div className="crop-grid-wrap"><table className="rotation"><thead><tr><th scope="col">Bed</th>{years.map(y => <th scope="col" key={y}>{y}</th>)}</tr></thead>
        <tbody>{beds.map(b => <tr key={b.id}><th scope="row">{b.name}<small className="muted">{b.length_m} × {b.width_m} m</small></th>{years.map(y => { const c = at(b.id, y), body = <>{pics(c)}<span>{what(c)}</span>{c.clash.length > 0 && <small className="warn">Too soon</small>}{c.real && y > years[0] && <small className="muted">Already planned</small>}</>
          return <td key={y} className={c.clash.length ? 'clash' : ''}>{y === years[0] ? <div className="rot-cell">{body}</div> : <button className="rot-cell" onClick={() => setOpen(c)} aria-label={`${b.name} in ${y}: ${what(c)}`}>{body}</button>}</td> })}</tr>)}</tbody></table></div>
      {bad.length > 0 && <p className="small warn">{list(stuck)} can't get a full {BREAK} years' break everywhere with {beds.length} {beds.length === 1 ? 'bed' : 'beds'} for yearly crops. Another bed, or a year without {stuck.length === 1 ? 'it' : 'them'}, would solve it.</p>}
      {bad.length === 0 && plan.clashes === 0 && <p className="small">No family comes back too soon in these {years.length} years.</p>}
      {plan.clashes > bad.length && beds.filter(b => at(b.id, years[0]).clash.length).map(b => <p key={b.id} className="small warn">{b.name} this year: {clashText(at(b.id, years[0]))}.</p>)}
      {stays.length > 0 && <p className="small muted">Staying where they are: {stays.map(x => `${list(x.names).toLowerCase()} in ${x.bed.name}`).join('; ')}.</p>}
      <p className="muted small">The order follows the <a href="https://www.rhs.org.uk/vegetables/crop-rotation" target="_blank" rel="noreferrer">RHS plan</a>: potatoes and tomatoes, then beans, onions and roots, then cabbages. Squashes, salads and sweetcorn can go anywhere. Change what is in the beds and this follows.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
    </section>
    {open && <Modal title={`${bedName(open.bed)} in ${open.year}`} onClose={() => setOpen(null)}>
      <div className="crop-head">{pics(open)}<strong>{what(open)}</strong></div>
      {open.group && <p className="small">{open.group.from === open.bed ? `The same bed as in ${years[0]}.` : `From ${bedName(open.group.from)}, where ${open.group.crops.length === 1 ? 'it grows' : 'they grow'} in ${years[0]}.`}</p>}
      {open.clash.length > 0 && <p className="small warn">{clashText(open)}. Soil pests and diseases of that family can still be there.</p>}
      {open.real ? <p className="small">These are already planned in the bed, so change them there.</p> : canEdit && <><h4>Swap with</h4><ul className="plain">{beds.filter(b => b.id !== open.bed && !at(b.id, open.year).real).map(b => <li key={b.id}><button className="up-row" onClick={() => swap(open.bed, b.id, open.year)}>{pics(at(b.id, open.year))}<span><strong>{b.name}</strong><span className="muted small up-text">{what(at(b.id, open.year))}</span></span></button></li>)}</ul></>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </Modal>}
  </>
}
