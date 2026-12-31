import type { Bed } from '../lib/types'
import type { Method } from './crops'
import type { MealTime, Recipe } from './menu/recipes'
import { zoneOf, type ZoneId } from './zones'

/** Plant positions are saved in steps of 30 cm: col 1.5 is half a step past the second one. */
export const CELL_M = 0.3

export type Plant = {
  id: string; bed_id: string; crop: string; variety: string | null; col: number; row: number
  method: Method; planted_on: string; packet_days: number | null; notes: string | null; finished_on: string | null
  /** When it was put on the plan. Missing for plants saved before this was kept. */
  created_at?: string
}
export type NewPlant = Omit<Plant, 'id' | 'created_at'>

/** Something that happened in the garden: a job ticked off, a harvest, a watering or a fall of rain. */
export type LogEntry = {
  id: string; kind: 'done' | 'harvest' | 'water' | 'rain'; on_date: string
  /** The job this finishes, as its step key. On a harvest it marks the first picking of a season. */
  step: string | null
  plant_ids: string[]; crop: string | null; variety: string | null; bed_id: string | null
  /** Harvests in `unit`, rain in mm. */
  amount: number | null; unit: string | null; note: string | null
}
export type NewLog = Omit<LogEntry, 'id'>

export type FeatureKind = 'path' | 'tree' | 'hedge' | 'building' | 'water' | 'compost'
/** Something on the plan that isn't a bed. Measurements in metres, from its top left corner. */
export type Feature = { id: string; kind: FeatureKind; name: string | null; x_m: number; y_m: number; w_m: number; h_m: number; /** How tall it is, for its shade. */ tall_m: number; /** What a tree or hedge gives, from the catalogue. */ crop?: string | null }

/** What is in the seed box. `id` is the crop and variety together. */
export type Seed = { id: string; crop: string; variety: string | null; have: boolean; amount: string | null; /** Year on the packet. */ use_by: number | null }

/** What the garden's own harvests say about each crop's timing. */
export type Learned = {
  /** Real first harvests, by plant id. */
  firsts: Record<string, string>
  /** `pace` stretches the growing time (1.1 is 10% slower). `days` moves a fixed season. `n` harvests taught it. */
  crops: Record<string, { pace: number; days: number; n: number }>
}
export type GardenSettings = {
  /** Sets how warm the year is, and the starting point for the frost dates. */
  zone: ZoneId
  /** Average last spring frost and first autumn frost, as MM-DD. */
  last_frost: string; first_frost: string
  /** The growing space the beds sit in, in metres. Null until someone sets it. */
  plot_w: number | null; plot_h: number | null
  /** Compass bearing of the top of the plan, in degrees. 0 is north. */
  north: number
  /** Where the garden is, for live weather. Null until someone sets it. */
  lat: number | null; lon: number | null
  /** Changes made by hand to the rotation plan: for each year, whose crops each bed takes. */
  rotation: Record<string, Record<string, string>>
  /** Worked out from the log each time, and never saved. */
  learned?: Learned
}
export const settingsFor = (id: ZoneId): GardenSettings => {
  const z = zoneOf(id)
  return { zone: z.id, last_frost: z.last_frost, first_frost: z.first_frost, plot_w: null, plot_h: null, north: 0, lat: null, lon: null, rotation: {} }
}
/** Our best guess for the site until someone there confirms it: a valley in the Ardèche mountains. */
export const DEFAULT_SETTINGS = settingsFor('8a')

/** Somewhere a wild plant or mushroom was found. `what` is a key from the wild guide, or empty for something else, named in `name`. */
export type Find = { id: string; what: string; name: string; on_date: string; note: string; lat: number; lon: number }

/** Plants kept together under a name, such as Spring. A plant can be in several. */
export type PlantSet = { id: string; name: string; crops: string[]; sort: number }

/** A dish on the menu. `recipe` is empty for something without a recipe here, such as leftovers. */
export type Meal = { id: string; on_date: string; meal: MealTime; recipe: string | null; name: string; adults: number; children: number }

/** Each write resolves to an error message, or null when it worked. */
export type Result = Promise<string | null>
export type GardenStore = {
  beds: Bed[]; plants: Plant[]; settings: GardenSettings
  /** Catalogue plants saved for later, by key. */
  picks: string[]
  sets: PlantSet[]
  finds: Find[]
  meals: Meal[]
  /** The team's own recipes, and its versions of the built-in ones, which share their id. */
  recipes: Recipe[]
  log: LogEntry[]; features: Feature[]; seeds: Seed[]
  loading: boolean; error: string | null
  addBed: (b: Omit<Bed, 'id'>) => Result
  updateBed: (id: string, patch: Partial<Bed>) => Result
  removeBed: (id: string) => Result
  /** Saves several beds at once, adding new ones, and removes the listed ones. Plants given are saved in their new places first. */
  arrangeBeds: (beds: Bed[], remove: string[], moved?: Plant[]) => Result
  addPlants: (p: NewPlant[]) => Result
  updatePlants: (ids: string[], patch: Partial<NewPlant>) => Result
  removePlants: (ids: string[]) => Result
  setPick: (key: string, on: boolean) => Result
  saveSettings: (s: GardenSettings) => Result
  addLog: (e: NewLog[]) => Result
  removeLog: (ids: string[]) => Result
  /** Adds it, or replaces the one with the same id. */
  saveFeature: (f: Feature) => Result
  removeFeature: (id: string) => Result
  saveSeed: (s: Seed) => Result
  removeSeed: (id: string) => Result
  saveSet: (s: PlantSet) => Result
  removeSet: (id: string) => Result
  saveFind: (f: Find) => Result
  removeFind: (id: string) => Result
  /** Adds them, or replaces those with the same id. */
  saveMeals: (m: Meal[]) => Result
  removeMeal: (id: string) => Result
  saveRecipe: (r: Recipe) => Result
  removeRecipe: (id: string) => Result
}

export type MeasuredBed = Bed & { length_m: number; width_m: number }
export const isMeasured = (b: Bed): b is MeasuredBed => !!b.length_m && !!b.width_m
/** Where a plant's middle sits, in metres along and across its bed. */
export const spotAt = (p: { col: number; row: number }) => ({ along: (p.col + 0.5) * CELL_M, across: (p.row + 0.5) * CELL_M })
/** The size a bed needs so that none of these plants ends up outside it. */
export const roomFor = (plants: Plant[]) => ({
  length: Math.max(0.3, ...plants.map(p => spotAt(p).along + 0.1)), width: Math.max(0.3, ...plants.map(p => spotAt(p).across + 0.1)),
})
/** The space a bed takes up on the plan, across and down. */
export const footprint = (b: { length_m: number; width_m: number; rotated: boolean }) => b.rotated ? { w: b.width_m, h: b.length_m } : { w: b.length_m, h: b.width_m }
