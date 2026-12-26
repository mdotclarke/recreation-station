import { lasting, type Crop } from './crops'
import { CROPS, cropOf } from './plants'

/**
 * Which plants help or hinder each other. Much companion planting advice was never tested, so every
 * pairing says how good its evidence is: `trial` was measured or studied, `sound` follows from how the plants
 * grow or how a disease spreads, and `tradition` is gardeners' experience.
 */
export type Proof = 'trial' | 'sound' | 'tradition'
export const PROOF: Record<Proof, string> = { trial: 'Backed by research', sound: 'Good sense', tradition: 'Tradition, little tested' }
export type SourceId = 'umn' | 'rhs' | 'gi' | 'arizona' | 'psu' | 'ask'
export const PAIR_SOURCES: Record<SourceId, { label: string; url: string }> = {
  umn: { label: 'University of Minnesota Extension', url: 'https://extension.umn.edu/planting-and-growing-guides/companion-planting-home-gardens' },
  rhs: { label: 'Royal Horticultural Society', url: 'https://www.rhs.org.uk/advice/grow-your-own/features/companion-planting' },
  gi: { label: 'Gardens Illustrated', url: 'https://www.gardensillustrated.com/garden-advice/companion-planting-what-works' },
  arizona: { label: 'University of Arizona Extension', url: 'https://extension.arizona.edu/publication/companion-planting' },
  psu: { label: 'Penn State Extension', url: 'https://extension.psu.edu/tomato-diseases-and-disorders-in-the-home-garden' },
  ask: { label: 'Ask Extension', url: 'https://ask.extension.org/kb/faq.php?id=895018' },
}
type Rule = { a: string[]; b: string[]; good: boolean; why: string; proof: Proof; source?: SourceId }

const HEADS = ['broccoli', 'brussels', 'cabbage', 'cauliflower', 'kale', 'purple-sprouting', 'kohlrabi']
const BUSH = ['dwarf-bean', 'dry-bean'], CLIMB = ['climbing-bean', 'runner-bean'], BEANS = [...BUSH, ...CLIMB]
const ONIONS = ['onion', 'shallot', 'spring-onion', 'leek', 'garlic', 'chives']
const SALAD = ['lettuce', 'salad-leaves', 'radish', 'spinach']
const good = (a: string[], b: string[], why: string, proof: Proof, source?: SourceId): Rule => ({ a, b, good: true, why, proof, source })
const bad = (a: string[], b: string[], why: string, proof: Proof, source?: SourceId): Rule => ({ a, b, good: false, why, proof, source })

