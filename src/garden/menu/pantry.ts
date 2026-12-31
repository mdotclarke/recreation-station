/** The 14 allergens French kitchens have to declare, as far as these recipes use them. */
export type Allergen = 'gluten' | 'milk' | 'eggs' | 'nuts' | 'sesame' | 'mustard' | 'celery' | 'sulphites'
export type Unit = 'g' | 'ml' | 'pc'
/** Where a bought ingredient should be looked for first. */
export type From = 'local' | 'cupboard'
export type Pantry = { name: string; unit: Unit; from: From; animal?: true; has?: Allergen[] }

/** What the garden doesn't grow. `local` things are made or grown near the Ardèche and worth finding a producer for. */
export const PANTRY = {
  eggs: { name: 'Eggs', unit: 'pc', from: 'local', animal: true, has: ['eggs'] },
  'goat-cheese': { name: 'Goat\'s cheese, such as Picodon', unit: 'g', from: 'local', animal: true, has: ['milk'] },
  'hard-cheese': { name: 'Hard cheese, such as an aged tomme', unit: 'g', from: 'local', animal: true, has: ['milk'] },
  butter: { name: 'Butter', unit: 'g', from: 'local', animal: true, has: ['milk'] },
  milk: { name: 'Milk', unit: 'ml', from: 'local', animal: true, has: ['milk'] },
  cream: { name: 'Cream', unit: 'ml', from: 'local', animal: true, has: ['milk'] },
  yoghurt: { name: 'Plain yoghurt', unit: 'g', from: 'local', animal: true, has: ['milk'] },
  honey: { name: 'Honey', unit: 'g', from: 'local', animal: true },
  chestnuts: { name: 'Chestnuts, cooked and peeled', unit: 'g', from: 'local' },
  walnuts: { name: 'Walnuts', unit: 'g', from: 'local', has: ['nuts'] },
  hazelnuts: { name: 'Hazelnuts', unit: 'g', from: 'local', has: ['nuts'] },
  bread: { name: 'Bread', unit: 'g', from: 'local', has: ['gluten'] },
  lentils: { name: 'Green lentils, dried', unit: 'g', from: 'local' },
  oil: { name: 'Olive oil', unit: 'ml', from: 'cupboard' },
  'white-beans': { name: 'White beans, dried', unit: 'g', from: 'cupboard' },
  chickpeas: { name: 'Chickpeas, dried', unit: 'g', from: 'cupboard' },
  'chickpea-flour': { name: 'Chickpea flour', unit: 'g', from: 'cupboard' },
  flour: { name: 'Plain flour', unit: 'g', from: 'cupboard', has: ['gluten'] },
  cornflour: { name: 'Cornflour', unit: 'g', from: 'cupboard' },
  yeast: { name: 'Dried yeast', unit: 'g', from: 'cupboard' },
  'baking-powder': { name: 'Baking powder', unit: 'g', from: 'cupboard' },
  pasta: { name: 'Pasta', unit: 'g', from: 'cupboard', has: ['gluten'] },
  rice: { name: 'Rice', unit: 'g', from: 'cupboard' },
  polenta: { name: 'Polenta', unit: 'g', from: 'cupboard' },
  oats: { name: 'Oats', unit: 'g', from: 'cupboard', has: ['gluten'] },
  almonds: { name: 'Almonds', unit: 'g', from: 'cupboard', has: ['nuts'] },
  'pine-nuts': { name: 'Pine nuts', unit: 'g', from: 'cupboard' },
  sunflower: { name: 'Sunflower seeds', unit: 'g', from: 'cupboard' },
  tahini: { name: 'Tahini', unit: 'g', from: 'cupboard', has: ['sesame'] },
  sugar: { name: 'Sugar', unit: 'g', from: 'cupboard' },
  raisins: { name: 'Raisins', unit: 'g', from: 'cupboard', has: ['sulphites'] },
  vinegar: { name: 'Cider or wine vinegar', unit: 'ml', from: 'cupboard', has: ['sulphites'] },
  lemon: { name: 'Lemons', unit: 'pc', from: 'cupboard' },
  mustard: { name: 'Dijon mustard', unit: 'g', from: 'cupboard', has: ['mustard', 'sulphites'] },
  olives: { name: 'Olives', unit: 'g', from: 'cupboard' },
  capers: { name: 'Capers', unit: 'g', from: 'cupboard' },
  cumin: { name: 'Ground cumin', unit: 'g', from: 'cupboard' },
  tea: { name: 'Black or green tea', unit: 'g', from: 'cupboard' },
  'kombucha-culture': { name: 'Kombucha culture in its liquid', unit: 'ml', from: 'cupboard' },
  'sparkling-water': { name: 'Sparkling water', unit: 'ml', from: 'cupboard' },
  cinnamon: { name: 'Cinnamon stick', unit: 'g', from: 'cupboard' },
  paprika: { name: 'Sweet paprika', unit: 'g', from: 'cupboard' },
  nutmeg: { name: 'Nutmeg', unit: 'g', from: 'cupboard' },
} satisfies Record<string, Pantry>
export type PantryKey = keyof typeof PANTRY
