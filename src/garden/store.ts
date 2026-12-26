import { useRows } from '../lib/data'
import { supabase } from '../lib/supabase'
import type { Bed } from '../lib/types'
import { DEFAULT_SETTINGS, type GardenSettings, type GardenStore, type Plant } from './types'

/** The planner's data in the team database. The tables come from supabase/garden-planner.sql. */
export function useGardenStore(): GardenStore {
  const beds = useRows<Bed>('garden_beds', 'sort')
  const plants = useRows<Plant>('garden_plants', 'planted_on')
  const settings = useRows<GardenSettings>('garden_settings')

  const picks = useRows<{ crop: string }>('garden_picks', 'added_at')

  const run = async (q: PromiseLike<{ error: { message: string } | null }>, reload: () => Promise<void>) => {
    const { error } = await q
    if (error) return error.message
    await reload()
    return null
  }
  const bedsT = () => supabase.from('garden_beds'), plantsT = () => supabase.from('garden_plants')
  return {
    beds: beds.rows, plants: plants.rows, settings: settings.rows[0] ?? DEFAULT_SETTINGS,
    picks: picks.rows.map(p => p.crop),
    loading: beds.loading || plants.loading || settings.loading || picks.loading,
    error: beds.error ?? plants.error ?? settings.error ?? picks.error,
    addBed: b => run(bedsT().insert(b), beds.reload),
    updateBed: (id, patch) => run(bedsT().update(patch).eq('id', id), beds.reload),
    removeBed: async id => {
      const err = await run(bedsT().delete().eq('id', id), beds.reload)
      if (!err) await plants.reload()
      return err
    },
    arrangeBeds: async (list, remove, moved = []) => {
      // Beds first, then plants, then removals, because a removed bed takes the plants still in it along.
      let err = await run(bedsT().upsert(list, { defaultToNull: false }), beds.reload)
      if (!err && moved.length) err = await run(plantsT().upsert(moved, { defaultToNull: false }), plants.reload)
      return err || !remove.length ? err : run(bedsT().delete().in('id', remove), beds.reload)
    },
    addPlants: p => run(plantsT().insert(p), plants.reload),
    updatePlants: (ids, patch) => run(plantsT().update(patch).in('id', ids), plants.reload),
    removePlants: ids => run(plantsT().delete().in('id', ids), plants.reload),
    setPick: (crop, on) => run(on ? supabase.from('garden_picks').upsert({ crop }) : supabase.from('garden_picks').delete().eq('crop', crop), picks.reload),
    saveSettings: s => run(supabase.from('garden_settings').upsert({ id: 1, zone: s.zone, last_frost: s.last_frost, first_frost: s.first_frost, plot_w: s.plot_w, plot_h: s.plot_h }), settings.reload),
  }
}
