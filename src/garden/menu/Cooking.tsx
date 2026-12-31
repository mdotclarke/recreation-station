import { useMemo, useState } from 'react'
import { Modal } from '../../components/ui'
import { addDays, fmt } from '../../lib/dates'
import { CopyText } from '../CopyText'
import { MonthStrip } from '../MonthStrip'
import { PlantPic } from '../PlantPic'
import { cropOf } from '../plants'
import type { GardenStore, Meal } from '../types'
import type { GardenYear } from '../year'
import { GuestFields } from './GuestFields'
import { PANTRY, type From, type Unit } from './pantry'
import { RecipeEditor } from './RecipeEditor'
import { COURSES, MEALS, type Course, type MealTime, type Recipe } from './recipes'
import { RecipeSheet } from './RecipeSheet'
import { dietOf, dietText, guestText, itemName, qty, type Guests } from './scale'
import { ideas, type Idea, type Larder } from './supply'
import { useKitchen, type Kitchen } from './useKitchen'
import { weekDays, weekOf } from './weeks'
import { YIELD_SOURCES } from './yields'

export type View = 'menu' | 'recipes' | 'drinks'
type Slot = { day: string; meal: MealTime }
/** Which dishes suit which time of day. */
const FITS: Record<MealTime, Course[]> = { breakfast: ['breakfast'], lunch: ['soup', 'salad', 'main', 'side', 'sweet'], dinner: ['soup', 'salad', 'main', 'side', 'sweet'], drinks: ['drink'] }
const fits = (r: Recipe, m: MealTime) => FITS[m].includes(r.course) || !!r.also?.includes(m)
const DAY = { weekday: 'long', day: 'numeric', month: 'short' } as const
/** A dish the garden can only give a pinch of isn't worth suggesting. */
const ENOUGH = 0.1
const lead = (r: Recipe) => r.items.find(i => i.main && i.crops.length) ?? r.items.find(i => i.crops.length)

/** The kitchen's three pages: the week's menu, the recipes and the drinks. All of them read what the beds should give. */
export function Cooking({ view, store, year, canEdit, week, onWeek, open, onOpen, onPlant, onBeds }: {
  view: View; store: GardenStore; year: GardenYear; canEdit: boolean; week: string | null; onWeek: (w: string) => void
  /** The recipe on show. */ open: string | null; onOpen: (id: string | null) => void; onPlant?: (key: string) => void; onBeds?: () => void
}) {
  const kitchen = useKitchen(store, year), at = week ?? kitchen.thisWeek
  const [picked, setPicked] = useState<Record<string, Guests>>({})
  const guests = picked[at] ?? kitchen.guestsIn(at)
  const [slot, setSlot] = useState<Slot | null>(null), [mealId, setMealId] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ recipe: Recipe | null; serves: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const planted = useMemo(() => new Set([...year.rows.map(r => r.crop.key), ...store.features.flatMap(f => f.crop ? [f.crop] : [])]), [year.rows, store.features])
  const meal = store.meals.find(m => m.id === mealId), recipe = open ? kitchen.byId.get(open) : undefined
  const { larder } = kitchen.week(at)
  const show = (id: string, m?: Meal) => { setMealId(m?.id ?? null); onOpen(id) }
  const close = () => { setMealId(null); setSlot(null); onOpen(null) }
  const save = async (m: Omit<Meal, 'id'>) => { const err = await store.saveMeals([{ ...m, id: meal?.id ?? crypto.randomUUID() }]); return err }
  // A planned dish has already taken its share, so it is shown against what it was given.
  const mine = useMemo(() => {
    const got = meal && kitchen.week(weekOf(meal.on_date)).lines.get(meal.id)
    if (!got) return larder
    const out: Larder = new Map([...larder].map(([k, h]) => [k, { ...h }]))
    for (const l of got) if (l.crop) out.get(l.crop)!.left += l.got
    return out
  }, [meal, larder, kitchen])

  return <>
    {view === 'menu' ? <MenuPage {...{ store, kitchen, canEdit, larder, guests, onWeek, onBeds, slot, error, setError }} week={at} onGuests={async g => {
      setPicked(x => ({ ...x, [at]: g }))
      const list = kitchen.mealsIn(at)
      if (list.length) setError(await store.saveMeals(list.map(m => ({ ...m, ...g }))))
    }} onSlot={setSlot} onShow={show} /> : <RecipePage key={view} drinks={view === 'drinks'} {...{ kitchen, larder, guests, canEdit }} week={at} onShow={show} onNew={() => setEditing({ recipe: null, serves: 10 })} />}
    {recipe && !editing && <RecipeSheet key={`${recipe.id}${mealId ?? ''}`} recipe={recipe} guests={meal ?? guests} week={meal ? weekOf(meal.on_date) : at} larder={mine} months={kitchen.months(recipe)} meal={meal} slot={slot ?? undefined} canEdit={canEdit} planted={planted}
      onClose={close} onSave={save} onEdit={serves => setEditing({ recipe, serves })} onPlant={canEdit ? onPlant : undefined} />}
    {editing && <RecipeEditor recipe={editing.recipe} serves={editing.serves} course={view === 'drinks' ? 'drink' : 'main'} store={store} onClose={() => setEditing(null)} onSaved={id => { setEditing(null); onOpen(id) }} />}
  </>
}

