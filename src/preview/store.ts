import { useEffect, useMemo, useRef, useState } from 'react'
import type { Bed } from '../lib/types'
import { DEFAULT_SETTINGS, type Feature, type Find, type GardenSettings, type GardenStore, type LogEntry, type Meal, type NewPlant, type Plant, type PlantSet, type Seed } from '../garden/types'
import type { Recipe } from '../garden/menu/recipes'
import { weekOf } from '../garden/menu/weeks'
import { sampleBeds, samplePlants } from './samples'

/** The few parts of the claude.ai page database that the preview uses. */
type Snap = { id: string; exists: boolean; data: () => Record<string, unknown> | undefined }
type Meta = { metadata: { fromCache: boolean } }
type Doc = { set: (d: object) => Promise<void>; delete: () => Promise<void>; onSnapshot: (n: (s: Snap & Meta) => void, e: (x: { message: string }) => void) => () => void }
type Db = { doc: (p: string) => Doc; collection: (p: string) => { onSnapshot: (n: (s: { docs: Snap[] } & Meta) => void, e: (x: { message: string }) => void) => () => void } }
declare global { interface Window { claude?: { use: (n: string) => Promise<unknown> } } }

export type PreviewMode = 'connecting' | 'saved' | 'unsaved'

/**
 * Lets the planner run without the team database. On claude.ai it saves to the page's own storage
 * (one document per bed, one per bed's plants, one per month of the log, one per week of the menu, one per wild find or recipe, and a few single ones).
 * Anywhere else it keeps changes until reload.
 */
