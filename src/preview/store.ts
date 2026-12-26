import { useEffect, useRef, useState } from 'react'
import type { Bed } from '../lib/types'
import { DEFAULT_SETTINGS, type GardenSettings, type GardenStore, type NewPlant, type Plant } from '../garden/types'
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
 * (one document per bed, and one per bed's plants). Anywhere else it keeps changes until reload.
 */
export function usePreviewStore(): { store: GardenStore; mode: PreviewMode } {
  const [beds, setBeds] = useState<Bed[] | null>(null)
  const [byBed, setByBed] = useState<Record<string, Plant[]> | null>(null)
  const [settings, setSettings] = useState<GardenSettings>(DEFAULT_SETTINGS)
  const [picks, setPicks] = useState<string[]>([])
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
      setMode('saved')
    }
    start()
    return () => { live = false; stops.forEach(s => s()) }
  }, [])

  const write = async (local: () => void, remote: (d: Db) => Promise<unknown>) => {
    if (!db.current) { local(); return null }
    if (fresh.current.size < 3) return 'Still connecting. Try again in a moment.'
    try { await remote(db.current); return null }
    catch (e) { return `That didn't save: ${(e as { message?: string }).message ?? 'unknown problem'}` }
  }
  const all = byBed ?? {}
  const putPlants = (changes: Record<string, Plant[]>) => write(
    () => setByBed(x => ({ ...x, ...changes })),
    d => Promise.all(Object.entries(changes).map(([id, plants]) => d.doc(`bedplants/${id}`).set({ plants }))))
  const change = (ids: string[], f: (p: Plant) => Plant[]) => putPlants(Object.fromEntries(Object.entries(all)
    .filter(([, l]) => l.some(p => ids.includes(p.id))).map(([id, l]) => [id, l.flatMap(p => ids.includes(p.id) ? f(p) : [p])])))
  const putBed = (b: Bed) => write(() => setBeds(l => [...(l ?? []).filter(x => x.id !== b.id), b].sort((a, c) => a.sort - c.sort)), d => d.doc(`beds/${b.id}`).set(b))

  return { mode, store: {
    beds: beds ?? [], plants: Object.values(all).flat(), settings, picks, loading: !error && (!beds || !byBed), error: null,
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
      return putPlants({ [id]: [...all[id] ?? [], ...rows.map(r => ({ ...r, id: crypto.randomUUID() }))] })
    },
    updatePlants: (ids, patch) => change(ids, p => [{ ...p, ...patch }]),
    removePlants: ids => change(ids, () => []),
    setPick: (key, on) => {
      const keys = [...picks.filter(k => k !== key), ...on ? [key] : []]
      return write(() => setPicks(keys), d => d.doc('garden/picks').set({ keys }))
    },
    saveSettings: s => write(() => setSettings(s), d => d.doc('garden/settings').set(s)),
  } }
}
