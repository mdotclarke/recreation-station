import type { Bed } from '../lib/types'
import type { Method } from '../garden/crops'
import type { Plant } from '../garden/types'

/** Made-up beds and plants, so the preview opens on something to look at. */
const bed = (id: string, name: string, length_m: number, width_m: number, x_m: number, y_m: number, sort: number, more: Partial<Bed> = {}): Bed =>
  ({ id, name, length_m, width_m, x_m, y_m, rotated: false, sort, location: null, size: null, notes: null, shape: 'rect', edging: 'wood', ...more })

export const sampleBeds: Bed[] = [
  bed('sample-1', 'Sample bed 1', 4, 1.2, 0.5, 0.5, 1),
  bed('sample-2', 'Sample bed 2', 4, 1.2, 0.5, 2.4, 2),
  bed('sample-3', 'Sample bed 3', 4, 1.2, 0.5, 4.3, 3),
  bed('sample-4', 'Sample bed 4', 3.1, 1.2, 5.2, 0.5, 4, { rotated: true }),
  bed('sample-5', 'Sample round bed', 1.6, 1.6, 5, 3.9, 5, { shape: 'round', edging: 'stone' }),
]

type Row = [bed: string, crop: string, variety: string | null, method: Method, planted: string, spots: [col: number, row: number][]]
const line = (row: number, from: number, to: number, step = 1): [number, number][] =>
  Array.from({ length: Math.floor((to - from) / step + 0.01) + 1 }, (_, i) => [Math.round((from + i * step) * 100) / 100, row])

const rows: Row[] = [
  ['sample-1', 'garlic', null, 'plant', '2026-11-08', [...line(0.4, 0.2, 4.2), ...line(1.5, 0.2, 4.2), ...line(2.6, 0.2, 4.2)]],
  ['sample-1', 'strawberry', null, 'plant', '2026-09-15', [...line(0.5, 6, 12, 1.5), ...line(2.5, 6, 12, 1.5)]],
  ['sample-2', 'tomato', 'Marmande', 'plant', '2027-05-17', line(0.8, 0.7, 12.2, 1.9)],
  ['sample-2', 'basil', null, 'plant', '2027-05-24', line(2.6, 0.7, 11.7)],
  ['sample-3', 'broad-bean', 'Aguadulce', 'seed', '2026-11-12', [...line(0.4, 0.2, 5.2), ...line(1.5, 0.2, 5.2), ...line(2.6, 0.2, 5.2)]],
  ['sample-3', 'kale', 'Nero di Toscana', 'plant', '2026-07-20', [[7.2, 0.7], [9.2, 0.7], [11.2, 0.7], [8.2, 2.4], [10.2, 2.4], [12.2, 2.4]]],
  ['sample-4', 'courgette', null, 'plant', '2027-05-20', [[1.5, 1.5], [4.9, 1.5]]],
  ['sample-4', 'nasturtium', null, 'seed', '2027-05-12', line(1.5, 7.2, 9.2)],
  ['sample-5', 'thyme', null, 'plant', '2026-10-05', [[2.2, 0.6], [0.7, 2.2], [3.7, 2.2], [2.2, 3.7]]],
  ['sample-5', 'sage', null, 'plant', '2026-10-05', [[2.2, 2.2]]],
]
export const samplePlants: Plant[] = rows.flatMap(([bed_id, crop, variety, method, planted_on, spots], r) => spots.map(([col, row], i) => (
  { id: `sample-${r}-${i}`, bed_id, crop, variety, method, planted_on, col, row, packet_days: null, notes: null, finished_on: null })))
