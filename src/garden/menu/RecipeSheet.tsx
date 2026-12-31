import { useState } from 'react'
import { Modal } from '../../components/ui'
import { fmt } from '../../lib/dates'
import { CopyText } from '../CopyText'
import { MonthStrip } from '../MonthStrip'
import { PlantPic } from '../PlantPic'
import { cropOf } from '../plants'
import type { Meal } from '../types'
import { GuestFields } from './GuestFields'
import { CHILD } from './kids'
import { MEALS, type MealTime, type Recipe } from './recipes'
import { dietOf, dietText, guestText, itemName, portionsOf, qty, scaleText, type Guests } from './scale'
import { plantsFor, take, type Larder } from './supply'
import { weekDays } from './weeks'

const DAY = { weekday: 'long', day: 'numeric', month: 'short' } as const

/** One recipe, worked out for the guests at the table and what the garden has that week. */
export function RecipeSheet({ recipe: r, guests: start, week, larder, months, meal, slot, canEdit, planted, onClose, onSave, onEdit, onPlant }: {
  recipe: Recipe; guests: Guests; week: string; larder: Larder; months: Set<number>; /** When it is already on the menu. */ meal?: Meal
  slot?: { day: string; meal: MealTime }; canEdit: boolean; planted: Set<string>
  onClose: () => void; onSave: (m: Omit<Meal, 'id'>) => Promise<string | null>; onEdit: (serves: number) => void; onPlant?: (key: string) => void
}) {
  const [guests, setGuests] = useState<Guests>(start)
  const [day, setDay] = useState(meal?.on_date ?? slot?.day ?? weekDays(week)[0]), [time, setTime] = useState<MealTime>(meal?.meal ?? slot?.meal ?? (r.course === 'drink' ? 'drinks' : r.course === 'breakfast' ? 'breakfast' : 'lunch'))
  const [error, setError] = useState<string | null>(null)
  const portions = portionsOf(r, guests), by = portions / r.serves, lines = take(r, portions, larder), diet = dietOf(r)
  const green = lines.filter(l => l.item.crops.length), bought = lines.filter(l => !l.item.crops.length)
  const steps = r.steps.map(s => scaleText(s, by)), missing = green.filter(l => l.item.main && !l.item.crops.some(k => planted.has(k)))
  const text = [`${r.name}, for ${guestText(guests)}`, '', ...lines.map(l => `- ${itemName(l.item)}: ${qty(l.need, l.item.unit)}`), '', ...steps.map((s, i) => `${i + 1}. ${s}`), ...(r.kids && guests.children ? ['', `For children: ${r.kids}`] : []), ...(r.care ? ['', `Take care: ${r.care}`] : [])].join('\n')
  const save = async () => { const err = await onSave({ on_date: day, meal: time, recipe: r.id, name: r.name, ...guests }); if (err) setError(err); else onClose() }
  return <Modal title={r.name} onClose={onClose} footer={canEdit ? <><button className="btn" onClick={() => onEdit(portions || r.serves)}>Change the recipe</button><span style={{ flex: 1 }} /><button className="btn primary" disabled={!guests.adults && !guests.children} onClick={save}>{meal ? 'Save to the menu' : 'Add to the menu'}</button></> : undefined}>
    <p className="recipe-tags">{[dietText(diet), r.easy && 'Easy for children', r.own && 'Your version'].filter(Boolean).join(' · ')}</p>
    <div className="recipe-guests"><GuestFields guests={guests} onChange={setGuests} />
      <p className="muted small">{portions ? `Worked out for ${Math.round(portions * 10) / 10} adult ${portions === 1 ? 'portion' : 'portions'}.` : 'Add at least one guest it can be served to.'} {guests.children > 0 && (r.child === 0 ? 'Children are not counted for this one.' : `A child counts as ${Math.round((r.child ?? CHILD) * 100)}% of an adult.`)}</p></div>
    {portions > 0 && <>
      {green.length > 0 && <><h4>From the garden</h4><ul className="plain recipe-items">{green.map((l, i) => <li key={i}><PlantPic crop={cropOf(l.crop ?? l.item.crops.find(k => planted.has(k)) ?? l.item.crops[0])} size={36} /><span>{itemName(l.item)}
        <small className={l.got >= l.need * 0.97 ? 'got' : 'muted'}>{l.got >= l.need * 0.97 ? `Covered${l.item.crops.length > 1 ? ` by ${cropOf(l.crop!).name.toLowerCase()}` : ''}` : l.got ? `About ${qty(l.got, 'g')} in the garden, buy the rest` : l.item.crops.some(k => planted.has(k)) ? 'None ready that week' : 'Not planted'}</small></span><strong>{qty(l.need, l.item.unit)}</strong></li>)}</ul></>}
      {bought.length > 0 && <><h4>To buy in</h4><ul className="plain recipe-items">{bought.map((l, i) => <li key={i}><span>{itemName(l.item)}</span><strong>{qty(l.need, l.item.unit)}</strong></li>)}</ul></>}
      <h4>Method</h4><ol className="recipe-steps">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
      {portions > 20 && r.course !== 'drink' && <p className="small muted">For this many, cook in several pans or trays. Big pots take longer to heat and to cook through, so go by how it looks, not only by the time.</p>}
    </>}
    {r.kids && <div className="kids-note"><h4>For children</h4><p>{r.kids}</p></div>}
    {r.care && <p className="notice"><strong>Take care.</strong> {r.care}</p>}
    {r.note && <p>{r.note}</p>}
    <p className="small"><strong>Contains:</strong> {diet.allergens.length ? diet.allergens.join(', ') : 'none of the main allergens'}. <span className="muted">Worked out from the ingredients. Check the labels of what you buy, and ask guests about allergies.{diet.unknown.length > 0 && ` Not checked: ${diet.unknown.join(', ')}.`}</span></p>
    {months.size > 0 && <><h4>When the garden has its main plants</h4><MonthStrip months={months} /></>}
    {onPlant && portions > 0 && missing.length > 0 && <div className="grow-for"><h4>To grow it yourself</h4>{missing.map((l, i) => { const k = l.item.crops.find(c => !cropOf(c).noBed), n = k ? plantsFor(k, l.need) : null
      return k ? <p key={i} className="small">{n && `About ${n.n} ${n.n === 1 ? 'plant' : 'plants'} of ${cropOf(k).name.toLowerCase()} would cover this ${n.weekly ? 'once a week while they crop' : 'once'}. `}<button className="link-btn" onClick={() => onPlant(k)}>Plant {cropOf(k).name.toLowerCase()}</button></p> : <p key={i} className="small">{cropOf(l.item.crops[0]).name} grows on a tree or bush. If there is one in the garden, add it to the garden plan and say what it gives.</p> })}</div>}
    {canEdit && <><h4>{meal ? 'On the menu' : 'Put it on the menu'}</h4><div className="grid2 keep"><label className="field"><span>Day</span><select value={day} onChange={e => setDay(e.target.value)}>{weekDays(week).map(d => <option key={d} value={d}>{fmt(d, DAY)}</option>)}</select></label>
      <label className="field"><span>For</span><select value={time} onChange={e => setTime(e.target.value as MealTime)}>{Object.entries(MEALS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label></div></>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <p className="recipe-foot small">{portions > 0 && <CopyText label="Copy the recipe" text={text} />}{r.source && <a href={r.source.url} target="_blank" rel="noreferrer">Checked against: {r.source.label}</a>}</p>
  </Modal>
}
