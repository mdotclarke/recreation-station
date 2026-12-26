import type { Bed } from '../lib/types'
import type { Method } from './crops'
import { zoneOf, type ZoneId } from './zones'

/** Garden beds are planted on a grid of 30 cm squares. */
export const CELL_M = 0.3

export type Plant = {
  id: string; bed_id: string; crop: string; variety: string | null; col: number; row: number
  method: Method; planted_on: string; packet_days: number | null; notes: string | null; finished_on: string | null
}
export type NewPlant = Omit<Plant, 'id'>
export type GardenSettings = {
  /** Sets how warm the year is, and the starting point for the frost dates. */
  zone: ZoneId
  /** Average last spring frost and first autumn frost, as MM-DD. */
  last_frost: string; first_frost: string
}
export const settingsFor = (id: ZoneId): GardenSettings => {
  const z = zoneOf(id)
  return { zone: z.id, last_frost: z.last_frost, first_frost: z.first_frost }
}
/** Our best guess for the site until someone there confirms it: a valley in the Ardèche mountains. */
export const DEFAULT_SETTINGS = settingsFor('8a')

/** Each write resolves to an error message, or null when it worked. */
export type Result = Promise<string | null>
export type GardenStore = {
  beds: Bed[]; plants: Plant[]; settings: GardenSettings
  /** Catalogue plants saved for later, by key. */
  picks: string[]
  loading: boolean; error: string | null
  addBed: (b: Omit<Bed, 'id'>) => Result
  updateBed: (id: string, patch: Partial<Bed>) => Result
  removeBed: (id: string) => Result
  addPlants: (p: NewPlant[]) => Result
  updatePlants: (ids: string[], patch: Partial<NewPlant>) => Result
  removePlants: (ids: string[]) => Result
  setPick: (key: string, on: boolean) => Result
  saveSettings: (s: GardenSettings) => Result
}

export type MeasuredBed = Bed & { length_m: number; width_m: number }
export const isMeasured = (b: Bed): b is MeasuredBed => !!b.length_m && !!b.width_m
export const gridOf = (b: { length_m: number; width_m: number }) => ({
  cols: Math.max(1, Math.floor(b.length_m / CELL_M + 0.01)),
  rows: Math.max(1, Math.floor(b.width_m / CELL_M + 0.01)),
})
