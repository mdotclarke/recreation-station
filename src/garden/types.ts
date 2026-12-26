import type { Bed } from '../lib/types'
import type { Method } from './crops'

/** Garden beds are planted on a grid of 30 cm squares. */
export const CELL_M = 0.3

export type Plant = {
  id: string; bed_id: string; crop: string; variety: string | null; col: number; row: number
  method: Method; planted_on: string; packet_days: number | null; notes: string | null; finished_on: string | null
}
export type NewPlant = Omit<Plant, 'id'>
export type GardenSettings = {
  altitude_m: number
  /** Average last spring frost and first autumn frost, as MM-DD. */
  last_frost: string; first_frost: string
}
/** Placeholder site values until the garden survey: a valley floor in the Ardèche mountains. */
export const DEFAULT_SETTINGS: GardenSettings = { altitude_m: 500, last_frost: '05-08', first_frost: '10-20' }

/** Each write resolves to an error message, or null when it worked. */
export type Result = Promise<string | null>
export type GardenStore = {
  beds: Bed[]; plants: Plant[]; settings: GardenSettings; loading: boolean; error: string | null
  addBed: (b: Omit<Bed, 'id'>) => Result
  updateBed: (id: string, patch: Partial<Bed>) => Result
  removeBed: (id: string) => Result
  addPlants: (p: NewPlant[]) => Result
  updatePlants: (ids: string[], patch: Partial<NewPlant>) => Result
  removePlants: (ids: string[]) => Result
  saveSettings: (s: GardenSettings) => Result
}

export type MeasuredBed = Bed & { length_m: number; width_m: number }
export const isMeasured = (b: Bed): b is MeasuredBed => !!b.length_m && !!b.width_m
export const gridOf = (b: { length_m: number; width_m: number }) => ({
  cols: Math.max(1, Math.floor(b.length_m / CELL_M + 0.01)),
  rows: Math.max(1, Math.floor(b.width_m / CELL_M + 0.01)),
})
