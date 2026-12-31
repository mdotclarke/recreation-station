import { useMemo } from 'react'
import { useRows } from '../lib/data'
import { supabase } from '../lib/supabase'
import type { Bed } from '../lib/types'
import type { Recipe } from './menu/recipes'
import { DEFAULT_SETTINGS, type Feature, type Find, type GardenSettings, type GardenStore, type LogEntry, type Meal, type Plant, type PlantSet, type Seed } from './types'

/** The planner's data in the team database. The tables come from supabase/garden-planner.sql. */
export function useGardenStore(): GardenStore {
  const beds = useRows<Bed>('garden_beds', 'sort')
  const plants = useRows<Plant>('garden_plants', 'planted_on')
  const settings = useRows<GardenSettings>('garden_settings')

  const picks = useRows<{ crop: string }>('garden_picks', 'added_at')
  const log = useRows<LogEntry>('garden_log', 'on_date')
  const features = useRows<Feature>('garden_features')
  const seeds = useRows<Seed>('garden_seeds', 'crop')
  const sets = useRows<PlantSet>('garden_sets', 'sort')
  const finds = useRows<Find>('garden_finds', 'on_date')
  const meals = useRows<Meal>('garden_meals', 'on_date')
  const recipes = useRows<{ id: string; data: Omit<Recipe, 'id'> }>('garden_recipes', 'id')
  const own = useMemo(() => recipes.rows.map(r => ({ ...r.data, id: r.id })), [recipes.rows])

  const site = useMemo(() => ({ ...DEFAULT_SETTINGS, ...settings.rows[0] }), [settings.rows])

  const run = async (q: PromiseLike<{ error: { message: string } | null }>, reload: () => Promise<void>) => {
    const { error } = await q
    if (error) return error.message
    await reload()
    return null
  }
  const bedsT = () => supabase.from('garden_beds'), plantsT = () => supabase.from('garden_plants')
  return {
    beds: beds.rows, plants: plants.rows, settings: site,
    picks: picks.rows.map(p => p.crop), log: log.rows, features: features.rows, seeds: seeds.rows, sets: sets.rows, finds: finds.rows, meals: meals.rows, recipes: own,
    loading: beds.loading || plants.loading || settings.loading || picks.loading || log.loading || features.loading || seeds.loading || sets.loading || finds.loading || meals.loading || recipes.loading,
    error: beds.error ?? plants.error ?? settings.error ?? picks.error ?? log.error ?? features.error ?? seeds.error ?? sets.error ?? finds.error ?? meals.error ?? recipes.error,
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
    saveSettings: s => run(supabase.from('garden_settings').upsert({ id: 1, zone: s.zone, last_frost: s.last_frost, first_frost: s.first_frost, plot_w: s.plot_w, plot_h: s.plot_h, north: s.north, lat: s.lat, lon: s.lon, rotation: s.rotation }), settings.reload),
    addLog: e => run(supabase.from('garden_log').insert(e), log.reload),
    removeLog: ids => run(supabase.from('garden_log').delete().in('id', ids), log.reload),
    saveFeature: f => run(supabase.from('garden_features').upsert(f), features.reload),
    removeFeature: id => run(supabase.from('garden_features').delete().eq('id', id), features.reload),
    saveSeed: s => run(supabase.from('garden_seeds').upsert(s), seeds.reload),
    removeSeed: id => run(supabase.from('garden_seeds').delete().eq('id', id), seeds.reload),
    saveSet: s => run(supabase.from('garden_sets').upsert(s), sets.reload),
    removeSet: id => run(supabase.from('garden_sets').delete().eq('id', id), sets.reload),
    saveFind: f => run(supabase.from('garden_finds').upsert(f), finds.reload),
    removeFind: id => run(supabase.from('garden_finds').delete().eq('id', id), finds.reload),
    saveMeals: m => run(supabase.from('garden_meals').upsert(m), meals.reload),
    removeMeal: id => run(supabase.from('garden_meals').delete().eq('id', id), meals.reload),
    saveRecipe: ({ id, ...data }) => run(supabase.from('garden_recipes').upsert({ id, data }), recipes.reload),
    removeRecipe: id => run(supabase.from('garden_recipes').delete().eq('id', id), recipes.reload),
  }
}
