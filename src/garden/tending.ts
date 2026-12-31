/**
 * Hands-on care for each crop between planting and clearing, beyond feeding and watering.
 * Potato timings follow the RHS growing guide. The rest is general kitchen garden practice.
 */
export type Care = {
  kind: 'Protect' | 'Support' | 'Tend' | 'Prune' | 'Store'
  what: string; why: string
  /** When, as one of: a share of the way to first harvest, days after planting, days before the first
   *  harvest, days after picking ends, or a date each year (written for zone 8a). */
  at?: number; after?: number; before?: number; end?: number; date?: string
  /** Repeats every n days until picking ends. */
  every?: number
}
const T = (at: number, what: string, why: string, every?: number): Care => ({ kind: 'Tend', at, what, why, every })
const S = (what: string, why: string, at?: number): Care => at == null ? { kind: 'Support', after: 0, what, why } : { kind: 'Support', at, what, why }
const Y = (date: string, kind: Care['kind'], what: string, why: string): Care => ({ kind, date, what, why })
const NET: Care = { kind: 'Protect', after: 0, what: 'Cover with fine netting', why: 'Keeps cabbage whites, pigeons and flea beetles off' }
const MULCH = T(0.25, 'Mulch around the plants', '5 cm of straw or compost keeps the soil moist and the weeds down')
const DRY = (what: string, why: string): Care => ({ kind: 'Store', end: 0, what, why })
const thin = (cm: number, after = 25): Care => ({ kind: 'Tend', after, what: `Thin to ${cm} cm apart`, why: 'Crowded seedlings never fill out. Water first, then pull the weakest' })
const BERRY = Y('02-20', 'Tend', 'Mulch with compost', 'Feeds the bush for the year. Keep it off the stems')
const BIRDS = (date: string) => Y(date, 'Protect', 'Net against birds', 'They take the fruit as soon as it colours')