const RULES: Rule[] = [
  good(['tomato'], ['basil'], 'Basil cut thrips damage on tomatoes in field and greenhouse trials', 'trial', 'umn'),
  good(['broccoli'], ['thyme', 'onion', 'nasturtium'], 'Fewer cabbage caterpillars on broccoli grown with thyme, onion or nasturtium', 'trial', 'umn'),
  good(['cabbage'], ['onion', 'nasturtium'], 'Fewer cabbage caterpillars with onion or nasturtium alongside', 'trial', 'umn'),
  good(['brussels'], ['sage', 'thyme'], 'Fewer diamondback moths with sage or thyme, in a greenhouse trial', 'trial', 'umn'),
  good(['courgette', 'squash'], ['nasturtium'], 'Nasturtium lowered squash bug damage in trials', 'trial', 'umn'),
  good(['kale', 'cauliflower', 'purple-sprouting', 'cabbage', 'broccoli'], ['mizuna', 'rocket'], 'Flea beetles go for mizuna and rocket first, so a few plants draw them off', 'trial', 'umn'),
  good(HEADS, ['red-clover'], 'Clover under cabbages hides them from cabbage root fly', 'tradition', 'rhs'),
  good(['sweetcorn'], CLIMB, 'The corn holds up the beans, and beans need little nitrogen from the soil', 'sound', 'umn'),
  good(['sweetcorn'], ['squash', 'courgette'], 'Squash leaves shade the soil under the corn and keep weeds down', 'sound', 'rhs'),
  good(['brussels', 'sweetcorn'], ['lettuce', 'radish'], 'The quick crop is picked before the tall one shades it', 'sound', 'rhs'),
  good(['tomato', 'pepper', 'aubergine', 'chilli'], ['lettuce', 'spinach', 'salad-leaves'], 'An early salad is out before the summer crop needs the room', 'sound', 'umn'),
  good(['carrot'], ['radish'], 'Radishes are up and picked while the carrots are still small', 'sound', 'umn'),
  good(['carrot'], ['onion', 'leek', 'spring-onion'], 'They hardly shade each other. The smell may also confuse carrot fly, though that is less certain', 'sound', 'rhs'),
  good(['parsnip'], ['onion'], 'Shallow onion roots and deep parsnip roots share the soil', 'tradition', 'gi'),
  good(CLIMB, ['lettuce'], 'Climbing beans shade the soil, which helps lettuce through summer heat', 'sound', 'gi'),
  good(['broad-bean'], ['nasturtium', 'calendula'], 'Nasturtium and calendula draw blackfly away from the beans', 'tradition', 'gi'),
  good([...BEANS, 'courgette'], ['calendula'], 'Calendula brings in hoverflies and pollinators', 'tradition', 'gi'),
  good([...BEANS, 'tomato', 'broad-bean', 'cabbage', 'kale'], ['dill', 'coriander'], 'Left to flower, it feeds hoverflies and ladybirds that eat aphids', 'tradition', 'gi'),
  good(['cabbage', 'broccoli', 'cauliflower'], BUSH, 'Dwarf beans around the outside may confuse cabbage root fly', 'tradition', 'gi'),
  good(['strawberry'], ['borage'], 'Borage brings bees to the flowers', 'tradition', 'gi'),
  good(['strawberry'], ['garlic'], 'Garlic scent is thought to put off aphids', 'tradition', 'rhs'),
  good(['strawberry', 'cucumber'], ['lettuce'], 'Lettuce keeps the air and soil around them moist', 'tradition', 'gi'),
  good(['carrot', 'leek'], ['lavender'], 'Lavender scent may mask the crop from pests', 'tradition', 'gi'),
  good(HEADS, ['sage'], 'Sage is grown near cabbages to put off flea beetle', 'tradition', 'gi'),
  good(['asparagus'], ['parsley', 'lettuce', 'spinach'], 'Shallow roots that share the bed without disturbing the crowns', 'sound'),

  bad(['tomato'], ['potato'], 'Both catch late blight, so one can infect the other', 'sound', 'psu'),
  bad(['potato'], ['aubergine', 'pepper', 'chilli', 'tomatillo'], 'Same family, so they share pests and diseases', 'sound'),
  bad(['sunflower'], [...BEANS, 'potato', 'lettuce', 'tomato'], 'Sunflowers hold back plants close to them', 'trial', 'arizona'),
  bad(['bulb-fennel', 'wild-fennel'], [...BEANS, 'tomato', 'lettuce', 'coriander', 'kohlrabi'], 'Fennel is often said to hold its neighbours back. Research is unclear, so give it its own spot if you can', 'tradition', 'ask'),
  bad(ONIONS, [...BEANS, 'broad-bean', 'pea'], 'Often said to check each other\'s growth', 'tradition', 'gi'),
  bad(['asparagus'], ['onion', 'garlic', 'leek', 'mint'], 'Asparagus does best without them competing in its bed', 'tradition', 'gi'),
  bad(['potato'], ['squash', 'courgette', 'cucumber', 'melon'], 'Lifting potatoes tears the roots of anything spreading through them', 'sound', 'gi'),
  bad(['dill'], ['carrot'], 'They compete, and gardeners report poorer carrots', 'tradition', 'gi'),
  bad(HEADS, ['strawberry'], 'Said to do poorly side by side', 'tradition', 'gi'),
  bad(['mint', 'apple-mint', 'horseradish', 'jerusalem-artichoke', 'comfrey'], [...SALAD, 'carrot', 'onion', 'strawberry', 'parsley', 'basil'], 'It spreads and takes over, so keep it in its own corner or a sunken pot', 'sound'),
  bad(['tomato', 'climbing-bean', 'runner-bean', 'sweetcorn', 'sunflower'], ['pepper', 'basil', 'aubergine', 'dwarf-bean', 'strawberry'], 'The taller plant can shade it, so put it on the sunny side', 'sound', 'gi'),
]

export type Pair = { crop: Crop; good: boolean; why: string; proof: Proof; source?: SourceId }
const RANK: Record<Proof, number> = { trial: 0, sound: 1, tradition: 2 }

const PAIRS = new Map<string, Pair[]>()
for (const r of RULES) for (const a of r.a) for (const b of r.b) for (const [x, y] of [[a, b], [b, a]]) {
  const list = PAIRS.get(x) ?? [], old = list.find(p => p.crop.key === y)
  if (x === y) continue
  // One line per pair: the first and best supported reason wins.
  if (!old) PAIRS.set(x, [...list, { crop: cropOf(y), good: r.good, why: r.why, proof: r.proof, source: r.source }])
}
for (const list of PAIRS.values()) list.sort((a, b) => RANK[a.proof] - RANK[b.proof] || a.crop.name.localeCompare(b.crop.name))

/** What we know about growing this plant beside others, best evidence first. */
export const pairsOf = (key: string): Pair[] => PAIRS.get(key) ?? []
export const pairOf = (a: string, b: string): Pair | undefined => pairsOf(a).find(p => p.crop.key === b)

/** How a new crop gets on with what already grows near it. */
export function neighbours(key: string, near: string[]): Pair[] {
  return [...new Set(near)].filter(k => k !== key).flatMap(k => pairOf(key, k) ?? [])
}

/** Plants that go well with everything in a bed and with nothing against them, most helpful first. */
export function goodFor(bed: string[], zone: number, skip: string[] = []): Pair[] {
  const here = [...new Set(bed)]
  return CROPS.filter(c => !c.noBed && !here.includes(c.key) && !skip.includes(c.key) && !(c.hardy && zone < c.hardy && lasting(c)))
    .map(crop => ({ crop, pairs: neighbours(crop.key, here) }))
    .filter(x => x.pairs.some(p => p.good) && x.pairs.every(p => p.good))
    .map(({ crop, pairs }) => ({ best: pairs.sort((a, b) => RANK[a.proof] - RANK[b.proof])[0], n: pairs.length, crop }))
    .sort((a, b) => RANK[a.best.proof] - RANK[b.best.proof] || b.n - a.n || a.crop.name.localeCompare(b.crop.name))
    .map(x => ({ ...x.best, crop: x.crop }))
}
