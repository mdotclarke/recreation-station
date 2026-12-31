import { useState } from 'react'
import { Field, Modal } from '../../components/ui'
import { CROPS } from '../plants'
import type { GardenStore } from '../types'
import { CHILD } from './kids'
import { PANTRY, type PantryKey, type Unit } from './pantry'
import { COURSES, RECIPES, type Course, type Item, type Recipe } from './recipes'
import { itemName, rewrite } from './scale'

type Row = { id: number; what: string; keep?: Item; name: string; amount: string; unit: Unit; main: boolean }
const num = (s: string) => Number(s.replace(',', '.'))
let next = 1
const rowOf = (i?: Item): Row => ({ id: next++, what: !i ? '' : i.crops.length === 1 && !i.name ? `crop:${i.crops[0]}` : i.crops.length ? 'keep' : i.pantry ? `buy:${i.pantry}` : 'own', keep: i, name: i && !i.crops.length && !i.pantry ? i.name ?? '' : '', amount: i ? String(i.amount) : '', unit: i?.unit ?? 'g', main: !!i?.main })
const itemOf = (r: Row): Item => {
  const amount = num(r.amount), [kind, key] = r.what.split(':')
  if (kind === 'keep') return { ...r.keep!, amount, unit: r.unit, main: r.main }
  if (kind === 'crop') return { crops: [key], amount, unit: r.unit, main: r.main }
  return kind === 'buy' ? { crops: [], pantry: key as PantryKey, amount, unit: r.unit } : { crops: [], name: r.name.trim(), amount, unit: r.unit }
}
const PLANTS = CROPS.filter(c => c.type && c.key !== 'comfrey')