export function usePreviewStore(): { store: GardenStore; mode: PreviewMode } {
  const [beds, setBeds] = useState<Bed[] | null>(null)
  const [byBed, setByBed] = useState<Record<string, Plant[]> | null>(null)
  const [settings, setSettings] = useState<GardenSettings>(DEFAULT_SETTINGS)
  const [picks, setPicks] = useState<string[]>([])
  /** The log by month, such as 2027-05. */
  const [log, setLog] = useState<Record<string, LogEntry[]>>({})
  const [features, setFeatures] = useState<Feature[]>([])
  const [seeds, setSeeds] = useState<Seed[]>([])
  const [sets, showSets] = useState<PlantSet[]>([])
  const [finds, setFinds] = useState<Find[]>([])
  /** The menu by week, under its Monday. */
  const [menu, setMenu] = useState<Record<string, Meal[]>>({})
  const [recipes, setRecipes] = useState<Recipe[]>([])
  /** The sets as last changed here, so that quick changes one after another build on each other. */
  const lastSets = useRef<PlantSet[]>([])
  const setSets = (l: PlantSet[]) => { lastSets.current = l; showSets(l) }
  const [mode, setMode] = useState<PreviewMode>('connecting')
  const [error, setError] = useState<string | null>(null)
  const db = useRef<Db | null>(null)
  /** Collections confirmed by the server, so that a stale saved copy never overwrites newer plants. */
  const fresh = useRef(new Set<string>())

  useEffect(() => {
    let live = true
    const stops: (() => void)[] = []
    const start = async () => {
      const d = window.claude ? await window.claude.use('db') as Db | null : null
      if (!live) return
      if (!d) {
        setBeds(sampleBeds); setMode('unsaved')
        setByBed(Object.fromEntries(sampleBeds.map(b => [b.id, samplePlants.filter(p => p.bed_id === b.id)])))
        return
      }
      db.current = d
      const lost = (e: { message: string }) => { fresh.current.clear(); setError(e.message) }
      const seen = (name: string, s: Meta) => { if (!s.metadata.fromCache) fresh.current.add(name) }
      stops.push(d.collection('beds').onSnapshot(s => { seen('beds', s); setBeds(s.docs.map(x => ({ ...x.data(), id: x.id }) as Bed).sort((a, b) => a.sort - b.sort)) }, lost))
      stops.push(d.collection('bedplants').onSnapshot(s => { seen('plants', s); setByBed(Object.fromEntries(s.docs.map(x => [x.id, (x.data()?.plants ?? []) as Plant[]]))) }, lost))
      stops.push(d.doc('garden/settings').onSnapshot(s => { if (s.exists) setSettings({ ...DEFAULT_SETTINGS, ...s.data() }) }, lost))
      stops.push(d.doc('garden/picks').onSnapshot(s => { seen('picks', s); setPicks((s.data()?.keys ?? []) as string[]) }, lost))
      stops.push(d.collection('log').onSnapshot(s => { seen('log', s); setLog(Object.fromEntries(s.docs.map(x => [x.id, (x.data()?.entries ?? []) as LogEntry[]]))) }, lost))
      stops.push(d.doc('garden/features').onSnapshot(s => { seen('features', s); setFeatures((s.data()?.list ?? []) as Feature[]) }, lost))
      stops.push(d.doc('garden/seeds').onSnapshot(s => { seen('seeds', s); setSeeds((s.data()?.list ?? []) as Seed[]) }, lost))
      stops.push(d.doc('garden/sets').onSnapshot(s => { seen('sets', s); setSets((s.data()?.list ?? []) as PlantSet[]) }, lost))
      stops.push(d.collection('finds').onSnapshot(s => { seen('finds', s); setFinds(s.docs.map(x => ({ ...x.data(), id: x.id }) as Find)) }, lost))
      stops.push(d.collection('meals').onSnapshot(s => { seen('meals', s); setMenu(Object.fromEntries(s.docs.map(x => [x.id, (x.data()?.list ?? []) as Meal[]]))) }, lost))
      stops.push(d.collection('recipes').onSnapshot(s => { seen('recipes', s); setRecipes(s.docs.map(x => ({ ...x.data(), id: x.id }) as Recipe)) }, lost))
      setMode('saved')
    }
    start()
    return () => { live = false; stops.forEach(s => s()) }
  }, [])

  const write = async (local: () => void, remote: (d: Db) => Promise<unknown>) => {
    if (!db.current) { local(); return null }
    if (fresh.current.size < 10) return 'Still connecting. Try again in a moment.'
    try { await remote(db.current); return null }
    catch (e) { return `That didn't save: ${(e as { message?: string }).message ?? 'unknown problem'}` }
  }
  const all = byBed ?? {}
  const plants = useMemo(() => Object.values(byBed ?? {}).flat(), [byBed]), entries = useMemo(() => Object.values(log).flat(), [log]), meals = useMemo(() => Object.values(menu).flat(), [menu])
  const putPlants = (changes: Record<string, Plant[]>) => write(
    () => setByBed(x => ({ ...x, ...changes })),
    d => Promise.all(Object.entries(changes).map(([id, plants]) => d.doc(`bedplants/${id}`).set({ plants }))))
  const change = (ids: string[], f: (p: Plant) => Plant[]) => putPlants(Object.fromEntries(Object.entries(all)
    .filter(([, l]) => l.some(p => ids.includes(p.id))).map(([id, l]) => [id, l.flatMap(p => ids.includes(p.id) ? f(p) : [p])])))
  const putBed = (b: Bed) => write(() => setBeds(l => [...(l ?? []).filter(x => x.id !== b.id), b].sort((a, c) => a.sort - c.sort)), d => d.doc(`beds/${b.id}`).set(b))

  const putLog = (changes: Record<string, LogEntry[]>) => write(
    () => setLog(x => ({ ...x, ...changes })),
    d => Promise.all(Object.entries(changes).map(([month, entries]) => d.doc(`log/${month}`).set({ entries }))))
  const putMeals = (changes: Record<string, Meal[]>) => write(
    () => setMenu(x => ({ ...x, ...changes })),
    d => Promise.all(Object.entries(changes).map(([week, list]) => d.doc(`meals/${week}`).set({ list }))))
  const putFeatures = (list: Feature[]) => write(() => setFeatures(list), d => d.doc('garden/features').set({ list }))
  const putSeeds = (list: Seed[]) => write(() => setSeeds(list), d => d.doc('garden/seeds').set({ list }))
  const putSets = async (list: PlantSet[]) => {
    const before = lastSets.current
    setSets(list)
    const err = await write(() => {}, d => d.doc('garden/sets').set({ list }))
    if (err) setSets(before)
    return err
  }

  return { mode, store: {
    beds: beds ?? [], plants, settings, picks, features, seeds, sets, finds, meals, recipes, log: entries, loading: !error && (!beds || !byBed), error: null,
    addBed: b => putBed({ ...b, id: crypto.randomUUID() }),
    updateBed: async (id, patch) => { const b = beds?.find(x => x.id === id); return b ? putBed({ ...b, ...patch }) : 'That bed is gone.' },
    removeBed: id => write(
      () => { setBeds(l => (l ?? []).filter(b => b.id !== id)); setByBed(x => ({ ...x, [id]: [] })) },
      async d => { await d.doc(`beds/${id}`).delete(); await d.doc(`bedplants/${id}`).delete() }),
    arrangeBeds: (list, remove, moved = []) => {
      const ids = new Set(moved.map(p => p.id)), next: Record<string, Plant[]> = {}
      for (const bed of moved.length ? new Set([...Object.keys(all), ...moved.map(p => p.bed_id)]) : [])
        if (!remove.includes(bed)) next[bed] = [...(all[bed] ?? []).filter(p => !ids.has(p.id)), ...moved.filter(p => p.bed_id === bed)]
      return write(
        () => {
          setBeds(l => [...(l ?? []).filter(b => !remove.includes(b.id) && !list.some(x => x.id === b.id)), ...list].sort((a, c) => a.sort - c.sort))
          setByBed(x => { const y = { ...x, ...next }; for (const id of remove) delete y[id]; return y })
        },
        async d => {
          // Plants reach their new beds before any old bed goes.
          await Promise.all([...list.map(b => d.doc(`beds/${b.id}`).set(b)), ...Object.entries(next).map(([id, plants]) => d.doc(`bedplants/${id}`).set({ plants }))])
          await Promise.all(remove.flatMap(id => [d.doc(`beds/${id}`).delete(), d.doc(`bedplants/${id}`).delete()]))
        })
    },
    addPlants: (rows: NewPlant[]) => {
      const id = rows[0].bed_id
      return putPlants({ [id]: [...all[id] ?? [], ...rows.map(r => ({ ...r, id: crypto.randomUUID(), created_at: new Date().toISOString() }))] })
    },
    updatePlants: (ids, patch) => change(ids, p => [{ ...p, ...patch }]),
    removePlants: ids => change(ids, () => []),
    setPick: (key, on) => {
      const keys = [...picks.filter(k => k !== key), ...on ? [key] : []]
      return write(() => setPicks(keys), d => d.doc('garden/picks').set({ keys }))
    },
    saveSettings: ({ learned: _learned, ...s }) => write(() => setSettings(s), d => d.doc('garden/settings').set(s)),
    addLog: rows => {
      const next: Record<string, LogEntry[]> = {}
      for (const r of rows) { const m = r.on_date.slice(0, 7); next[m] = [...next[m] ?? log[m] ?? [], { ...r, id: crypto.randomUUID() }] }
      return putLog(next)
    },
    removeLog: ids => putLog(Object.fromEntries(Object.entries(log).filter(([, l]) => l.some(e => ids.includes(e.id))).map(([m, l]) => [m, l.filter(e => !ids.includes(e.id))]))),
    saveFeature: f => putFeatures([...features.filter(x => x.id !== f.id), f]),
    removeFeature: id => putFeatures(features.filter(x => x.id !== id)),
    saveSeed: s => putSeeds([...seeds.filter(x => x.id !== s.id), s]),
    removeSeed: id => putSeeds(seeds.filter(x => x.id !== id)),
    saveSet: s => putSets([...lastSets.current.filter(x => x.id !== s.id), s].sort((a, b) => a.sort - b.sort)),
    removeSet: id => putSets(lastSets.current.filter(x => x.id !== id)),
    saveFind: f => write(() => setFinds(l => [...l.filter(x => x.id !== f.id), f]), d => d.doc(`finds/${f.id}`).set(f)),
    removeFind: id => write(() => setFinds(l => l.filter(x => x.id !== id)), d => d.doc(`finds/${id}`).delete()),
    saveMeals: list => {
      const ids = new Set(list.map(m => m.id)), next: Record<string, Meal[]> = {}
      // A dish moved to another week leaves the one it was in.
      for (const [w, l] of Object.entries(menu)) if (l.some(m => ids.has(m.id))) next[w] = l.filter(m => !ids.has(m.id))
      for (const m of list) { const w = weekOf(m.on_date); next[w] = [...next[w] ?? menu[w] ?? [], m] }
      return putMeals(next)
    },
    removeMeal: id => putMeals(Object.fromEntries(Object.entries(menu).filter(([, l]) => l.some(m => m.id === id)).map(([w, l]) => [w, l.filter(m => m.id !== id)]))),
    saveRecipe: r => write(() => setRecipes(l => [...l.filter(x => x.id !== r.id), r]), d => d.doc(`recipes/${r.id}`).set(r)),
    removeRecipe: id => write(() => setRecipes(l => l.filter(x => x.id !== id)), d => d.doc(`recipes/${id}`).delete()),
  } }
}