const shareText = (i: Idea) => i.share >= 0.97 ? 'All its produce from the garden' : `${Math.max(1, Math.round(i.share * 100))}% of its produce from the garden`
function IdeaRow({ idea, guests, onShow, action }: { idea: Idea; guests: Guests; onShow: () => void; action?: { label: string; run: () => void } }) {
  const r = idea.recipe, crop = idea.lines.find(l => l.item.main && l.crop)?.crop ?? lead(r)?.crops[0]
  return <li className="idea"><button className="up-row" onClick={onShow}>{crop && <PlantPic crop={cropOf(crop)} size={52} />}<span><strong>{r.name}</strong><span className="up-text">{shareText(idea)}</span>
    <span className="muted small up-text">{[COURSES[r.course], dietText(dietOf(r)), guests.children > 0 && r.easy && 'easy for children'].filter(Boolean).join(', ')}</span></span></button>{action && <button className="btn small" aria-label={`${action.label} ${r.name}`} onClick={action.run}>{action.label}</button>}</li>
}

function MenuPage({ store, kitchen, canEdit, week, larder, guests, onWeek, onBeds, onGuests, slot, onSlot, onShow, error, setError }: {
  store: GardenStore; kitchen: Kitchen; canEdit: boolean; week: string; larder: Larder; guests: Guests; onWeek: (w: string) => void; onBeds?: () => void; onGuests: (g: Guests) => void
  slot: Slot | null; onSlot: (s: Slot | null) => void; onShow: (id: string, m?: Meal) => void; error: string | null; setError: (e: string | null) => void
}) {
  const [all, setAll] = useState(false)
  const meals = kitchen.mealsIn(week), { lines } = kitchen.week(week), end = addDays(week, 6)
  const near = useMemo(() => new Set(store.meals.filter(m => m.recipe && m.on_date >= addDays(week, -7) && m.on_date <= addDays(week, 13)).map(m => m.recipe!)), [store.meals, week])
  const list = useMemo(() => ideas(kitchen.recipes, guests, larder, near, week).filter(i => i.share >= ENOUGH), [kitchen.recipes, guests, larder, near, week])
  const ready = [...larder].sort((a, b) => b[1].grams - a[1].grams)
  const dishes = list.filter(i => i.recipe.course !== 'drink'), drinks = list.filter(i => i.recipe.course === 'drink').filter((i, n, l) => !i.recipe.family || l.findIndex(x => x.recipe.family === i.recipe.family) === n)
  const next = useMemo(() => { if (ready.length) return null; for (let w = addDays(week, 7); w <= kitchen.last; w = addDays(w, 7)) if (kitchen.week(w).larder.size) return w; return null }, [ready.length, week, kitchen])
  const better = useMemo(() => { if (dishes.length) return null; for (let w = addDays(week, 7); w <= kitchen.last; w = addDays(w, 7)) if (ideas(kitchen.recipes, guests, kitchen.week(w).larder, near, w).filter(i => i.share >= ENOUGH && i.recipe.course !== 'drink').length >= 3) return w; return null }, [dishes.length, week, kitchen, guests, near])
  const move = (n: number) => { const w = addDays(week, 7 * n); if (w >= kitchen.first && w <= kitchen.last) { onWeek(w); setAll(false) } }
  const add = async (r: { id: string | null; name: string }, s: Slot) => { const err = await store.saveMeals([{ id: crypto.randomUUID(), on_date: s.day, meal: s.meal, recipe: r.id, name: r.name, ...guests }]); setError(err); if (!err) onSlot(null) }
  const plan = [`Menu, ${fmt(week)} to ${fmt(end)}, for ${guestText(guests)}`, ...weekDays(week).flatMap(d => { const m = meals.filter(x => x.on_date === d); return m.length ? ['', fmt(d, DAY), ...(Object.keys(MEALS) as MealTime[]).flatMap(t => { const x = m.filter(y => y.meal === t); return x.length ? [`${MEALS[t]}: ${x.map(y => y.recipe && kitchen.byId.get(y.recipe)?.name || y.name).join(', ')}`] : [] })] : [] })].join('\n')
  return <>
    <section className="card menu-card">
      <div className="card-head"><div className="week-nav"><button className="btn small" aria-label="Week before" disabled={week <= kitchen.first} onClick={() => move(-1)}>‹</button><h2>{fmt(week)} to {fmt(end, week.slice(0, 4) === kitchen.thisWeek.slice(0, 4) ? undefined : { day: 'numeric', month: 'short', year: 'numeric' })}</h2><button className="btn small" aria-label="Week after" disabled={week >= kitchen.last} onClick={() => move(1)}>›</button>
        <label className="week-jump"><span className="muted small">Go to</span><input type="date" aria-label="Go to the week of" min={kitchen.first} max={addDays(kitchen.last, 6)} value={week} onChange={e => { const w = e.target.value && weekOf(e.target.value); if (w && w >= kitchen.first && w <= kitchen.last) { onWeek(w); setAll(false) } }} /></label>
        {week !== kitchen.thisWeek && <button className="link-btn small" onClick={() => onWeek(kitchen.thisWeek)}>This week</button>}</div>
        {canEdit && <GuestFields guests={guests} onChange={onGuests} />}</div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <h3>From the garden this week</h3>
      {ready.length ? <ul className="plain larder">{ready.map(([k, h]) => <li key={k}><PlantPic crop={cropOf(k)} size={44} /><span><strong>{cropOf(k).name}</strong><span className="small up-text">about {qty(h.grams, 'g')}{!h.fresh && ', from store'}</span>{h.left < h.grams * 0.98 && <span className="muted small up-text">{h.left >= 5 ? `${qty(h.left, 'g')} left` : 'All used'}</span>}</span></li>)}</ul>
        : <p>Nothing is ready to pick or in store.{next ? <> The next is in the week of <button className="link-btn" onClick={() => onWeek(next)}>{fmt(next)}</button>: {[...kitchen.week(next).larder.keys()].slice(0, 4).map(k => cropOf(k).name.toLowerCase()).join(', ')}.</> : onBeds ? <> <button className="link-btn" onClick={onBeds}>Plant the beds</button> and this fills in.</> : ' Once the beds are planted, this fills in.'}</p>}
      {ready.length > 0 && <details className="fold small"><summary>Where these amounts come from</summary><p>They are estimates: the number of plants on your garden plan, times what one usually gives, spread over its picking weeks. The usual amounts come from {YIELD_SOURCES.map((s, i) => <span key={s.url}>{i > 0 && (i === YIELD_SOURCES.length - 1 ? ' and ' : ', ')}<a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></span>)}, and those for herbs, trees and less common crops are our own. Real gardens differ a lot. Each harvest you log with a weight replaces the estimate for that planting.</p></details>}
    </section>
    <div className="menu-bench">
      <section className="card"><div className="card-head"><h2>The menu</h2>{meals.length > 0 && <CopyText label="Copy the menu" text={plan} />}</div>
        <div className="days">{weekDays(week).map(d => <article key={d} className={d === kitchen.today ? 'day-row today' : 'day-row'}><h3>{fmt(d, DAY)}</h3><dl>{(Object.keys(MEALS) as MealTime[]).map(t => { const here = meals.filter(m => m.on_date === d && m.meal === t)
          return <div key={t}><dt>{MEALS[t]}</dt><dd>{here.map(m => { const r = m.recipe ? kitchen.byId.get(m.recipe) : undefined, l = lines.get(m.id)?.filter(x => x.item.crops.length), need = l?.reduce((n, x) => n + x.need, 0) ?? 0, got = l?.reduce((n, x) => n + x.got, 0) ?? 0
            return <span key={m.id} className="dish"><span>{r ? <button className="link-btn" onClick={() => onShow(r.id, m)}>{r.name}</button> : m.name}{need > 0 && <small className="muted">{Math.round(got / need * 100)}% garden{(m.adults !== guests.adults || m.children !== guests.children) && `, for ${guestText(m)}`}</small>}</span>
              {canEdit && <button className="icon-btn" aria-label={`Take ${m.name} off the menu`} onClick={async () => setError(await store.removeMeal(m.id))}>×</button>}</span> })}
            {canEdit && <button className="slot-add" aria-label={`Add to ${MEALS[t].toLowerCase()}, ${fmt(d, DAY)}`} onClick={() => onSlot({ day: d, meal: t })}>+{!here.length && ' Add'}</button>}{!canEdit && !here.length && <span className="muted">–</span>}</dd></div> })}</dl></article>)}</div>
      </section>
      <section className="card ideas"><h2>What to cook</h2><p className="muted small">Only dishes whose main plants your garden has this week, those it can supply best first.</p>
        {dishes.length ? <ul className="plain">{dishes.slice(0, all ? undefined : 6).map(i => <IdeaRow key={i.recipe.id} idea={i} guests={guests} onShow={() => onShow(i.recipe.id)} />)}</ul> : <p>{ready.length ? `What is ready is too little, or not the right mix, for ${guestText(guests)}. The Recipes page has more to choose from.` : 'Nothing yet for this week.'}{better && <> There is more to cook with from the week of <button className="link-btn" onClick={() => onWeek(better)}>{fmt(better, { day: 'numeric', month: 'long' })}</button>.</>}</p>}
        {dishes.length > 6 && <button className="link-btn" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${dishes.length}`}</button>}
        {drinks.length > 0 && <><h3>To drink</h3><ul className="plain">{drinks.slice(0, 4).map(i => <IdeaRow key={i.recipe.id} idea={i} guests={guests} onShow={() => onShow(i.recipe.id)} />)}</ul></>}
      </section>
    </div>
    {meals.length > 0 && <Lists week={week} kitchen={kitchen} guests={guests} />}
    {slot && <SlotPicker slot={slot} list={list} kitchen={kitchen} guests={guests} onClose={() => onSlot(null)} onAdd={r => add(r, slot)} onShow={id => onShow(id)} error={error} />}
  </>
}

/** Choosing a dish for one meal: what the garden suggests first, then everything else, or just a name. */
function SlotPicker({ slot, list, kitchen, guests, onClose, onAdd, onShow, error }: { slot: Slot; list: Idea[]; kitchen: Kitchen; guests: Guests; onClose: () => void; onAdd: (r: { id: string | null; name: string }) => void; onShow: (id: string) => void; error: string | null }) {
  const [find, setFind] = useState(''), q = find.trim().toLowerCase(), hit = (r: Recipe) => !q || r.name.toLowerCase().includes(q) || r.items.some(i => itemName(i).toLowerCase().includes(q))
  const good = list.filter(i => fits(i.recipe, slot.meal) && hit(i.recipe)), rest = kitchen.recipes.filter(r => fits(r, slot.meal) && hit(r) && !good.some(i => i.recipe.id === r.id)).sort((a, b) => a.name.localeCompare(b.name))
  return <Modal title={`${MEALS[slot.meal]}, ${fmt(slot.day, DAY)}`} onClose={onClose}>
    <label className="field"><span>Find a dish, or type your own</span><input type="search" value={find} maxLength={120} onChange={e => setFind(e.target.value)} placeholder="Name or ingredient" /></label>
    {q && <p><button className="btn small" onClick={() => onAdd({ id: null, name: find.trim() })}>Add “{find.trim()}” as it is</button></p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {good.length > 0 && <><h4>From the garden this week</h4><ul className="plain">{good.map(i => <IdeaRow key={i.recipe.id} idea={i} guests={guests} onShow={() => onShow(i.recipe.id)} action={{ label: 'Add', run: () => onAdd(i.recipe) }} />)}</ul></>}
    {rest.length > 0 && <details className="fold" open={!good.length || !!q}><summary>Other recipes, with their main plants bought in</summary><ul className="plain">{rest.map(r => <li key={r.id} className="idea"><button className="up-row" onClick={() => onShow(r.id)}><span><strong>{r.name}</strong><span className="muted small up-text">{[COURSES[r.course], dietText(dietOf(r))].filter(Boolean).join(', ')}</span></span></button><button className="btn small" aria-label={`Add ${r.name}`} onClick={() => onAdd(r)}>Add</button></li>)}</ul></details>}
  </Modal>
}

/** What to pick and what to buy for a week's menu. */
function Lists({ week, kitchen, guests }: { week: string; kitchen: Kitchen; guests: Guests }) {
  const lines = [...kitchen.week(week).lines.values()].flat()
  type Sum = { name: string; unit: Unit; n: number }
  const pick = new Map<string, number>(), buy: Record<'produce' | From | 'own', Map<string, Sum>> = { produce: new Map(), local: new Map(), cupboard: new Map(), own: new Map() }
  const add = (to: Map<string, Sum>, key: string, name: string, unit: Unit, n: number) => to.set(key, { name, unit, n: (to.get(key)?.n ?? 0) + n })
  for (const l of lines) {
    if (l.crop) pick.set(l.crop, (pick.get(l.crop) ?? 0) + l.got)
    if (l.item.crops.length) { const short = l.need - l.got, k = l.crop ?? l.item.crops[0]; if (short > l.need * 0.03) add(buy.produce, k, cropOf(k).name, 'g', short) }
    else if (l.item.pantry) { const x = PANTRY[l.item.pantry]; add(buy[x.from], l.item.pantry, x.name, x.unit, l.need) }
    else if (l.need > 0) add(buy.own, `${itemName(l.item).toLowerCase()}|${l.item.unit}`, itemName(l.item), l.item.unit, l.need)
  }
  const groups = ([['Vegetables, fruit and herbs, organic from local growers', buy.produce], ['From local producers', buy.local], ['Store cupboard, organic where possible', buy.cupboard], ['Other', buy.own]] as const).filter(g => g[1].size)
  const sorted = (m: Map<string, Sum>) => [...m.values()].sort((a, b) => a.name.localeCompare(b.name)), kept = (k: string) => !kitchen.week(week).larder.get(k)?.fresh
  const picks = [...pick].filter(x => x[1] > 0).sort((a, b) => cropOf(a[0]).name.localeCompare(cropOf(b[0]).name)), dates = `${fmt(week)} to ${fmt(addDays(week, 6))}`
  if (!lines.length) return null
  return <section className="card"><div className="menu-lists">
    <div><div className="card-head"><h2>To pick</h2>{picks.length > 0 && <CopyText label="Copy" text={[`To pick, ${dates}`, ...picks.map(([k, n]) => `- ${cropOf(k).name}: ${qty(n, 'g')}${kept(k) ? ' (from store)' : ''}`)].join('\n')} />}</div>
      {picks.length ? <ul className="plain recipe-items">{picks.map(([k, n]) => <li key={k}><PlantPic crop={cropOf(k)} size={36} /><span>{cropOf(k).name}{kept(k) && <small className="muted">from store</small>}</span><strong>{qty(n, 'g')}</strong></li>)}</ul> : <p>The garden has nothing for these dishes this week.</p>}</div>
    <div><div className="card-head"><h2>To buy</h2><CopyText label="Copy" text={[`To buy, ${dates}, for ${guestText(guests)}`, ...groups.flatMap(([t, m]) => ['', t, ...sorted(m).map(x => `- ${x.name}: ${qty(x.n, x.unit)}`)])].join('\n')} /></div>
      {groups.map(([t, m]) => <div key={t}><h4>{t}</h4><ul className="plain recipe-items">{sorted(m).map(x => <li key={x.name}><span>{x.name}</span><strong>{qty(x.n, x.unit)}</strong></li>)}</ul></div>)}</div>
  </div><p className="muted small">For the whole week. Salt, pepper and water are not listed, and the store cupboard may already hold some of this.</p></section>
}

function RecipePage({ drinks, kitchen, larder, guests, week, canEdit, onShow, onNew }: { drinks: boolean; kitchen: Kitchen; larder: Larder; guests: Guests; week: string; canEdit: boolean; onShow: (id: string) => void; onNew: () => void }) {
  const [find, setFind] = useState(''), [course, setCourse] = useState(''), [now, setNow] = useState(false), [vegan, setVegan] = useState(false), [gf, setGf] = useState(false), [kids, setKids] = useState(false), [mine, setMine] = useState(false), [brew, setBrew] = useState(false)
  const pool = kitchen.recipes.filter(r => (r.course === 'drink') === drinks), good = new Map(ideas(pool, guests, larder, new Set(), week).map(i => [i.recipe.id, i])), q = find.trim().toLowerCase()
  const list = pool.filter(r => (!q || r.name.toLowerCase().includes(q) || r.items.some(i => itemName(i).toLowerCase().includes(q) || i.crops.some(k => cropOf(k).name.toLowerCase().includes(q)))) && (!course || r.course === course) && (!now || good.has(r.id)) && (!kids || (r.easy && r.child !== 0)) && (!mine || r.own) && (!brew || r.family === 'kombucha') && (!vegan || dietOf(r).vegan) && (!gf || dietOf(r).glutenFree))
    .sort((a, b) => (good.get(b.id)?.share ?? -1) - (good.get(a.id)?.share ?? -1) || a.name.localeCompare(b.name))
  const chip = (on: boolean, set: (v: boolean) => void, label: string) => <button className={`toggle ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => set(!on)}>{label}</button>
  return <section className="card"><div className="card-head"><div><h2>{drinks ? 'Drinks' : 'Recipes'}</h2><span className="muted small">{drinks ? 'From the garden to the jug, with no alcohol added' : 'Vegetable-led, and written around what this garden can grow'}</span></div>{canEdit && <button className="btn small primary" onClick={onNew}>{drinks ? '+ Drink' : '+ Recipe'}</button>}</div>
    <div className="filters"><label className="field"><span>Find by name or plant</span><input type="search" value={find} onChange={e => setFind(e.target.value)} placeholder={drinks ? 'e.g. apple' : 'e.g. courgette'} /></label>
      {!drinks && <label className="field"><span>Kind</span><select value={course} onChange={e => setCourse(e.target.value)}><option value="">Any</option>{Object.entries(COURSES).filter(([k]) => k !== 'drink').map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>}</div>
    <div className="toggles">{chip(now, setNow, `Ready in the week of ${fmt(week)} (${good.size})`)}{drinks && chip(brew, setBrew, 'Kombucha')}{chip(kids, setKids, 'Easy for children')}{chip(vegan, setVegan, 'Vegan')}{chip(gf, setGf, 'Gluten free')}{pool.some(r => r.own) && chip(mine, setMine, 'Yours')}</div>
    <p className="muted small">{list.length} of {pool.length}. The strip shows the months in which your garden has the main plants.</p>
    <ul className="plain recipe-grid">{list.map(r => { const k = good.get(r.id)?.lines.find(l => l.item.main && l.crop)?.crop ?? lead(r)?.crops[0], m = kitchen.months(r)
      return <li key={r.id}><button className="up-row" onClick={() => onShow(r.id)}>{k && <PlantPic crop={cropOf(k)} size={64} />}<span><strong>{r.name}</strong><span className="muted small up-text">{[!drinks && COURSES[r.course], dietText(dietOf(r)), r.easy && 'easy for children', r.own && 'yours'].filter(Boolean).join(', ')}</span>
        {m.size ? <MonthStrip months={m} small /> : <span className="small up-text muted">{r.items.some(i => i.main) ? 'Main plants not in the garden' : 'Needs nothing from the garden'}</span>}</span></button></li> })}</ul>
    {!list.length && <div className="empty">Nothing matches all of that. Try removing a filter.</div>}
    <p className="muted small">{drinks ? '' : 'Traditional dishes were checked against published recipes, which are linked. '}The kitchen hasn't cooked these yet, so try each one small first and save your changes.</p>
  </section>
}