export const TENDING: Record<string, Care[]> = {
  tomato: [S('Put in a tall stake or string', 'Easier now than once the roots have spread'), MULCH, T(0.35, 'Tie in and pinch out side shoots', 'Keeps climbing types to one stem. Leave bush types alone', 7), T(0.95, 'Take off leaves below the lowest fruits', 'Lets air in, so blight finds it harder to start')],
  pepper: [MULCH, S('Tie to a short cane', 'Loaded stems snap', 0.5)],
  chilli: [MULCH, S('Tie to a short cane', 'Loaded stems snap', 0.5)],
  aubergine: [MULCH, S('Tie to a cane', 'The fruit is heavy', 0.45), T(0.85, 'Keep 5 or 6 fruits and pinch out the rest', 'They grow larger and ripen in time')],
  tomatillo: [S('Put in a stake', 'It sprawls without one'), MULCH],
  potato: [{ kind: 'Tend', after: -35, what: 'Stand seed potatoes in a light, cool, frost-free place to sprout', why: 'They are ready at about 2 to 3 cm of shoot. It matters most for early types' },
    T(0.28, 'Earth up', 'When shoots reach about 23 cm, draw soil up until only the top 10 cm shows. Light turns tubers green'), T(0.42, 'Earth up again', 'Aim for a ridge 20 to 30 cm high'),
    T(0.7, 'Look for blight', 'Brown patches in warm, wet weather. Cut off affected tops at once'), DRY('Dry and store', 'Leave a few hours in the sun, then keep sound ones in paper or hessian, dark, cool and frost-free')],
  courgette: [MULCH], cucumber: [S('Put up netting or a trellis', 'Climbing fruit stays clean and straight'), MULCH, T(0.6, 'Tie in the main stem', 'It climbs better with help early on')],
  squash: [MULCH, T(0.65, 'Pinch out the tips once 2 to 4 fruits have set', 'The plant then fills those'), T(0.8, 'Lift the fruits onto straw or a tile', 'Stops them rotting on damp soil'), DRY('Cure for 10 days, then store', 'Warm and dry hardens the skin. Then keep at 10 to 15 °C')],
  melon: [MULCH, T(0.55, 'Pinch out the tips once 3 or 4 fruits have set', 'The plant then ripens those'), T(0.75, 'Lift the fruits onto a tile or straw', 'Keeps them clean and warm')],
  sweetcorn: [T(0.4, 'Draw soil up around the stems', 'Steadies them against wind'), T(0.75, 'Shake the tassels on a still, dry day', 'Pollen falls on the silks, so the cobs fill')],
  'dwarf-bean': [T(0.4, 'Hoe and draw a little soil to the stems', 'Keeps the plants upright')],
  'dry-bean': [T(0.4, 'Hoe and draw a little soil to the stems', 'Keeps the plants upright'), DRY('Hang to finish drying, then shell', 'They keep for a year once they are hard')],
  'climbing-bean': [S('Put up poles about 2 m tall', 'Do it before sowing, so the roots are left alone'), T(0.75, 'Pinch out at the top of the poles', 'The plant then puts its strength into pods')],
  'runner-bean': [S('Put up poles about 2 m tall', 'Do it before sowing, so the roots are left alone'), T(0.75, 'Pinch out at the top of the poles', 'The plant then puts its strength into pods')],
  pea: [{ kind: 'Support', after: 18, what: 'Push in sticks or netting', why: 'They need something to climb from about 10 cm tall' }],
  'broad-bean': [S('Run string around the row', 'Keeps the stems up in wind', 0.6), T(0.85, 'Pinch out the tips once the first pods show', 'Blackfly gather there. The tips can be eaten')],
  garlic: [T(0.35, 'Weed by hand', 'Garlic is easily crowded out'), { kind: 'Tend', before: 25, what: 'Snap off any flower stalks', why: 'Hardneck types make them, and the bulb grows larger without' }, DRY('Dry for 2 to 4 weeks', 'Somewhere airy out of the sun, before trimming and storing')],
  onion: [T(0.3, 'Weed by hand', 'Their thin leaves lose to weeds'), DRY('Dry for 2 weeks', 'Somewhere airy, until the necks are papery')],
  shallot: [T(0.3, 'Weed by hand', 'Their thin leaves lose to weeds'), DRY('Dry for 2 weeks', 'Somewhere airy, until the necks are papery')],
  leek: [T(0.5, 'Draw soil up around the stems', 'Gives longer white shanks'), T(0.75, 'Draw soil up again', 'Keep it out of the leaf joints')],
  carrot: [{ kind: 'Protect', after: 0, what: 'Cover with fleece or fine netting', why: 'Keeps carrot fly out' }, thin(5)], parsnip: [thin(15, 35)],
  beetroot: [thin(10)], radish: [thin(3, 10)], turnip: [NET, thin(15)], swede: [NET, thin(23, 28)], kohlrabi: [NET, thin(20)],
  chard: [thin(30, 28)], spinach: [thin(10, 20)], lettuce: [thin(25)], chicory: [thin(25)],
  endive: [thin(30), { kind: 'Tend', before: 10, what: 'Cover the hearts with a plate or pot', why: 'Ten days in the dark makes them pale and less bitter' }],
  kale: [NET, S('Firm the soil and stake tall plants', 'Wind rocks them loose', 0.7)], cabbage: [NET, T(0.5, 'Firm the soil around the stems', 'A loose plant makes a loose heart')], broccoli: [NET],
  cauliflower: [NET, { kind: 'Tend', before: 10, what: 'Fold a few leaves over the heads', why: 'Sun turns them yellow' }],
  brussels: [NET, S('Stake and firm in', 'Rocking roots gives loose sprouts', 0.5), T(0.85, 'Take off yellow lower leaves', 'Lets air around the sprouts')], 'purple-sprouting': [NET, S('Stake and firm in', 'It stands all winter', 0.4)],
  rocket: [NET], mizuna: [NET],
  celeriac: [T(0.7, 'Take off the lowest leaves', 'Lets the root swell')], celery: [{ kind: 'Tend', before: 21, what: 'Wrap the stems in card', why: 'Paler, sweeter stems. Self-blanching types don\'t need it' }],
  'bulb-fennel': [thin(25), T(0.75, 'Draw soil around the bulbs', 'Keeps them white and tender')],
  basil: [T(0.8, 'Pinch out the tips', 'Delays flowering and makes it bushy', 10)], calendula: [T(1, 'Take off faded flowers', 'More keep coming', 7)], sunflower: [S('Tie to a stake', 'The heads are heavy', 0.5)],
  strawberry: [Y('05-01', 'Tend', 'Tuck straw under the plants', 'Keeps the fruit clean and off wet soil'), BIRDS('05-12'), Y('06-20', 'Tend', 'Cut off runners', 'They take strength from the plant. Root a few if you want more'), Y('07-10', 'Prune', 'Cut the old leaves back to about 10 cm', 'After the last fruit, so fresh leaves grow')],
  raspberry: [Y('02-10', 'Prune', 'Cut autumn-fruiting canes to the ground', 'Leave summer-fruiting canes standing'), BERRY, Y('08-10', 'Prune', 'Cut summer canes that have fruited, and tie in new ones', 'Next summer\'s fruit grows on the new canes')],
  blackcurrant: [BERRY, BIRDS('06-10'), Y('12-01', 'Prune', 'Cut out a third of the oldest stems at the base', 'Young wood fruits best')],
  redcurrant: [Y('02-10', 'Prune', 'Shorten side shoots to two buds', 'Fruit forms at the base of short spurs'), BERRY, BIRDS('06-05')], gooseberry: [Y('02-10', 'Prune', 'Open up the middle and shorten side shoots', 'Easier picking and less mildew'), BERRY, BIRDS('05-25')],
  blueberry: [Y('02-20', 'Prune', 'Take out dead and very old stems', 'Only from the fourth year'), Y('03-10', 'Tend', 'Mulch with pine bark', 'Keeps the soil acid, which it needs'), BIRDS('06-20')],
  grape: [Y('01-20', 'Prune', 'Winter prune while it is dormant', 'Later cuts bleed sap'), Y('05-20', 'Support', 'Tie in the new shoots', 'Before wind breaks them'), Y('07-05', 'Prune', 'Shorten side shoots and thin leaves over the bunches', 'Sun and air ripen the grapes')],
  rhubarb: [Y('02-15', 'Tend', 'Mulch around the crown', 'Not over it, or it rots'), Y('04-20', 'Tend', 'Cut out flower stalks', 'They take strength from the leaves')],
  asparagus: [Y('02-25', 'Tend', 'Weed by hand and mulch', 'The roots are shallow, so don\'t hoe'), Y('06-12', 'Tend', 'Stop cutting and let the ferns grow', 'They feed next year\'s spears'), Y('11-10', 'Prune', 'Cut down the yellow ferns', 'Clears away asparagus beetle')],
  artichoke: [Y('08-20', 'Prune', 'Cut stems that have finished to the ground', 'Fresh leaves follow in autumn'), Y('11-15', 'Protect', 'Mulch the crown deeply', 'Straw or leaves carry it through hard frost')],
  'jerusalem-artichoke': [Y('06-20', 'Support', 'Tie the stems to a wire or stakes', 'They reach 2 to 3 m'), Y('11-01', 'Prune', 'Cut the stems to about 15 cm', 'Marks where to dig')],
  horseradish: [Y('11-05', 'Tend', 'Lift and replant a piece of root', 'Take out every other piece, because it spreads')],
  comfrey: [Y('05-10', 'Prune', 'Cut to 5 cm for feed or mulch', 'It grows back in weeks'), Y('06-25', 'Prune', 'Cut again', 'Rich in potash for fruiting crops'), Y('08-15', 'Prune', 'Last cut of the year', 'Leaves it time to recover')],
  lavender: [Y('08-20', 'Prune', 'Trim after flowering', 'Stay in the leafy growth, because bare wood doesn\'t regrow')], rosemary: [Y('05-20', 'Prune', 'Trim after flowering', 'Keeps it bushy. Don\'t cut into bare wood')],
  sage: [Y('04-10', 'Prune', 'Cut back by about a third', 'Once new shoots show')], thyme: [Y('07-15', 'Prune', 'Trim after flowering', 'Stops it going woody')], 'winter-savory': [Y('04-05', 'Prune', 'Cut back to about 10 cm', 'New shoots are the tenderest')],
  oregano: [Y('03-01', 'Prune', 'Clear last year\'s stems', 'Makes way for new growth'), Y('07-25', 'Prune', 'Cut back after flowering', 'Gives a second flush of leaves')],
  chives: [Y('06-15', 'Prune', 'Cut to 3 cm after flowering', 'Fresh leaves come in about 3 weeks')], lovage: [Y('06-15', 'Prune', 'Cut back old stems', 'Fresh leaves follow')],
  mint: [Y('07-25', 'Prune', 'Cut down after flowering', 'Clears rust and brings fresh leaves')], 'apple-mint': [Y('07-25', 'Prune', 'Cut down after flowering', 'Clears rust and brings fresh leaves')], 'lemon-balm': [Y('06-25', 'Prune', 'Cut back before it seeds', 'Otherwise it comes up everywhere')],
  tarragon: [Y('11-05', 'Protect', 'Cover the roots with straw', 'Cold, wet soil kills it')], sorrel: [Y('05-15', 'Tend', 'Cut out flower stalks', 'Keeps the leaves coming')], nettle: [Y('06-12', 'Prune', 'Cut down before it seeds', 'Stops it spreading. Makes good feed')],
  hop: [Y('04-01', 'Support', 'Put up tall strings', 'It climbs 5 m or more'), Y('11-10', 'Prune', 'Cut the old stems down', 'It grows again from the root')],
}

/** Days between pickings while it crops. Crops not listed are taken in one go or as needed. */
export const PICK_EVERY: Record<string, number> = {
  courgette: 2, cucumber: 2, 'climbing-bean': 3, 'dwarf-bean': 3, 'runner-bean': 2, pea: 2, 'broad-bean': 4, tomato: 3, tomatillo: 4, pepper: 5, chilli: 7, aubergine: 5,
  raspberry: 2, strawberry: 2, 'wild-strawberry': 2, blueberry: 5, asparagus: 2, spinach: 4, chard: 7, kale: 7, 'salad-leaves': 5, rocket: 5, basil: 7, 'nz-spinach': 7, artichoke: 5, nasturtium: 4, calendula: 4, amaranth: 7,
}
/** Harvested in one go when they are ready. */
export const AT_ONCE = new Set(['garlic', 'onion', 'shallot', 'potato', 'squash', 'dry-bean', 'sunflower'])
