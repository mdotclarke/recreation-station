import { OTHER, STAPLES, type Crop } from './crops'
import { CULTIVATED } from './cultivated'
import { INFO } from './info'
import { WILD, type WildPlant } from './wild'

/** Every plant in the catalogue, in name order. */
export const CROPS: Crop[] = [...STAPLES.map(c => ({ ...INFO[c.key], ...c })), ...CULTIVATED, ...WILD]
  .sort((a, b) => a.name.localeCompare(b.name))
const BY_KEY = new Map(CROPS.map(c => [c.key, c]))
/** A plant saved under a key we no longer know is treated as an "other" plant. */
export const cropOf = (key: string): Crop => BY_KEY.get(key) ?? OTHER

const WILD_KEYS = new Map(WILD.map(w => [w.key, w]))
export const wildOf = (key: string): WildPlant | undefined => WILD_KEYS.get(key)
