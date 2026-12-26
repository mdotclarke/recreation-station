import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Area, AreaMember, Person, Phase, Task } from './types'

type Data = {
  session: Session
  me: Person | null
  people: Person[]
  areas: Area[]
  members: AreaMember[]
  phases: Phase[]
  tasks: Task[]
  loading: boolean
  error: string | null
  reload: () => Promise<void>
  person: (id: string | null) => Person | undefined
  area: (id: string | null) => Area | undefined
  canEditArea: (id: string | null) => boolean
}

const Ctx = createContext<Data | null>(null)

export function DataProvider({ session, children }: { session: Session; children: ReactNode }) {
  const [state, setState] = useState({
    me: null as Person | null, people: [] as Person[], areas: [] as Area[], members: [] as AreaMember[],
    phases: [] as Phase[], tasks: [] as Task[], loading: true, error: null as string | null,
  })

  const reload = useCallback(async () => {
    const [p, a, m, ph, t] = await Promise.all([
      supabase.from('people').select('*').order('full_name'),
      supabase.from('areas').select('*').order('sort'),
      supabase.from('area_members').select('*'),
      supabase.from('phases').select('*').order('starts_on'),
      supabase.from('tasks').select('*').order('due_date', { nullsFirst: false }),
    ])
    const err = p.error || a.error || m.error || ph.error || t.error
    const people = (p.data ?? []) as Person[]
    setState({
      me: people.find(x => x.user_id === session.user.id) ?? null,
      people, areas: (a.data ?? []) as Area[], members: (m.data ?? []) as AreaMember[],
      phases: (ph.data ?? []) as Phase[], tasks: (t.data ?? []) as Task[],
      loading: false, error: err ? err.message : null,
    })
  }, [session.user.id])

  useEffect(() => { reload() }, [reload])

  const person = (id: string | null) => state.people.find(p => p.id === id)
  const area = (id: string | null) => state.areas.find(a => a.id === id)
  const canEditArea = (id: string | null) => {
    const me = state.me
    if (!me) return false
    if (me.is_admin) return true
    if (!id) return false
    return area(id)?.lead_id === me.id || state.members.some(m => m.area_id === id && m.person_id === me.id)
  }

  return <Ctx.Provider value={{ session, ...state, reload, person, area, canEditArea }}>{children}</Ctx.Provider>
}

export function useData(): Data {
  const v = useContext(Ctx)
  if (!v) throw new Error('useData outside provider')
  return v
}

/** Load rows from one table, with a reload function. */
export function useRows<T>(table: string, order?: string) {
  const [rows, setRows] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const load = useCallback(async () => {
    let q = supabase.from(table).select('*')
    if (order) q = q.order(order)
    const { data, error } = await q
    setError(error?.message ?? null)
    setRows((data ?? []) as T[])
    setLoading(false)
  }, [table, order])
  useEffect(() => { load() }, [load])
  return { rows, loading, error, reload: load }
}
