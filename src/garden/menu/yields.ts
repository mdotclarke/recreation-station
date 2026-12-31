/**
 * Grams one plant gives in one picking season, at the spacing the planner uses.
 *
 * Worked out from published garden and small farm yields: Kansas State MF315 (per 10 feet of row),
 * Cornell Cooperative Extension Dutchess (per 10 feet of row) and University of Vermont (per acre).
 * They disagree by a factor of two or more, so these sit low to middle. Crops marked "ours" are in none of
 * them and are our own estimate. The garden's harvest log replaces all of these as soon as it has entries.
 */
export const YIELD: Record<string, number> = {
  asparagus: 240, aubergine: 1000, basil: 120, beetroot: 140, 'broad-bean': 200, broccoli: 500, brussels: 600, cabbage: 900, carrot: 60, cauliflower: 700, chard: 500,
  'climbing-bean': 450, courgette: 1400, cucumber: 1100, 'dwarf-bean': 120, garlic: 50, kale: 450, kohlrabi: 150, leek: 100, lettuce: 250, melon: 2000, onion: 110, parsley: 100, parsnip: 100,
  pea: 25, pepper: 700, potato: 700, radish: 15, raspberry: 400, rhubarb: 1500, 'runner-bean': 450, spinach: 60, squash: 2500, strawberry: 300, sweetcorn: 250, tomato: 2700, turnip: 100,
  // Ours. For trees, one that is well grown but still small.
  apple: 40000, plum: 20000, quince: 15000, fig: 8000, elder: 1500, 'lime-tree': 1000, chestnut: 15000, walnut: 10000, hazel: 2500, 'wild-cherry': 5000, bay: 500, grape: 3000, lavender: 60, bramble: 2000,
  amaranth: 200, 'apple-mint': 250, artichoke: 900, blackcurrant: 2500, blueberry: 2000, borage: 40, 'bulb-fennel': 220, calendula: 30, celeriac: 400, celery: 400, chervil: 15, chicory: 200, chilli: 200, chives: 60,
  coriander: 12, dill: 20, 'dry-bean': 25, endive: 250, 'good-king-henry': 200, gooseberry: 2500, 'jerusalem-artichoke': 900, 'lambs-lettuce': 10, 'lemon-balm': 250, mint: 250, mizuna: 50, nasturtium: 40, nettle: 300, 'nz-spinach': 500,
  oregano: 100, 'purple-sprouting': 400, redcurrant: 2500, rocket: 30, rosemary: 250, sage: 150, 'salad-leaves': 35, shallot: 60, 'spring-onion': 12, 'summer-savory': 60, swede: 500, tarragon: 100, thyme: 60, tomatillo: 1200,
  'wild-garlic': 15, 'wild-rocket': 60, 'wild-strawberry': 60, 'winter-savory': 60,
}
/** What one piece or bunch weighs, for harvests logged by the piece. Our estimates. */
const PIECE: Record<string, number> = { tomato: 120, courgette: 250, cucumber: 300, aubergine: 300, pepper: 150, squash: 1500, melon: 1200, sweetcorn: 250, artichoke: 180, potato: 120 }
export function toGrams(crop: string, amount: number, unit: string): number | null {
  if (unit === 'kg') return amount * 1000
  if (unit === 'g') return amount
  if (unit === 'pieces') { const each = PIECE[crop] ?? YIELD[crop]; return each ? amount * each : null }
  return null
}
export const YIELD_SOURCES = [
  { label: 'Kansas State University', url: 'https://bookstore.ksre.ksu.edu/download/vegetable-garden-planting-guide-revised_MF315' },
  { label: 'Cornell Cooperative Extension', url: 'https://dlc.cce.cornell.edu/pluginfile.php/376627/mod_resource/content/1/Recommended%20Spacing%20and%20Expected%20Yield%20for%20Garden%20Vegetables%20in%20NY.pdf' },
  { label: 'University of Vermont', url: 'https://www.uvm.edu/vtvegandberry/factsheets/vegetableberryyields.pdf' },
]
