import type { Bed } from '../lib/types'
import type { Method } from '../garden/crops'
import type { Plant } from '../garden/types'

/** Made-up beds and plants, so the preview opens on something to look at. */
const bed = (id: string, name: string, length_m: number, width_m: number, x_m: number, y_m: number, sort: number, rotated = false): Bed =>
  ({ id, name, length_m, width_m, x_m, y_m, rotated, sort, location: null, size: null, notes: null })

export const sampleBeds: Bed[] = [
  bed('sample-1', 'Sample bed 1', 6, 1.2, 0.5, 0.5, 1),
  bed('sample-2', 'Sample bed 2', 6, 1.2, 0.5, 2.5, 2),
  bed('sample-3', 'Sample herbs', 3.6, 1.2, 7.5, 0.5, 3, true),
]

type Row = [bed: string, crop: string, variety: string | null, method: Method, planted: string, spots: [number, number][]]
const line = (row: number, from: number, to: number, step = 1): [number, number][] =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => [from + i * step, row])

const rows: Row[] = [
  ['sample-1', 'garlic', null, 'plant', '2026-11-08', [...line(0, 0, 4), ...line(1, 0, 4)]],
  ['sample-1', 'broad-bean', 'Aguadulce', 'seed', '2026-11-12', [...line(2, 0, 4), ...line(3, 0, 4)]],
  ['sample-1', 'kale', 'Nero di Toscana', 'plant', '2026-07-20', [[8, 0], [10, 0], [9, 2], [11, 2]]],
  ['sample-2', 'tomato', 'Marmande', 'plant', '2027-05-17', [...line(1, 0, 8, 2)]],
  ['sample-2', 'courgette', null, 'plant', '2027-05-20', [[12, 1], [16, 1]]],
  ['sample-3', 'strawberry', null, 'plant', '2026-09-15', [...line(0, 0, 4, 2), ...line(2, 0, 4, 2)]],
  ['sample-3', 'lettuce', null, 'plant', '2027-04-05', line(1, 7, 10)],
]
export const samplePlants: Plant[] = rows.flatMap(([bed_id, crop, variety, method, planted_on, spots], r) => spots.map(([col, row], i) => (
  { id: `sample-${r}-${i}`, bed_id, crop, variety, method, planted_on, col, row, packet_days: null, notes: null, finished_on: null })))
