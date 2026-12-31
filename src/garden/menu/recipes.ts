import { KIDS } from './kids'
import type { Allergen, PantryKey, Unit } from './pantry'

export type Course = 'soup' | 'salad' | 'main' | 'side' | 'sweet' | 'breakfast' | 'keep' | 'drink'
export const COURSES: Record<Course, string> = { soup: 'Soups', salad: 'Salads and starters', main: 'Mains', side: 'Sides', sweet: 'Sweet things', breakfast: 'Breakfast', keep: 'To keep', drink: 'Drinks' }
export type MealTime = 'breakfast' | 'lunch' | 'dinner' | 'drinks'
export const MEALS: Record<MealTime, string> = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', drinks: 'Drinks' }

/** One ingredient, for the number of people the recipe is written for. */
export type Item = {
  /** Catalogue plants that will do, the best first. Empty for something bought in. */
  crops: string[]
  /** The dish is about this one, so it is only suggested while the garden has it. */
  main?: boolean
  amount: number; unit: Unit
  pantry?: PantryKey
  /** The name to show, for a bought ingredient of the team's own or where the plant's name won't do. */
  name?: string
}
export type Source = { label: string; url: string }
/** In `steps`, an amount in braces such as {2 l} or {3} changes with the number of guests. */
export type Recipe = {
  id: string; name: string; course: Course; serves: number; items: Item[]; steps: string[]
  /** The only days it can be made, as MM-DD, for something shorter than the plant's season. */
  when?: [string, string]
  /** Also good at these times, beyond what the course says. */
  also?: MealTime[]
  note?: string; care?: string
  /** How to serve it to children. */
  kids?: string
  /** Most children eat it much as it is. */
  easy?: boolean
  /** What a child eats, set against an adult's 1. */
  child?: number
  source?: Source
  /** Variations on one thing, so that suggestions don't fill up with them. */
  family?: 'kombucha'
  /** Written or changed by the team. For a new dish they say themselves whom it suits. */
  own?: boolean; vegan?: boolean; vegetarian?: boolean; gluten_free?: boolean
  allergens?: Allergen[]
}

const main = (crops: string | string[], amount: number, name?: string): Item => ({ crops: [crops].flat(), amount, unit: 'g', main: true, name })
const g = (crops: string | string[], amount: number, name?: string): Item => ({ crops: [crops].flat(), amount, unit: 'g', name })
const UNITS: Partial<Record<PantryKey, Unit>> = { oil: 'ml', milk: 'ml', cream: 'ml', vinegar: 'ml', eggs: 'pc', lemon: 'pc', 'sparkling-water': 'ml', 'kombucha-culture': 'ml' }
const p = (pantry: PantryKey, amount: number): Item => ({ crops: [], pantry, amount, unit: UNITS[pantry] ?? 'g' })

const ONION = ['onion', 'shallot'], GREENS = ['chard', 'spinach', 'nz-spinach', 'kale', 'good-king-henry', 'amaranth']
const BEANS = ['climbing-bean', 'dwarf-bean', 'runner-bean'], SALAD = ['lettuce', 'salad-leaves', 'endive', 'chicory', 'lambs-lettuce', 'mizuna', 'rocket']
const SOFT = ['parsley', 'chives', 'chervil', 'dill'], WOODY = ['thyme', 'oregano', 'winter-savory', 'summer-savory', 'rosemary']
const ROOTS = ['carrot', 'beetroot', 'parsnip', 'celeriac', 'turnip', 'swede', 'jerusalem-artichoke']
const BRASSICA = ['cauliflower', 'broccoli', 'purple-sprouting', 'brussels']

const SOAK = 'Soak the dried beans for at least 12 hours. Throw that water away, then boil them in fresh water for at least 30 minutes, until completely tender. Undercooked beans make people ill.'
const HONEY = 'Honey is not safe for babies under one.'
const JUICE = 'Untreated juice can carry germs that are dangerous for small children, anyone pregnant and anyone frail. Heat theirs to 71°C.'
const CORDIAL = 'Mix 1 part with about 6 of still or sparkling water.'
const EGGS = 'Cook the eggs right through for small children and anyone pregnant.'

type Rest = Partial<Pick<Recipe, 'also' | 'note' | 'care' | 'source' | 'when' | 'child' | 'family' | 'kids'>>
const r = (id: string, name: string, course: Course, items: Item[], steps: string[], rest: Rest = {}): Recipe => ({ id, name, course, serves: 10, items, steps, kids: KIDS[id]?.replace('*', ''), easy: KIDS[id]?.startsWith('*'), ...rest })

/** Kombucha, plain or flavoured. The herbs go in after brewing, cold, so that each batch of the base can take a different one. */
const brew = (id: string, name: string, garden: Item[], extra: Item[], flavour: string, care = ''): Recipe => r(id, name, 'drink', [...garden, p('tea', 15), p('sugar', 80), p('kombucha-culture', 200), ...extra],
  ['Steep the tea in {400 ml} of hot water for a few minutes, strain, and stir in the sugar. Add {1.1 l} of cold water. It must be below 35°C before the culture goes in.', 'Check the culture\'s liquid with a pH strip. If it is above 4.0, don\'t use it.', 'Pour into very clean glass, add the culture with its liquid, and cover with a cloth. Leave at 20 to 25°C for 7 to 10 days.', 'Take out the culture and enough liquid to start the next batch. Chill the rest.',
    garden.length ? `${flavour}. Rinse all of it first. Add to the cold kombucha and leave in the fridge for a few hours, tasting as it goes.` : flavour, ...garden.length ? ['Strain, and drink within 2 days of flavouring.'] : ['Once flavoured, strain it and drink it within 2 days.']],
  { family: 'kombucha', child: 0, kids: 'Not for children, so no child portions are counted. Give them a cold herb tea or mint lemonade made with the same plant, so they have a green drink too.',
    care: `Not for children, anyone pregnant or breastfeeding, or anyone with a weak immune system. It contains caffeine and a little alcohol, and can pass 0.5%, so tell guests before serving it in an alcohol-free space. A small glass of about 120 ml a day is enough.${care}`,
    note: 'Start it 10 days ahead. One plain brew can be split into jugs with a different herb in each. Never close it in tight bottles, as they can burst. Unflavoured, it keeps up to 30 days in the fridge.',
    source: { label: 'US National Center for Home Food Preservation: kombucha', url: 'https://nchfp.uga.edu/how/ferment/recipes/kombucha-tea/' } })