/** Every part of a recipe can be changed here. Saving a built-in one keeps the team's version in its place, and the original can be put back. */
export function RecipeEditor({ recipe, serves, course, store, onClose, onSaved }: { recipe: Recipe | null; serves: number; course: Course; store: GardenStore; onClose: () => void; onSaved: (id: string | null) => void }) {
  const [base] = useState<Recipe>(() => recipe ? rewrite(recipe, Math.round(serves * 10) / 10) : { id: '', name: '', course, serves: 10, items: [], steps: [], own: true })
  const [d, setD] = useState({ name: base.name, course: base.course, steps: base.steps.join('\n'), kids: base.kids ?? '', note: base.note ?? '', care: base.care ?? '', child: String(Math.round((base.child ?? CHILD) * 100)), easy: !!base.easy, vegan: !!base.vegan, vegetarian: !!base.vegetarian, gluten_free: !!base.gluten_free })
  const [people, setPeople] = useState(String(base.serves)), [written, setWritten] = useState(base.serves)
  const [rows, setRows] = useState<Row[]>(() => base.items.length ? base.items.map(rowOf) : [rowOf(), rowOf(), rowOf()])
  const [error, setError] = useState<string | null>(null), [removing, setRemoving] = useState(false), [busy, setBusy] = useState(false)
  const set = (patch: Partial<typeof d>) => { setD(x => ({ ...x, ...patch })); setError(null) }
  const row = (id: number, patch: Partial<Row>) => { setRows(l => l.map(r => r.id === id ? { ...r, ...patch } : r)); setError(null) }
  const builtIn = !!recipe && RECIPES.some(r => r.id === recipe.id), changed = !!recipe && store.recipes.some(r => r.id === recipe.id)
  const steps = () => d.steps.split('\n').map(s => s.trim()).filter(Boolean)

  /** Works all amounts out again for another number of people. */
  const rescale = () => {
    const to = num(people)
    if (!(to > 0 && to <= 1000)) { setPeople(String(written)); return }
    if (to === written) return
    // Half-written rows keep their words. Only amounts move.
    const r = rewrite({ ...base, serves: written, items: rows.map(x => ({ crops: [], amount: num(x.amount) || 0, unit: x.unit })), steps: d.steps.split('\n') }, to)
    setRows(l => l.map((x, i) => num(x.amount) > 0 ? { ...x, amount: String(r.items[i].amount) } : x)); setD(x => ({ ...x, steps: r.steps.join('\n') })); setWritten(to)
  }
  const pick = (r: Row, what: string) => row(r.id, { what, unit: what.startsWith('buy:') ? PANTRY[what.slice(4) as PantryKey].unit : what.startsWith('crop:') ? 'g' : r.unit, main: what.startsWith('crop:') && (r.main || !rows.some(x => x.main)) })
  const save = async (asNew: boolean) => {
    const used = rows.filter(r => r.what || r.amount.trim() || r.name.trim()), child = num(d.child)
    if (!d.name.trim()) return setError('Give the recipe a name.')
    if (!used.length) return setError('Add at least one ingredient.')
    const bad = used.find(r => !r.what || !(num(r.amount) > 0) || (r.what === 'own' && !r.name.trim()))
    if (bad) return setError(bad.what && !(num(bad.amount) > 0) ? 'Every ingredient needs an amount above zero.' : 'Choose or name every ingredient, or remove its line.')
    if (!(child >= 0 && child <= 100) || !d.child.trim()) return setError('A child\'s share should be between 0 and 100%.')
    if (asNew && builtIn && d.name.trim() === recipe!.name) return setError('Give the new recipe a name of its own.')
    const id = asNew || !recipe ? crypto.randomUUID() : recipe.id, text = (s: string) => s.trim() || undefined
    const r: Recipe = { ...base, id, name: d.name.trim(), course: d.course, serves: written, items: used.map(itemOf), steps: steps(), kids: text(d.kids), note: text(d.note), care: text(d.care), child: child / 100, easy: d.easy, vegan: d.vegan, vegetarian: d.vegetarian || d.vegan, gluten_free: d.gluten_free, own: true }
    setBusy(true)
    // The database doesn't take empty fields.
    const err = await store.saveRecipe(JSON.parse(JSON.stringify(r))); setBusy(false)
    if (err) setError(err); else onSaved(id)
  }
  const remove = async () => { const err = await store.removeRecipe(recipe!.id); if (err) setError(err); else onSaved(builtIn ? recipe!.id : null) }
  const own = rows.some(r => r.what === 'own')
  return <Modal title={recipe ? 'Change the recipe' : d.course === 'drink' ? 'New drink' : 'New recipe'} onClose={onClose} footer={removing ? <>
    <span className="small" style={{ flex: 1 }}>{builtIn ? 'Put the original back and lose your changes?' : 'Delete this recipe? The menu keeps its name.'}</span><button className="btn ghost" onClick={() => setRemoving(false)}>Keep</button><button className="btn danger" onClick={remove}>{builtIn ? 'Put back' : 'Delete'}</button></> : <>
    {changed && <button className="btn danger ghost" onClick={() => setRemoving(true)}>{builtIn ? 'Original' : 'Delete'}</button>}<span style={{ flex: 1 }} />
    {recipe && <button className="btn" disabled={busy} onClick={() => save(true)}>Save as new</button>}<button className="btn primary" disabled={busy} onClick={() => save(false)}>Save</button></>}>
    <div className="form">
      <Field label="Name"><input value={d.name} onChange={e => set({ name: e.target.value })} maxLength={120} /></Field>
      <div className="grid2 keep"><Field label="Kind"><select value={d.course} onChange={e => set({ course: e.target.value as Course })}>{Object.entries(COURSES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <Field label="Amounts are for (adults)"><input inputMode="decimal" value={people} onChange={e => setPeople(e.target.value)} onBlur={rescale} /></Field></div>
      <p className="muted small">Change the number and every amount below follows. Whatever you save here also scales to any number of guests.</p>
      <h4>Ingredients</h4>
      <div className="edit-items">{rows.map(r => <div key={r.id} className="edit-item">
        <select aria-label="Ingredient" value={r.what} onChange={e => pick(r, e.target.value)}><option value="">Choose…</option>{r.keep && r.keep.crops.length > 0 && (r.keep.crops.length > 1 || r.keep.name) && <option value="keep">{itemName(r.keep)}</option>}
          <option value="own">Something else, named by you</option><optgroup label="Garden plants">{PLANTS.map(c => <option key={c.key} value={`crop:${c.key}`}>{c.name}</option>)}</optgroup><optgroup label="Bought in">{Object.entries(PANTRY).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([k, x]) => <option key={k} value={`buy:${k}`}>{x.name}</option>)}</optgroup></select>
        <input aria-label="Amount" inputMode="decimal" value={r.amount} placeholder="0" onChange={e => row(r.id, { amount: e.target.value })} />
        <select aria-label="Unit" value={r.unit} onChange={e => row(r.id, { unit: e.target.value as Unit })}><option value="g">g</option><option value="ml">ml</option><option value="pc">pieces</option></select>
        <button className="icon-btn" aria-label="Remove this ingredient" onClick={() => setRows(l => l.filter(x => x.id !== r.id))}>×</button>
        {r.what === 'own' && <input className="wide" aria-label="Name of the ingredient" placeholder="What is it?" value={r.name} onChange={e => row(r.id, { name: e.target.value })} />}
        {(r.what === 'keep' || r.what.startsWith('crop:')) && <label className="checkbox small wide"><input type="checkbox" checked={r.main} onChange={e => row(r.id, { main: e.target.checked })} /> The dish is about this one, so suggest it while the garden has it</label>}
      </div>)}</div>
      <button className="btn small" onClick={() => setRows(l => [...l, rowOf()])}>+ Ingredient</button>
      <Field label="Method, one step per line" hint="Put amounts that should change with the guests in braces, such as {2 l} or {10 g}."><textarea rows={9} value={d.steps} onChange={e => set({ steps: e.target.value })} /></Field>
      <Field label="For children"><textarea rows={2} value={d.kids} onChange={e => set({ kids: e.target.value })} placeholder="How to serve it to them, or what they can help with" /></Field>
      <div className="grid2 keep"><Field label="A child eats (% of an adult)"><input inputMode="decimal" value={d.child} onChange={e => set({ child: e.target.value })} /></Field>
        <label className="checkbox"><input type="checkbox" checked={d.easy} onChange={e => set({ easy: e.target.checked })} /> Easy for children</label></div>
      <Field label="Take care"><textarea rows={2} value={d.care} onChange={e => set({ care: e.target.value })} placeholder="Allergies, safety, what not to do" /></Field>
      <Field label="Notes"><textarea rows={2} value={d.note} onChange={e => set({ note: e.target.value })} /></Field>
      {own && <div><strong className="small">The app can't check ingredients you named yourself. Is the whole recipe</strong><div className="diet-checks">{([['vegan', 'Vegan'], ['vegetarian', 'Vegetarian'], ['gluten_free', 'Gluten free']] as const).map(([k, l]) => <label key={k} className="checkbox"><input type="checkbox" checked={d[k]} onChange={e => set({ [k]: e.target.checked })} /> {l}</label>)}</div></div>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  </Modal>
}
