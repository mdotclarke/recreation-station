import type { Bed } from '../lib/types'
import type { Method } from './crops'
import { zoneOf, type ZoneId } from './zones'

/** Plant positions are saved in steps of 30 cm: col 1.5 is half a step past the second one. */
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
  /** The growing space the beds sit in, in metres. Null until someone sets it. */
  plot_w: number | null; plot_h: number | null
}
export const settingsFor = (id: ZoneId): GardenSettings => {
  const z = zoneOf(id)
  return { zone: z.id, last_frost: z.last_frost, first_frost: z.first_frost, plot_w: null, plot_h: null }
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
  /** Saves several beds at once, adding new ones, and removes the listed ones. Plants given are saved in their new places first. */
  arrangeBeds: (beds: Bed[], remove: string[], moved?: Plant[]) => Result
  addPlants: (p: NewPlant[]) => Result
  updatePlants: (ids: string[], patch: Partial<NewPlant>) => Result
  removePlants: (ids: string[]) => Result
  setPick: (key: string, on: boolean) => Result
  saveSettings: (s: GardenSettings) => Result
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