/** Dishes for ten, vegetable-led and written around what this garden can grow. Amounts of vegetables are before trimming. */
export const RECIPES: Recipe[] = [
  // Soups
  r('pistou-soup', 'Soupe au pistou', 'soup', [main(BEANS, 500), main('courgette', 800), main('basil', 80), g('tomato', 500), g('carrot', 300), g('potato', 500), g('leek', 300), g(ONION, 250), g('garlic', 40), p('white-beans', 300), p('pasta', 200), p('hard-cheese', 120), p('oil', 200)],
    [SOAK, 'Cut the vegetables small. Cover the roots, leeks and onions with {4 l} of cold salted water and simmer for 20 minutes.', 'Add the courgettes, green beans, tomatoes and cooked white beans and simmer until everything is soft, about 40 minutes. Add the pasta for the last 15.', 'Pound the garlic with the basil, then work in the cheese and the oil.', 'Take the soup off the heat and stir in the pistou at the table. It should never boil.'],
    { also: ['lunch', 'dinner'], note: 'Leave out the pasta for a gluten-free pot, and the cheese for a vegan one.', source: { label: 'Provence tourism: soupe au pistou', url: 'https://provence-alpes-cotedazur.com/provence/que-faire/vin-et-gastronomie/recette-de-la-soupe-au-pistou/' } }),
  r('kale-bean-soup', 'Winter greens and white bean soup', 'soup', [main(['kale', 'cabbage', 'chard'], 900), p('white-beans', 600), g(ONION, 400), g('carrot', 400), g('garlic', 30), g(['sage', ...WOODY], 8), p('oil', 120)],
    [SOAK, 'Soften the onions, carrots and garlic in half the oil with the herbs, slowly, for 15 minutes.', 'Add the cooked beans and about {3 l} of water. Simmer for 20 minutes, then crush a third of the beans against the pan to thicken it.', 'Strip the greens from their stalks, shred them, and cook in the soup for 10 to 15 minutes.', 'Rest it for a few minutes and finish with the rest of the oil.'], { note: 'Better the next day, over a slice of old bread.' }),
  r('pea-lettuce-soup', 'Pea, lettuce and mint soup', 'soup', [main('pea', 2500, 'Peas, in their pods'), g('lettuce', 400), g('potato', 400), g(['spring-onion', ...ONION], 300), g(['mint', 'apple-mint'], 20), p('oil', 80)],
    ['Shell the peas. Simmer the pods in {2.5 l} of salted water for 20 minutes and strain. This is the stock.', 'Soften the onions in the oil, add the diced potato and the stock, and cook until the potato is soft.', 'Add the peas and shredded lettuce for 4 minutes, then the mint.', 'Blend, season, and serve warm or cold.'], { note: 'Uses up lettuces that are starting to bolt.' }),
  r('gazpacho', 'Gazpacho', 'soup', [main('tomato', 2500), g('cucumber', 500), g('pepper', 400), g('garlic', 15), p('bread', 150), p('oil', 150), p('vinegar', 50)],
    ['Soak the bread in a little water.', 'Blend the tomatoes, most of the cucumber and pepper, the garlic and the bread until smooth.', 'Pour in the oil slowly with the blender running, then the vinegar and salt.', 'Chill for at least 2 hours. Serve with the rest of the cucumber and pepper, diced.'], { note: 'For very ripe or split tomatoes. Leave out the bread for a gluten-free bowl.' }),
  r('squash-chestnut-soup', 'Squash and chestnut soup', 'soup', [main('squash', 2200), p('chestnuts', 300), g(ONION, 300), g('garlic', 15), g(['sage', ...WOODY], 6), p('oil', 80)],
    ['Soften the onions and garlic in the oil with the herbs.', 'Add the squash, peeled and cubed, two thirds of the chestnuts and {2 l} of water. Simmer for 25 minutes.', 'Blend until silky and season.', 'Crumble the rest of the chestnuts and fry them until crisp for the top.']),
  r('cousina', 'Cousina, the Ardèche chestnut soup', 'soup', [main(['celeriac', 'celery'], 400), p('chestnuts', 1000), g('leek', 400), g(ONION, 200), p('cream', 200), p('nutmeg', 1), p('oil', 60)],
    ['Soften the leeks, onions and celery or celeriac in the oil for 15 minutes.', 'Add the chestnuts and {2.5 l} of water and simmer for 30 minutes.', 'Keep back a handful of chestnuts and blend the rest.', 'Stir in the cream, grate over a little nutmeg, and serve with the whole chestnuts.'],
    { note: 'Every house has its own version. Leave out the cream for a vegan bowl.', source: { label: 'Ardèche specialities, Les Ranchisses', url: 'https://www.lesranchisses.fr/en/the-region/specialities-ardeche/' } }),
  r('cabbage-chestnut-soup', 'Cabbage, carrot and chestnut soup', 'soup', [main('cabbage', 1300), g('carrot', 650), p('chestnuts', 750), g(ONION, 300), g('garlic', 20), p('oil', 60)],
    ['Soften the onions and carrots in the oil.', 'Add the cabbage in wide ribbons and {2.5 l} of water. Simmer for 20 minutes.', 'Add the garlic and whole chestnuts and simmer gently, covered, for 30 minutes more.', 'Season well with pepper.'],
    { note: 'A mountain soup usually made with bacon. This one goes without.', source: { label: 'Ardèche soup, Croq-Kilos', url: 'https://www.croq-kilos.com/actus/soupe-ardechoise-une-recette-traditionnelle-reconfortante-a-base-de-chou-chataignes-et-lard' } }),
  r('leek-potato-soup', 'Leek and potato soup', 'soup', [main('leek', 1500), g('potato', 1200), g('garlic', 10), g(['chives', 'parsley', 'chervil'], 25), p('oil', 80)],
    ['Slit and wash the leeks, then slice them, green parts included.', 'Sweat them in the oil with the garlic for 15 minutes without colour.', 'Add the potatoes and {2.5 l} of water and simmer for 25 minutes.', 'Crush roughly or blend, and scatter with the herbs.']),
  r('nettle-soup', 'Nettle and potato soup', 'soup', [main('nettle', 500, 'Nettle tops'), g('potato', 900), g(ONION, 300), g(['wild-garlic', 'garlic'], 30), p('oil', 80)],
    ['Wear gloves. Use only the young tops from the garden\'s own bed, picked before they flower, and rinse them well.', 'Soften the onions in the oil, add the potatoes and {2.5 l} of water, and cook until soft.', 'Add the nettles for 5 minutes. Boiling takes away the sting.', 'Blend and season.']),
  r('jerusalem-soup', 'Jerusalem artichoke soup with hazelnuts', 'soup', [main('jerusalem-artichoke', 1500), g('potato', 500), g(ONION, 300), p('hazelnuts', 80), p('oil', 80)],
    ['Scrub the artichokes. There is no need to peel them.', 'Soften the onions in the oil, add the artichokes and potatoes, sliced, and {2 l} of water. Simmer for 30 minutes.', 'Blend very smooth.', 'Toast and chop the hazelnuts for the top.'], { note: 'These can cause wind, so serve small bowls the first time.' }),

  // Salads and starters
  r('garden-salad', 'Big garden salad', 'salad', [main(SALAD, 900, 'Mixed salad leaves'), g(['radish', 'cucumber', 'carrot', 'kohlrabi'], 300), g(SOFT, 40), g(['nasturtium', 'borage', 'calendula'], 10, 'Edible flowers'), p('oil', 100), p('vinegar', 30), p('mustard', 15)],
    ['Pick the leaves early in the day. Wash in plenty of cold water and dry well.', 'Whisk the mustard, vinegar and salt, then the oil.', 'Slice the crunchy vegetables thinly and tear in the herbs.', 'Dress at the last moment and put the flowers on top.']),
  r('tomato-salad', 'Tomatoes with basil and onion', 'salad', [main('tomato', 2000), g('basil', 40), g(ONION, 100), p('oil', 100), p('vinegar', 20)],
    ['Slice the onion very thinly and leave it in the vinegar with a pinch of salt.', 'Cut the tomatoes in different ways, salt them, and leave for 10 minutes at room temperature.', 'Lift out the onion and scatter it over with torn basil and the oil.'], { note: 'Never chill the tomatoes.' }),
  r('panzanella', 'Panzanella, tomato and bread salad', 'salad', [main('tomato', 1800), g('cucumber', 600), g(ONION, 200), g('basil', 40), p('bread', 600), p('oil', 150), p('vinegar', 60)],
    ['Tear the old bread and dry it in the oven.', 'Chop and salt the tomatoes over a bowl, so the juice is kept.', 'Toss the bread in the juice with the oil and vinegar, then fold in the cucumber, onion and tomatoes.', 'Rest it for 20 minutes and finish with basil.']),
  r('cucumber-yoghurt', 'Cucumber with yoghurt and herbs', 'salad', [main('cucumber', 2000), g(['dill', 'mint', 'apple-mint'], 30), g('garlic', 8), p('yoghurt', 800), p('walnuts', 80), p('oil', 50)],
    ['Slice the cucumbers, salt them lightly and drain for 20 minutes.', 'Crush the garlic into the yoghurt with the chopped herbs.', 'Fold in the cucumber and top with walnuts and oil.'], { note: 'Thin it with cold water for a summer soup.' }),
  r('courgette-ribbons', 'Raw courgettes with lemon and mint', 'salad', [main('courgette', 1500), g(['mint', 'basil', 'parsley'], 25), p('lemon', 2), p('oil', 90), p('hard-cheese', 80), p('sunflower', 60)],
    ['Use small, firm courgettes. Shave them into ribbons with a peeler.', 'Dress with lemon, oil and salt, and leave for 5 minutes only.', 'Finish with herbs, toasted seeds and shaved cheese.'], { care: 'Taste a little of each courgette first. A very bitter one can make people ill, so throw it away.' }),
  r('bean-potato-salad', 'Green bean, potato and egg salad', 'salad', [main(BEANS, 900), g('potato', 1200), g('tomato', 600), g(['lettuce', 'salad-leaves'], 300), g(ONION, 80), p('eggs', 10), p('olives', 150), p('oil', 120), p('vinegar', 40), p('mustard', 20)],
    ['Boil the potatoes in their skins. Boil the eggs for 9 minutes.', 'Boil the green beans for 10 minutes, then cool them quickly.', 'Dress the potatoes with the vinaigrette while still warm.', 'Build the salad in layers and finish with the eggs, tomatoes and olives.'], { also: ['lunch'] }),
  r('beetroot-goat', 'Beetroot with goat\'s cheese and walnuts', 'salad', [main('beetroot', 1800), g(SALAD, 300, 'Salad leaves'), p('goat-cheese', 250), p('walnuts', 120), p('oil', 80), p('vinegar', 40)],
    ['Bake the beetroot whole in a covered dish at 190°C for about 1 hour, until a knife slides in.', 'Rub off the skins, slice, and dress with the vinegar while warm.', 'Lay over the leaves with the cheese, toasted walnuts and oil.']),
  r('kale-apple-salad', 'Kale, apple and walnut salad', 'salad', [main('kale', 700), g('apple', 500), p('walnuts', 150), p('hard-cheese', 80), p('lemon', 2), p('mustard', 15), p('oil', 90)],
    ['Strip and shred the kale. Rub it with salt, lemon and a little oil for 2 minutes until it darkens and softens.', 'Whisk the mustard with the rest of the oil and dress the leaves.', 'Slice in the apples and finish with walnuts and cheese.'], { note: 'Holds well for a buffet, unlike most salads.' }),
  r('slaw', 'Crisp cabbage slaw with seeds', 'salad', [main(['cabbage', 'kohlrabi'], 1200), g('carrot', 500), g('apple', 300), g(SOFT, 30), p('sunflower', 80), p('oil', 90), p('vinegar', 50), p('mustard', 20)],
    ['Shred the cabbage finely, salt it and squeeze it with your hands.', 'Grate in the carrots and apple.', 'Dress with mustard, vinegar and oil and leave for 30 minutes.', 'Finish with herbs and toasted seeds.']),
  r('carrot-salad', 'French grated carrots', 'salad', [main('carrot', 1800), g(['parsley', 'chives', 'coriander'], 40), p('lemon', 3), p('oil', 100), p('mustard', 10)],
    ['Grate the carrots finely.', 'Whisk the lemon juice, mustard, salt and oil.', 'Dress, leave for 15 minutes, and fold in the herbs.']),
  r('leeks-vinaigrette', 'Leeks vinaigrette', 'salad', [main('leek', 2500), g(SOFT, 30), g('shallot', 60), p('eggs', 4), p('mustard', 30), p('oil', 120), p('vinegar', 40)],
    ['Trim and wash the leeks and simmer them whole in salted water until very tender, 12 to 20 minutes.', 'Drain them well, standing on end.', 'Dress while warm with a sharp mustard and shallot vinaigrette.', 'Grate the hard-boiled eggs over and finish with herbs.']),
  r('celeriac-remoulade', 'Celeriac rémoulade', 'salad', [main('celeriac', 1500), g(['parsley', 'chives'], 25), p('yoghurt', 300), p('mustard', 60), p('lemon', 2), p('capers', 30)],
    ['Peel the celeriac and cut it into fine matchsticks. Toss at once in lemon and salt.', 'Mix the yoghurt and mustard and fold through.', 'Leave for an hour to soften, then add capers and herbs.']),
  r('fennel-salad', 'Shaved fennel with lemon and olives', 'salad', [main('bulb-fennel', 1500), g(['parsley', 'dill'], 25), p('olives', 120), p('lemon', 3), p('oil', 90)],
    ['Shave the fennel as thinly as you can and keep the fronds.', 'Dress with lemon, salt and oil and leave for 10 minutes.', 'Add the olives, herbs and fronds.']),
  r('radish-butter', 'Radishes with herb butter and bread', 'salad', [main('radish', 1200), g(SOFT, 30), p('butter', 200), p('bread', 600)],
    ['Beat the soft butter with the chopped herbs and a pinch of salt.', 'Wash the radishes and leave a little of the green on for holding.', 'Serve with the butter, bread and more salt.']),
  r('broad-bean-toast', 'Broad beans and mint on toast', 'salad', [main('broad-bean', 3000, 'Broad beans, in their pods'), g(['mint', 'apple-mint'], 20), g('garlic', 5), p('goat-cheese', 300), p('bread', 800), p('lemon', 1), p('oil', 90)],
    ['Shell the beans, boil them for 10 minutes and slip off the thick skins.', 'Crush them roughly with the mint, lemon and oil.', 'Rub hot toast with garlic, spread with the cheese and pile the beans on top.'], { care: 'Broad beans can make someone with favism (G6PD deficiency) seriously ill. Tell guests they are in the dish.' }),
  r('tomatillo-salsa', 'Tomatillo salsa', 'salad', [main('tomatillo', 1200), g('chilli', 30), g(ONION, 150), g(['coriander', 'parsley'], 40), p('oil', 30)],
    ['Husk and rinse the tomatillos. Blister them in a dry pan with the chilli and half the onion.', 'Chop everything together with the raw onion, herbs and salt.', 'Serve cool, with grilled vegetables or eggs.']),
  r('beetroot-hummus', 'Beetroot and chickpea dip', 'salad', [main('beetroot', 800), g('garlic', 8), p('chickpeas', 400), p('tahini', 120), p('lemon', 2), p('oil', 60), p('cumin', 4)],
    ['Soak the chickpeas overnight, then boil in fresh water until very soft, about 1 hour.', 'Bake or boil the beetroot until tender and peel it.', 'Blend everything with a little of the chickpea water until smooth.', 'Serve with raw vegetables and bread.']),

  // Mains
  r('ratatouille', 'Ratatouille', 'main', [main('aubergine', 1000), main('courgette', 1000), main('tomato', 1200), g('pepper', 700), g(ONION, 400), g('garlic', 30), g(WOODY, 6), g('basil', 30), p('oil', 180)],
    ['Cut everything into pieces of the same size. Brown the aubergines, courgettes and peppers one after another in oil and set them aside.', 'In the same pan, soften the onions, then add the garlic, tomatoes and thyme and cook down for 20 minutes.', 'Return the vegetables and simmer very gently, half covered, for 45 minutes to 1 hour.', 'Rest it, and add the basil at the end. It is better the next day.'], { source: { label: 'La Provence Verte: ratatouille', url: 'https://la-provence-verte.net/decouvrir/recette-la-ratatouille_84.html' } }),
  r('tian', 'Tian of summer vegetables', 'main', [main('courgette', 1500), main('tomato', 1200), g('aubergine', 900), g(ONION, 700), g('garlic', 20), g(WOODY, 8), p('oil', 100)],
    ['Cook the sliced onions slowly in half the oil until golden and spread them in a wide dish.', 'Slice the vegetables evenly and stand them in tight, overlapping rows.', 'Season, tuck in the garlic and thyme, and pour over the rest of the oil.', 'Bake at 160 to 180°C for about 1 hour, covered for the first half, until soft and browned at the edges.'], { source: { label: 'Provence tourism: aubergine and courgette tian', url: 'https://provence-alpes-cotedazur.com/que-faire/vin-et-gastronomie/les-recettes-du-sud/recette-tian-daubergines-et-de-courgettes/' } }),
  r('chard-tart', 'Greens and goat\'s cheese tart', 'main', [main(GREENS, 1500, 'Chard, spinach or other greens'), g(ONION, 300), g('garlic', 10), p('flour', 450), p('butter', 220), p('eggs', 6), p('cream', 300), p('goat-cheese', 300)],
    ['Rub the butter into the flour with a pinch of salt, bring together with cold water and rest for 30 minutes. This lines {2} tins of 28 cm.', 'Bake the cases blind at 190°C for 15 minutes.', 'Soften the onions and garlic, wilt the greens in the same pan, then squeeze them very dry and chop.', 'Mix with the eggs and cream, fill the cases, dot with cheese, and bake for 30 to 35 minutes.'], { also: ['lunch'] }),
  r('trouchia', 'Trouchia, the green omelette of Nice', 'main', [main(GREENS, 1000, 'Chard, spinach or other greens'), g(SOFT, 50), g(ONION, 200), p('eggs', 16), p('hard-cheese', 150), p('oil', 80)],
    ['Shred the leaves very finely, without their ribs, and use them raw.', 'Mix with the beaten eggs, cheese, herbs and softened onion. There should be more green than egg.', 'Cook thickly in an oiled pan on a low heat, covered, for about 15 minutes.', 'Turn it over with a plate and cook the other side. Serve warm or cold in wedges.'], { also: ['breakfast'], care: EGGS }),
  r('socca-greens', 'Socca with garden leaves', 'main', [main(SALAD, 600, 'Salad leaves'), g(WOODY, 5), g(ONION, 150), p('chickpea-flour', 500), p('oil', 150), p('lemon', 1)],
    ['Whisk the chickpea flour with {1 l} of water, half the oil and {10 g} of salt. Rest it for at least 2 hours.', 'Heat the oven as high as it goes, 280°C if possible, with oiled trays inside.', 'Pour the batter in thinly, scatter with thyme and onion, and bake until blistered, 5 minutes or more in a cooler oven.', 'Cut up, pepper well, and serve hot with the dressed leaves.'], { also: ['lunch'], source: { label: 'Nice tourism: socca', url: 'https://www.explorenicecotedazur.com/explorer/art-de-vivre/gastronomie-et-terroir/recettes-de-cuisine-nicoise/la-socca/' } }),
  r('herb-pasta', 'Pasta with garden pesto', 'main', [main(['basil', 'wild-garlic', 'rocket', 'wild-rocket', 'parsley'], 250), g('garlic', 15), p('pasta', 1000), p('sunflower', 120), p('hard-cheese', 150), p('oil', 250)],
    ['Toast the seeds and let them cool.', 'Pound or blend them with the garlic, leaves and salt, then the cheese and oil.', 'Cook the pasta and keep a cup of the water.', 'Toss off the heat with the pesto and enough water to make it glossy.'], { note: 'Pesto can be frozen in small tubs. Don\'t keep it on a shelf.' }),
  r('petits-farcis', 'Stuffed summer vegetables', 'main', [main('tomato', 1800), main('courgette', 1000), g(ONION, 350), g('garlic', 20), g(SOFT, 40), g('basil', 20), p('rice', 400), p('goat-cheese', 200), p('oil', 100)],
    ['Halve and hollow the vegetables, and chop what comes out. Bake the courgette halves alone for 10 minutes.', 'Soften the onions and garlic, add the chopped insides and cook until thick.', 'Mix with the half-cooked rice, herbs and cheese, and fill the shells.', 'Bake at 180°C for 45 minutes with a splash of water in the dish.'], { note: 'Olives in place of the cheese make it vegan.' }),
  r('eggs-tomato-pepper', 'Eggs in tomatoes and peppers', 'main', [main('tomato', 2000), main('pepper', 800), g(ONION, 400), g('garlic', 20), g(['parsley', 'coriander'], 30), p('eggs', 15), p('paprika', 10), p('cumin', 6), p('oil', 100)],
    ['Soften the onions and peppers slowly in the oil for 15 minutes.', 'Add the garlic, spices and tomatoes and cook to a thick sauce, 25 minutes.', 'Make hollows, break in the eggs, cover, and cook gently until they are set how you like them.', 'Scatter with herbs and bring the pan to the table.'], { also: ['breakfast'], care: EGGS }),
  r('spinach-chickpeas', 'Chickpeas with greens and cumin', 'main', [main(GREENS, 1800, 'Spinach, chard or other greens'), g('garlic', 30), g('tomato', 400), g(ONION, 300), p('chickpeas', 700), p('oil', 120), p('cumin', 8), p('paprika', 10)],
    ['Soak the chickpeas overnight, then boil in fresh water until soft, about 1 hour. Keep the water.', 'Soften the onions and garlic, add the spices, then the tomatoes, and cook down.', 'Add the chickpeas and a ladle or two of their water and simmer for 15 minutes.', 'Wilt in the greens at the end.']),
  r('polenta-greens', 'Soft polenta with garlicky greens', 'main', [main(['chicory', 'kale', 'chard', 'spinach', 'purple-sprouting', 'cabbage'], 1500), g('garlic', 30), g('chilli', 5), p('polenta', 700), p('hard-cheese', 120), p('oil', 120)],
    ['Whisk the polenta into {3.5 l} of boiling salted water and cook gently for as long as the packet says, stirring often.', 'Boil the greens briefly, drain and chop them.', 'Warm the garlic and chilli in the oil, add the greens, and cook until soft and tasty.', 'Beat the cheese into the polenta and spoon the greens on top.'], { also: ['dinner'] }),
  r('stuffed-cabbage', 'Cabbage stuffed with lentils and rice', 'main', [main('cabbage', 1800), g('carrot', 300), g(ONION, 400), g('garlic', 20), g('tomato', 600), g(WOODY, 6), p('lentils', 400), p('rice', 200), p('oil', 100)],
    ['Boil the whole leaves for 4 minutes and cool them.', 'Cook the lentils and the rice separately until just tender.', 'Soften the onions, carrots and garlic, and mix with the lentils, rice and thyme.', 'Roll up in the leaves, pack into a dish, cover with crushed tomatoes and bake at 180°C for 50 minutes.']),
  r('lentils-roots', 'Green lentils with winter roots', 'main', [main(['carrot', 'celeriac', 'parsnip', 'turnip', 'swede'], 1000), g(ONION, 300), g('garlic', 20), g(WOODY, 6), g('parsley', 30), p('lentils', 800), p('oil', 120), p('vinegar', 40), p('mustard', 25)],
    ['Dice the roots small. Soften them with the onions in half the oil.', 'Add the garlic, thyme, lentils and twice their volume of water. Simmer for 25 minutes and salt at the end.', 'Whisk the mustard, vinegar and the rest of the oil and fold through while hot.', 'Finish with parsley. Good warm or cold.'], { also: ['lunch'] }),
  r('roast-roots', 'Roast roots with chickpeas', 'main', [main(ROOTS, 2500, 'Mixed roots'), g(ONION, 400), g('garlic', 40), g(WOODY, 10), p('chickpeas', 500), p('oil', 130), p('vinegar', 30), p('cumin', 6)],
    ['Soak the chickpeas overnight and boil in fresh water until tender, about 1 hour.', 'Cut the roots into wedges and toss with oil, salt, thyme and whole garlic cloves.', 'Roast at 200°C for 30 minutes, add the dry chickpeas and cumin, and roast for 20 more.', 'Splash with vinegar and squeeze out the soft garlic.']),
  r('carrot-chickpea-stew', 'Carrot and chickpea stew', 'main', [main('carrot', 1500), g('tomato', 800), g(ONION, 400), g('garlic', 20), g(['coriander', 'parsley'], 40), p('chickpeas', 600), p('oil', 100), p('cumin', 10), p('paprika', 10), p('raisins', 80)],
    ['Soak the chickpeas overnight and boil in fresh water until tender, about 1 hour.', 'Soften the onions with the garlic and spices.', 'Add thick pieces of carrot, the tomatoes, raisins, chickpeas and some of their water. Simmer, covered, for 40 minutes.', 'Finish with plenty of herbs.']),
  r('crique', 'Crique, the Ardèche potato cake', 'main', [main('potato', 2000), g('garlic', 30), g('parsley', 40), p('eggs', 4), p('oil', 150)],
    ['Grate the potatoes, work quickly, and squeeze out the water in a cloth.', 'Mix with the chopped garlic and parsley, eggs, salt and pepper.', 'Fry thin cakes in hot oil until deep gold, about 5 minutes a side.', 'Keep hot in the oven and serve with a green salad.'], { also: ['lunch'], note: 'It also holds together without the eggs, which makes it vegan.', source: { label: 'The Connexion: the true taste of Ardèche', url: 'https://www.connexionfrance.com/article/Mag/Food-and-Drink/The-true-taste-of-Ardeche-and-french-regional-recipes' } }),
  r('bombine', 'Bombine, slow potatoes with bay and olives', 'main', [main('potato', 2200), g('carrot', 400), g(ONION, 500), g('garlic', 30), g(['bay', ...WOODY], 5, 'Bay or thyme'), p('olives', 150), p('oil', 100)],
    ['Brown the onions well in the oil. Without meat, this is where the taste comes from.', 'Add the garlic, bay, carrots and thick pieces of potato and turn them in the oil.', 'Pour in water to come halfway up, cover tightly, and cook very gently for 45 minutes.', 'Add the olives and cook uncovered until the juices are thick.'], { note: 'The Ardèche dish usually has pork in it.', source: { label: 'Ardèche specialities, Les Ranchisses', url: 'https://www.lesranchisses.fr/en/the-region/specialities-ardeche/' } }),
  r('brassica-gratin', 'Cauliflower or broccoli gratin', 'main', [main(BRASSICA, 2500, 'Cauliflower, broccoli or sprouts'), p('milk', 1200), p('butter', 90), p('cornflour', 70), p('hard-cheese', 250), p('nutmeg', 1), p('mustard', 20)],
    ['Boil the vegetables until barely tender and drain them very well.', 'Mix the cornflour with a little cold milk. Heat the rest with the butter, whisk in the cornflour, and simmer until thick.', 'Season with mustard and nutmeg and melt in most of the cheese.', 'Pour over, top with the rest of the cheese, and bake at 200°C for 25 minutes.'], { note: 'Thickened with cornflour, so it stays gluten free.' }),
  r('squash-chestnut-roast', 'Roast squash with chestnuts and sage', 'main', [main('squash', 2500), g(ONION, 400), g('garlic', 30), g(['sage', ...WOODY], 12), p('chestnuts', 500), p('oil', 120), p('vinegar', 20)],
    ['Cut the squash into thick wedges and the onions into quarters. Oil and salt them.', 'Roast at 200°C for 30 minutes.', 'Add the chestnuts, garlic and sage and roast for 15 minutes more.', 'Sharpen with a little vinegar.']),
  r('onion-tart', 'Pissaladière without anchovies', 'main', [main(ONION, 2500), g(WOODY, 8), p('flour', 600), p('yeast', 5), p('olives', 100), p('oil', 150)],
    ['Make a soft dough with the flour, yeast, {380 ml} of water, {11 g} of salt and a third of the oil. Let it double.', 'Cook the sliced onions with the thyme and oil very slowly, covered, for 1 hour, until melting and pale gold.', 'Press the dough into oiled trays, spread the onions thickly and dot with olives.', 'Bake at 220°C for about 25 minutes.'], { also: ['lunch'] }),
  r('bean-stew', 'Garden bean stew with sage', 'main', [main('dry-bean', 800, 'Dried beans from the garden'), g('tomato', 800), g(ONION, 400), g('carrot', 300), g('garlic', 30), g(['sage', ...WOODY], 8), p('oil', 120)],
    [SOAK, 'Soften the onions, carrots and garlic with the sage.', 'Add the tomatoes and cook down, then the beans with some of their fresh cooking water.', 'Simmer for 40 minutes until creamy. Salt at the end and finish with raw oil.']),

  // Sides
  r('braised-beans', 'Green beans braised with tomato', 'side', [main(BEANS, 1800), g('tomato', 900), g(ONION, 300), g('garlic', 20), g(WOODY, 5), p('oil', 100)],
    ['Soften the onions and garlic in the oil.', 'Add the tomatoes and savory or thyme and cook for 10 minutes.', 'Add the beans and a glass of water, cover, and cook gently for 35 to 45 minutes, until very soft.', 'Serve warm rather than hot.'], { note: 'For the big pickings, and for beans that are a little too large.' }),
  r('caponata', 'Caponata', 'side', [main('aubergine', 1800), g('celery', 250), g('tomato', 700), g(ONION, 300), g('basil', 15), p('olives', 200), p('capers', 40), p('vinegar', 100), p('sugar', 30), p('oil', 200)],
    ['Salt the cubed aubergines for 30 minutes, dry them, and fry or roast in oil until brown.', 'Soften the onions and celery, add the tomatoes, and cook down for 15 minutes.', 'Add the olives, capers, vinegar and sugar and boil for a minute.', 'Fold in the aubergines and cook gently for 10 minutes. Serve at room temperature, ideally the next day.'], { also: ['lunch'], source: { label: 'Not Quite Nigella: Sicilian caponata', url: 'https://www.notquitenigella.com/2025/04/06/caponata/' } }),
  r('roast-peppers', 'Roast peppers with garlic and capers', 'side', [main('pepper', 2000), g('garlic', 10), g('parsley', 20), p('capers', 40), p('oil', 90), p('vinegar', 20)],
    ['Roast the peppers whole at 220°C until black in places, about 35 minutes.', 'Cover for 15 minutes, then peel and seed them, keeping the juice.', 'Dress with the juice, oil, vinegar, sliced garlic, capers and parsley.'], { care: 'Keep in the fridge and eat within 3 days. Garlic in oil is not safe at room temperature.' }),
  r('aubergine-tahini', 'Burnt aubergines with tahini', 'side', [main('aubergine', 2500), g('garlic', 10), g(['parsley', 'mint'], 30), p('tahini', 180), p('lemon', 2), p('oil', 60)],
    ['Prick the aubergines and grill them over a flame or under a hot grill until they collapse.', 'Drain the flesh in a sieve for 15 minutes.', 'Beat the tahini with the lemon, garlic and cold water until pale.', 'Spread the sauce, pile the aubergine on top, and finish with herbs and oil.']),
  r('courgette-fritters', 'Courgette and herb fritters', 'side', [main('courgette', 2000), g(['mint', 'parsley', 'dill', 'basil'], 40), g(['spring-onion', ...ONION], 200), p('chickpea-flour', 350), p('oil', 180)],
    ['Grate and salt the courgettes. After 20 minutes, squeeze them out hard.', 'Mix with the onions, herbs and chickpea flour to a thick batter. Add a splash of water if it needs it.', 'Fry spoonfuls in hot oil until crisp, about 3 minutes a side.'], { also: ['lunch'], note: 'Made for the July glut, big ones included.', care: 'Taste a little of each courgette first. A very bitter one can make people ill, so throw it away.' }),
  r('braised-fennel', 'Fennel braised with tomato', 'side', [main('bulb-fennel', 2200), g('tomato', 800), g('garlic', 20), g(WOODY, 5), p('oil', 90), p('olives', 80)],
    ['Brown thick wedges of fennel in the oil on both sides.', 'Add the garlic, tomatoes and thyme and a little water.', 'Cover and cook gently for 35 minutes. Add the olives at the end.']),
  r('barigoule', 'Artichokes barigoule', 'side', [main('artichoke', 3000), g('carrot', 400), g(ONION, 300), g('garlic', 30), g(WOODY, 6), p('lemon', 3), p('oil', 150)],
    ['Trim the artichokes to their tender hearts and drop them in water with lemon.', 'Soften the onions and carrots in the oil with the garlic and thyme.', 'Add the artichokes, the juice of a lemon and water halfway up. Cover and simmer for 30 to 40 minutes.', 'Boil the juices down and serve warm.']),
  r('asparagus-eggs', 'Asparagus with eggs and herbs', 'side', [main('asparagus', 2000), g(SOFT, 40), p('eggs', 10), p('butter', 100), p('lemon', 1)],
    ['Boil the eggs for 9 minutes, cool and chop them.', 'Cook the asparagus in boiling salted water until just tender, 3 to 6 minutes.', 'Melt the butter with lemon and herbs, pour over, and scatter with egg.'], { also: ['lunch'] }),
  r('roast-brassica', 'Roast cauliflower with capers and almonds', 'side', [main(BRASSICA, 2500, 'Cauliflower, broccoli or sprouts'), g('parsley', 30), g('garlic', 10), p('almonds', 100), p('capers', 40), p('lemon', 2), p('oil', 120)],
    ['Break into florets, leaves too, and toss with oil and salt.', 'Roast at 220°C for 20 to 25 minutes, until charred at the edges.', 'Warm the garlic, capers and chopped almonds in a little oil and add the lemon and parsley.', 'Pour over while hot.']),
  r('potato-herb-salad', 'Warm potato salad with herbs', 'side', [main('potato', 2000), g(SOFT, 60), g(['shallot', 'spring-onion', 'onion'], 120), p('mustard', 30), p('oil', 130), p('vinegar', 50)],
    ['Boil the potatoes in their skins and peel or slice them while hot.', 'Pour the vinegar over first and let it soak in.', 'Fold in the mustard, oil, shallots and herbs.']),
  r('glazed-turnips', 'Glazed turnips', 'side', [main(['turnip', 'kohlrabi', 'swede', 'radish'], 2000), g(WOODY, 4), p('butter', 80), p('honey', 40)],
    ['Put the turnips in one layer with the butter, honey, thyme, salt and a little water.', 'Cover and cook for 10 minutes.', 'Uncover and boil until the water has gone and they shine. Shake the pan so they colour evenly.'], { note: 'The young leaves can be wilted in at the end.', care: HONEY }),
  r('grilled-corn', 'Grilled sweetcorn with herb butter', 'side', [main('sweetcorn', 2500, 'Sweetcorn, on the cob'), g(SOFT, 25), g('garlic', 5), p('butter', 120)],
    ['Pick the cobs just before cooking, as the sugar fades within hours.', 'Boil for 4 minutes, then grill until lightly charred.', 'Roll in the butter, mixed with the garlic and herbs.']),
  r('garlic-bean-puree', 'White bean purée with roast garlic', 'side', [main('garlic', 180), g(['sage', ...WOODY], 6), p('white-beans', 600), p('oil', 120), p('lemon', 1)],
    ['Roast the whole garlic bulbs at 180°C for 40 minutes, wrapped.', SOAK, 'Squeeze the garlic out of its skins and blend with the beans, lemon and most of the oil.', 'Crisp the sage in the last of the oil and pour it over.']),
  r('focaccia', 'Garden herb focaccia', 'side', [main(['rosemary', 'sage', 'thyme', 'oregano'], 20), p('flour', 1000), p('yeast', 7), p('oil', 120)],
    ['Mix the flour, yeast, {720 ml} of water and {18 g} of salt to a wet dough. Fold it over itself a few times in the first hour.', 'Leave overnight in the fridge, or 2 to 3 hours in a warm room, until doubled.', 'Tip into well-oiled trays, stretch, and let it rise again.', 'Dimple with wet fingers, scatter with the herbs, oil and salt, and bake at 220°C for about 25 minutes.'], { also: ['lunch', 'dinner'] }),

  // Sweet things
  r('tourte-blettes', 'Tourte de blettes, sweet chard pie', 'sweet', [main('chard', 1800, 'Chard, green parts only'), g('apple', 600), p('flour', 620), p('butter', 310), p('sugar', 320), p('eggs', 5), p('pine-nuts', 120), p('raisins', 80), p('hard-cheese', 60)],
    ['Make a sweet dough with the flour, butter, {180 g} of the sugar, {2} eggs and a pinch of salt. Rest it for an hour.', 'Shred the chard leaves finely, wash them several times until the water is clear, and dry them very well.', 'Mix with {3} eggs, the rest of the sugar, the raisins, pine nuts and cheese.', 'Line wide tins, {1} of 34 cm in all, fill, lay the sliced apples on top and cover with the rest of the dough.', 'Bake at 180°C for about 40 minutes, and dust with sugar once cold.'], { note: 'The filling usually has a little brandy in it, left out here.', source: { label: 'Nice tourism: tourte de blettes', url: 'https://www.explorenicecotedazur.com/en/explore/art-of-living/gastronomy-and-local-produce/nicoise-recipes/tourte-de-blettes/' } }),
  r('courgette-cake', 'Courgette and lemon cake', 'sweet', [main('courgette', 600), p('flour', 500), p('sugar', 300), p('eggs', 5), p('oil', 250), p('lemon', 2), p('baking-powder', 15)],
    ['Grate the courgettes and squeeze them lightly.', 'Whisk the eggs and sugar until pale, then the oil and lemon zest.', 'Fold in the flour and baking powder, then the courgettes and the juice of one lemon.', 'Bake in {2} loaf tins at 175°C for 45 to 50 minutes.'], { also: ['breakfast'] }),
  r('strawberries-mint', 'Strawberries with yoghurt and mint', 'sweet', [main(['strawberry', 'wild-strawberry', 'raspberry'], 1800), g(['mint', 'lemon-balm', 'apple-mint'], 12), p('yoghurt', 900), p('honey', 80)],
    ['Pick on a dry morning and don\'t wash until just before serving.', 'Halve the large ones and leave for 10 minutes with a spoon of the honey and the shredded mint.', 'Serve over the yoghurt with the juice.'], { also: ['breakfast'], care: HONEY }),
  r('fruit-crumble', 'Garden fruit and oat crumble', 'sweet', [main(['raspberry', 'blackcurrant', 'redcurrant', 'gooseberry', 'rhubarb', 'blueberry', 'strawberry', 'apple', 'plum'], 1800, 'Garden fruit'), p('oats', 280), p('almonds', 180), p('butter', 200), p('sugar', 200)],
    ['Toss the fruit with a third of the sugar, or a little more if it is sharp.', 'Rub the butter into the oats, ground almonds and the rest of the sugar until it clumps.', 'Cover the fruit loosely and bake at 180°C for 35 to 40 minutes, until it bubbles.'], { note: 'With oats sold as gluten free, the whole dish is.', care: 'Use only the stalks of rhubarb. The leaves are poisonous.' }),
  r('berry-clafoutis', 'Berry clafoutis', 'sweet', [main(['raspberry', 'blueberry', 'blackcurrant', 'plum'], 1200), p('eggs', 8), p('milk', 1000), p('flour', 220), p('sugar', 180), p('butter', 60)],
    ['Butter {2} wide dishes and dust them with sugar.', 'Whisk the eggs and sugar, then the flour, then the milk, to a smooth thin batter.', 'Scatter in the fruit, pour the batter over, and bake at 180°C for 40 minutes, until just set.', 'Eat just warm.']),
  r('melon-mint', 'Melon with mint', 'sweet', [main('melon', 3000), g(['mint', 'basil', 'lemon-balm'], 12), p('lemon', 1)],
    ['A ripe melon smells sweet and comes away from its stalk.', 'Chill for an hour, cut into pieces and dress with lemon and shredded mint.'], { also: ['breakfast'] }),

  // Breakfast
  r('fruit-compote', 'Fruit compote for the breakfast table', 'breakfast', [main(['rhubarb', 'apple', 'plum', 'gooseberry', 'blackcurrant', 'redcurrant', 'quince'], 2000, 'Garden fruit'), p('sugar', 200), p('lemon', 1)],
    ['Prepare the fruit and put it in a wide pan with the sugar, lemon and a splash of water.', 'Cook gently until it is soft but still has some shape.', 'Cool, taste for sugar, and keep in the fridge for up to 4 days.'], { note: 'For porridge, yoghurt or granola.', care: 'Use only the stalks of rhubarb. The leaves are poisonous.' }),
  r('garden-tea', 'Fresh herb tea', 'drink', [main(['mint', 'lemon-balm', 'apple-mint'], 50)],
    ['Pick leafy tips in the morning and rinse them.', 'Pour over {2.5 l} of water just off the boil, cover, and leave for 5 minutes.', 'Strain, or serve it cold with ice in the afternoon.'], { also: ['breakfast'] }),

  // To keep
  r('tomato-sauce', 'Roast tomato sauce for the freezer', 'keep', [main('tomato', 5000), g(ONION, 500), g('garlic', 50), g(['basil', ...WOODY], 25), p('oil', 150)],
    ['Halve the tomatoes and roast with the onions, garlic, oil and salt at 180°C for about 1 hour, until dark at the edges.', 'Pass through a mill or blend.', 'Simmer to the thickness you want and stir in the herbs.', 'Cool quickly and freeze in flat tubs, with the date on them.'], { note: 'The way to carry a September glut into winter. The amount is for one pasta meal for ten.', care: 'Freeze it or keep it in the fridge for 3 days. Jars for the shelf need proper sterilising, which this recipe doesn\'t cover.' }),
  r('quick-pickle', 'Quick fridge pickles', 'keep', [main(['cucumber', 'radish', 'carrot', 'cauliflower', 'turnip', 'beetroot', 'onion'], 1500), g(['dill', 'thyme', 'tarragon'], 10), p('vinegar', 600), p('sugar', 60)],
    ['Slice the vegetables and pack them into clean jars with the herbs.', 'Boil the vinegar with {500 ml} of water, the sugar and {25 g} of salt.', 'Pour over while hot, cool, and close.', 'Ready the next day. Keep in the fridge and eat within 2 weeks.'], { care: 'These are for the fridge only, not for the shelf.' }),

  // Drinks, all without alcohol
  r('apple-juice', 'Pressed apple juice', 'drink', [main('apple', 4500), p('lemon', 1)],
    ['Use sound, ripe apples of more than one kind. Throw away any that are mouldy or rotten, and any that lay where animals graze.', 'Wash them well, cut them up, and grate or mill them.', 'Press through a clean cloth and add the lemon juice to slow the browning. This gives about {2.5 l}.', 'Heat to at least 71°C, then cool quickly and chill.'],
    { also: ['breakfast'], care: JUICE, note: 'Heated juice keeps about a week in the fridge. Freeze the rest, with room at the top of the bottle.', source: { label: 'Oregon State University: fruit juice and apple cider', url: 'https://extension.oregonstate.edu/food/preservation/preserving-foods-fruit-juice-apple-cider' } }),
  brew('kombucha', 'Kombucha, the plain brew', [], [], 'Drink it as it is, or flavour it with whatever the herb bed has: about {20 g} of soft leaves such as mint, basil or lemon balm, {6 g} of strong ones such as rosemary, sage or thyme, or {4 g} of lavender flowers.'),
  brew('mint-kombucha', 'Mint kombucha', [main(['mint', 'apple-mint'], 25)], [], 'Bruise the mint'),
  brew('basil-kombucha', 'Basil and strawberry kombucha', [main('basil', 20), g(['strawberry', 'wild-strawberry', 'raspberry'], 200)], [], 'Tear the basil and crush the berries'),
  brew('basil-lemon-kombucha', 'Basil and lemon kombucha', [main('basil', 25)], [p('lemon', 1)], 'Tear the basil and peel the lemon zest in strips'),
  brew('balm-kombucha', 'Lemon balm kombucha', [main('lemon-balm', 30)], [], 'Bruise the lemon balm'),
  brew('rosemary-kombucha', 'Rosemary and lemon kombucha', [main('rosemary', 6)], [p('lemon', 1)], 'Bruise the rosemary sprigs and peel the lemon zest in strips'),
  brew('thyme-berry-kombucha', 'Thyme and berry kombucha', [main('thyme', 6), g(['raspberry', 'blackcurrant', 'blueberry', 'redcurrant', 'bramble'], 200, 'Garden berries')], [], 'Bruise the thyme and crush the berries'),
  brew('sage-apple-kombucha', 'Sage and apple kombucha', [main('sage', 6), g('apple', 250)], [], 'Bruise the sage and grate the washed apple'),
  brew('lavender-kombucha', 'Lavender kombucha', [main('lavender', 4, 'Lavender flowers')], [], 'Rub the flowers from their stalks'),
  brew('tarragon-kombucha', 'Tarragon and plum kombucha', [main('tarragon', 10), g('plum', 200)], [], 'Bruise the tarragon and crush the stoned plums'),
  brew('dill-kombucha', 'Cucumber and dill kombucha', [main('dill', 10), g('cucumber', 200)], [], 'Chop the dill and slice the washed cucumber'),
  brew('blossom-kombucha', 'Lime blossom kombucha', [main('lime-tree', 12, 'Dried lime blossom')], [], 'Crumble the blossom'),
  brew('rhubarb-kombucha', 'Rhubarb and mint kombucha', [main('rhubarb', 250), g(['mint', 'lemon-balm', 'apple-mint'], 10)], [], 'Simmer the sliced rhubarb stalks in a splash of water until soft, cool them completely, and bruise the mint', ' Use only the stalks of rhubarb. The leaves are poisonous.'),
  r('mint-lemonade', 'Mint lemonade', 'drink', [main(['mint', 'apple-mint'], 50), p('lemon', 8), p('sugar', 150)],
    ['Heat the sugar with {300 ml} of water until it dissolves. Take it off the heat, add half the mint, and cool.', 'Strain and add the lemon juice and {2 l} of cold water.', 'Serve over ice with the rest of the mint.']),
  r('balm-iced-tea', 'Iced lemon balm', 'drink', [main('lemon-balm', 60), p('lemon', 2), p('honey', 80)],
    ['Bruise the leaves and pour over {1 l} of water just off the boil. Cover for 10 minutes.', 'Strain, stir in the honey and cool.', 'Add the lemon juice and {1.5 l} of cold water.'], { care: HONEY }),
  r('cucumber-water', 'Cucumber and herb water', 'drink', [main('cucumber', 400), g(['mint', 'lemon-balm', 'basil', 'borage'], 15), p('lemon', 1)],
    ['Slice the cucumber and lemon thinly and bruise the herbs.', 'Cover with {2.5 l} of cold water and leave in the fridge for 1 to 4 hours.', 'Strain, and drink the same day.'], { also: ['lunch'], note: 'For the communal table on hot days. Refill the jug once.' }),
  r('rhubarb-cordial', 'Rhubarb cordial', 'drink', [main('rhubarb', 900), p('sugar', 250), p('lemon', 1)],
    ['Slice the stalks and simmer in {500 ml} of water until they fall apart, about 15 minutes.', 'Drip through a cloth without squeezing.', 'Warm the juice with the sugar and lemon until dissolved, then simmer for 2 minutes and bottle clean.'], { note: `${CORDIAL} It keeps a week in the fridge, or freeze it.`, care: 'Use only the stalks. The leaves are poisonous.' }),
  r('berry-cordial', 'Berry cordial', 'drink', [main(['blackcurrant', 'redcurrant', 'raspberry', 'blueberry', 'strawberry', 'gooseberry', 'bramble'], 700, 'Garden berries'), p('sugar', 250), p('lemon', 1)],
    ['Simmer the berries with {250 ml} of water for 10 minutes, crushing them.', 'Strain through a cloth.', 'Add the sugar and lemon and simmer for 2 minutes, then bottle clean.'], { note: `${CORDIAL} It keeps a week in the fridge, or freeze it.` }),
  r('berry-shrub', 'Berry shrub', 'drink', [main(['raspberry', 'strawberry', 'blackcurrant', 'bramble', 'plum'], 600, 'Garden fruit'), p('sugar', 250), p('vinegar', 250), p('sparkling-water', 2200)],
    ['Crush the fruit with the sugar and leave it in the fridge overnight.', 'Strain, pressing well, and stir in the vinegar.', 'Leave for a day or more in the fridge to soften, then mix with the sparkling water.'], { note: 'An old way to keep summer fruit, sharp enough to stand in for an aperitif. Keep the syrup in the fridge for up to 2 weeks.' }),
  r('elderflower-cordial', 'Elderflower cordial', 'drink', [main('elder', 60, 'Elderflowers, stalks removed'), p('sugar', 350), p('lemon', 2)],
    ['Pick open, dry flowers from the garden\'s own elder late in the morning. Shake them, but don\'t wash them.', 'Strip off as much stalk as you can. Cover with {600 ml} of water, add the lemon zest and simmer for 30 minutes.', 'Strain through a cloth and add the sugar and lemon juice.', 'Bring back to a gentle simmer, skim, and bottle clean.'],
    { when: ['05-20', '06-25'], note: `${CORDIAL} It keeps a few weeks in the fridge.`, care: 'Only use flowers from a bush someone who knows it has named. The leaves, stalks and raw berries of elder are poisonous.', source: { label: 'Woodland Trust: elderflower cordial', url: 'https://www.woodlandtrust.org.uk/blog/2021/06/elderflower-cordial-without-citric-acid/' } }),
  r('tilleul', 'Tilleul, lime blossom tea', 'drink', [main('lime-tree', 25, 'Dried lime blossom')],
    ['Pick the open flowers with their pale leafy wing on a dry day, and dry them in the shade for a week.', 'Pour over {2.5 l} of water just off the boil. Cover for 5 to 10 minutes.', 'Strain. It is the village evening drink.'], { also: ['dinner'] }),
  r('carrot-apple-juice', 'Carrot and apple juice', 'drink', [main('carrot', 2500), g('apple', 1500), p('lemon', 2)],
    ['Scrub the carrots and wash the apples well.', 'Put them through a juicer, or blend with a little water and press through a cloth.', 'Add the lemon juice and serve at once, or chill and drink the same day.'], { also: ['breakfast'], care: JUICE }),
  r('beetroot-juice', 'Beetroot, apple and mint juice', 'drink', [main('beetroot', 1200), g('apple', 2000), g(['mint', 'apple-mint'], 15), p('lemon', 2)],
    ['Scrub the beetroot and wash the apples well.', 'Juice them with the mint, or blend with a little water and press through a cloth.', 'Sharpen with the lemon juice and serve in small glasses the same day.'], { also: ['breakfast'], care: JUICE }),
  r('tomato-juice', 'Garden tomato juice', 'drink', [main('tomato', 3500), g('celery', 150), g('basil', 10), p('lemon', 2)],
    ['Simmer the chopped tomatoes and celery for 20 minutes.', 'Pass through a mill, season with salt, lemon and basil, and cool.', 'Serve very cold. It keeps 3 days in the fridge.'], { also: ['breakfast', 'lunch'] }),
  r('melon-cooler', 'Melon cooler', 'drink', [main('melon', 2000), g(['mint', 'basil'], 10), p('lemon', 2)],
    ['Scrub the skins before cutting. Scoop out the flesh.', 'Blend with the lemon juice and {1 l} of cold water.', 'Strain if you like, add the herbs, and serve straight away over ice.']),
  r('grape-juice', 'Fresh grape juice', 'drink', [main('grape', 4000)],
    ['Wash the bunches and strip the grapes from their stalks.', 'Crush them and heat gently to at least 71°C, stirring.', 'Press through a cloth, cool quickly and chill. This gives about {2.5 l}.'], { also: ['breakfast'], care: JUICE }),
  r('lavender-lemonade', 'Lavender lemonade', 'drink', [main('lavender', 8, 'Lavender flowers'), p('lemon', 8), p('sugar', 160)],
    ['Heat the sugar with {300 ml} of water, add the flowers off the heat, and leave for 10 minutes only. Longer turns it soapy.', 'Strain and cool.', 'Add the lemon juice and {2 l} of still or sparkling water.'], { care: 'Use garden lavender that has not been sprayed.' }),
  r('hot-apple', 'Hot spiced apple with thyme', 'drink', [main('apple', 4000), g(['thyme', 'rosemary'], 5), p('cinnamon', 5), p('lemon', 1)],
    ['Press the apples as for juice. This gives about {2.3 l}.', 'Heat slowly with the cinnamon, thyme and strips of lemon zest until steaming, above 71°C, but not boiling.', 'Keep warm for 15 minutes, strain, and serve in cups around the fire.'], { also: ['dinner'] }),
]
