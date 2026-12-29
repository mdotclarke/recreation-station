import { FUNGI_NOTES } from './notes-fungi'
import { FRUITS } from './notes-fruit'
import { GREENS } from './notes-green'
import { POISONS } from './notes-danger'

/** Where a feature sits on the drawing, its name, what to see, then where it shows on the photos as "photo x y" in per cent. The first is the one to check first. */
export type Note = [at: string, title: string, text: string, ...pins: string[]]
export type Notes = Record<string, [about: string, ...features: Note[]]>
const ALL: Notes = { ...GREENS, ...FRUITS, ...POISONS, ...FUNGI_NOTES }

export type Feature = { no: number; at: string; title: string; text: string; pins: { photo: number; x: number; y: number }[] }
export const aboutOf = (key: string) => ALL[key]?.[0] ?? ''
export const featuresOf = (key: string): Feature[] => ((ALL[key]?.slice(1) ?? []) as Note[]).map(([at, title, text, ...pins], i) =>
  ({ no: i + 1, at, title, text, pins: pins.map(p => { const [photo, x, y] = p.split(' ').map(Number); return { photo, x, y } }) }))
