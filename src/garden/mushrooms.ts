import type { Lookalike, SourceKey } from './lookalikes'

export type Mushroom = {
  key: string; name: string; latin: string; fr: string; color: string
  /** MM-DD to MM-DD across the whole department. */
  season: [string, string]
  habitat: string
  look: string[]
  mistakes: { key: string; tell: string; source: SourceKey }[]
  use: string
  caution: string
  /** First Nature page the description was checked against. */
  page?: string
}

const COOK = 'Cook it for at least 20 minutes.'

export const MUSHROOMS: Mushroom[] = [
  {
    key: 'cep', name: 'Cep, penny bun', latin: 'Boletus edulis', fr: 'Cèpe de Bordeaux', color: '#9a6638', season: ['07-01', '11-15'], page: 'boletus-edulis',
    habitat: 'Edges and clearings under beech, chestnut, oak, spruce and pine, on the slopes and up to the plateau',
    look: ['Sponge of tiny tubes under the cap, never gills', 'Pores white, then yellow to olive, and they don\'t change colour when pressed', 'Fat pale stem with a fine white net near the top', 'Flesh stays white when cut'],
    mistakes: [{ key: 'satan', tell: 'Leave any bolete with red or orange pores, a red net on the stem, or flesh that turns blue.', source: 'vapko' }, { key: 'bitter-bolete', tell: 'Its pores turn pinkish and the net on the stem is dark. It is so bitter that one ruins the pan.', source: 'vapko' }],
    use: 'Fried in butter, in omelettes, or sliced and dried.', caution: COOK,
  },
  {
    key: 'summer-cep', name: 'Summer cep', latin: 'Boletus reticulatus', fr: 'Cèpe d\'été', color: '#b48a55', season: ['05-25', '10-10'], page: 'boletus-reticulatus',
    habitat: 'Warm oak and chestnut woods, after summer storms',
    look: ['Dry, velvety light brown cap that often cracks', 'White pores turning greenish-yellow, with no colour change when pressed', 'Pale net running well down the stem', 'Flesh stays white when cut'],
    mistakes: [{ key: 'satan', tell: 'It shares the same warm woods. Red pores, a red net or blue flesh means leave it.', source: 'vapko' }, { key: 'bitter-bolete', tell: 'Pinkish pores and a dark net.', source: 'vapko' }],
    use: 'Like the autumn cep.', caution: COOK + ' Often full of maggots, so slice it on the spot.',
  },
  {
    key: 'bronze-cep', name: 'Bronze cep', latin: 'Boletus aereus', fr: 'Tête de nègre, cèpe bronzé', color: '#4f3a2b', season: ['08-01', '11-20'], page: 'boletus-aereus',
    habitat: 'Warm oak and chestnut woods in the south and on the lower slopes',
    look: ['Very dark brown, almost black cap', 'White to cream pores that don\'t turn blue', 'Firm, barrel-shaped stem with a fine brown net', 'Flesh stays white when cut'],
    mistakes: [{ key: 'satan', tell: 'Satan\'s bolete has a pale grey cap, red pores and flesh that turns blue.', source: 'vapko' }, { key: 'bitter-bolete', tell: 'Pinkish pores and very bitter flesh.', source: 'vapko' }],
    use: 'The firmest cep, good sliced and fried or dried.', caution: COOK,
  },
  {
    key: 'girolle', name: 'Chanterelle, girolle', latin: 'Cantharellus cibarius', fr: 'Girolle', color: '#e0a526', season: ['06-01', '11-15'], page: 'cantharellus-cibarius',
    habitat: 'Acid soil under chestnut, oak and beech, in moss and beside paths. Your catalogue names the Ouvèze valley below Privas, from June, a few days after fine rain',
    look: ['Blunt, forked ridges running down the stem, which you can\'t peel off like gills', 'Egg-yellow all over, with paler, solid flesh inside', 'Faint smell of apricot', 'Grows from the soil, singly or scattered'],
    mistakes: [{ key: 'olive', tell: 'This one sends most people to a poison centre. It has thin true gills and grows in tight clumps from wood, stumps or buried roots.', source: 'anses-fungi' }, { key: 'false-chanterelle', tell: 'Thin, soft, crowded orange gills that fork, and thin flesh.', source: 'vapko' }],
    use: 'Quickly fried with garlic and parsley, then simmered.', caution: COOK,
  },
  {
    key: 'winter-chanterelle', name: 'Winter chanterelle', latin: 'Craterellus tubaeformis', fr: 'Chanterelle en tube, chanterelle grise', color: '#a8873f', season: ['09-20', '12-31'],
    habitat: 'Moss under spruce, pine and beech, in large groups on the cool slopes and plateau',
    look: ['Thin brown cap with a hole or dip in the middle', 'Hollow yellow stem, like a tube', 'Greyish forked ridges instead of gills'],
    mistakes: [{ key: 'webcap', tell: 'Deadly webcaps grow in the same moss. They are rusty orange with true gills and a solid stem. Check each one, not the patch.', source: 'botany' }],
    use: 'Dries very well. Good in sauces.', caution: COOK,
  },
  {
    key: 'black-trumpet', name: 'Horn of plenty', latin: 'Craterellus cornucopioides', fr: 'Trompette de la mort', color: '#3b3a3d', season: ['08-20', '12-10'], page: 'craterellus-cornucopioides',
    habitat: 'Damp leaf litter under beech and oak, in large troops',
    look: ['Black or dark grey funnel, hollow to the base', 'Outside is smooth or slightly wrinkled, with no gills', 'Thin, leathery flesh'],
    mistakes: [],
    use: 'Dried and powdered, or in sauces and terrines.', caution: COOK + ' Split each one to clean out insects and grit.',
  },
  {
    key: 'hedgehog', name: 'Hedgehog mushroom', latin: 'Hydnum repandum', fr: 'Pied-de-mouton', color: '#e2b987', season: ['08-15', '12-20'], page: 'hydnum-repandum',
    habitat: 'Damp beech, oak, chestnut and conifer woods, in rings and lines',
    look: ['Soft spines under the cap instead of gills or pores', 'Cream to pale orange, uneven cap', 'Solid white stem, often off centre'],
    mistakes: [],
    use: 'Stews and fricassees. One of the easiest to learn, because of the spines.', caution: COOK + ' Large old ones turn bitter, so choose young ones.',
  },
  {
    key: 'parasol', name: 'Parasol', latin: 'Macrolepiota procera', fr: 'Coulemelle', color: '#b79a77', season: ['07-15', '11-20'], page: 'macrolepiota-procera',
    habitat: 'Meadows, clearings and grassy wood edges',
    look: ['Tall: open caps are wider than 15 cm', 'Snakeskin pattern on the stem', 'Thick double ring that slides up and down', 'White gills and white flesh that doesn\'t turn red'],
    mistakes: [{ key: 'death-cap', tell: 'Dig up the whole foot. A death cap has a white bag around its base, a fixed ring and a smooth stem.', source: 'anses-fungi' }, { key: 'small-lepiota', tell: 'Never pick a parasol with a cap under 10 cm. Small lepiotas hold the same poison as the death cap.', source: 'nature' }],
    use: 'Young caps in breadcrumbs. The stem is too tough.', caution: COOK + ' Anses links the most serious mix-ups in France to this mushroom, so leave it to people with experience.',
  },
  {
    key: 'morel', name: 'Morel', latin: 'Morchella esculenta', fr: 'Morille', color: '#b08d52', season: ['03-15', '05-25'], page: 'morchella-esculenta',
    habitat: 'Limestone soil under ash, elm and old apple trees, and on river banks and disturbed ground',
    look: ['Cap is a honeycomb of deep pits', 'Completely hollow from tip to foot when split', 'Cap joined to the stem at the bottom edge'],
    mistakes: [{ key: 'false-morel', tell: 'Its cap is folded like a brain, not pitted, and the inside is chambered. It can kill.', source: 'vapko' }],
    use: 'In cream sauce, and even better dried first.', caution: 'Poisonous raw or undercooked. Cook it for at least 20 minutes and don\'t eat a large helping.',
  },
  {
    key: 'shaggy-inkcap', name: 'Shaggy inkcap', latin: 'Coprinus comatus', fr: 'Coprin chevelu', color: '#cfc7ba', season: ['04-15', '11-30'], page: 'coprinus-comatus',
    habitat: 'Lawns, verges and path edges, often after rain',
    look: ['Tall white egg with shaggy, curling scales', 'Gills white, then pink, then melting into black ink', 'Hollow stem with a small loose ring'],
    mistakes: [{ key: 'common-inkcap', tell: 'Grey and smooth, with no shaggy scales. It makes you ill with any alcohol for days.', source: 'vapko' }],
    use: 'Fried or in soup, the day you pick it.', caution: COOK + ' Only take ones with pure white gills, and cook them within a couple of hours. Avoid roadsides.',
  },
  {
    key: 'saffron-milkcap', name: 'Saffron milkcap', latin: 'Lactarius deliciosus', fr: 'Lactaire délicieux', color: '#d9803a', season: ['09-01', '12-15'], page: 'lactarius-deliciosus',
    habitat: 'Grass and needles under pine',
    look: ['Bleeds carrot-orange milk when cut', 'Orange cap with darker rings', 'Bruises green', 'Small orange pits on a hollow stem'],
    mistakes: [{ key: 'woolly-milkcap', tell: 'White milk and a shaggy pink cap edge, near birch. Only carrot-orange or wine-red milk is right.', source: 'nature' }],
    use: 'Grilled with garlic and olive oil.', caution: COOK + ' It can turn your urine orange, which is harmless.',
  },
  {
    key: 'beefsteak', name: 'Beefsteak fungus', latin: 'Fistulina hepatica', fr: 'Langue de bœuf', color: '#a63a30', season: ['07-15', '11-10'], page: 'fistulina-hepatica',
    habitat: 'Low on the trunks of old chestnuts and oaks',
    look: ['Red tongue growing straight out of the trunk', 'Flesh streaked like raw meat, with red juice', 'Yellowish pores made of separate little tubes'],
    mistakes: [],
    use: 'Thin slices, soaked and cooked for a long time. Sharp in taste.', caution: COOK + ' Young ones only.',
  },
  {
    key: 'fairy-ring', name: 'Fairy ring champignon', latin: 'Marasmius oreades', fr: 'Mousseron, faux mousseron', color: '#c99c63', season: ['04-20', '11-15'], page: 'marasmius-oreades',
    habitat: 'Short grass in pastures and lawns, in rings',
    look: ['Tough stem that bends and twists without breaking', 'Widely spaced cream gills', 'Tan cap with a low bump in the middle', 'Dries up, then revives in water'],
    mistakes: [{ key: 'fools-funnel', tell: 'Grows in the same rings and can kill. White, with crowded gills that run onto the stem, a flat or dipped cap and no bump.', source: 'nature' }],
    use: 'Caps only, dried or in sauces.', caution: COOK + ' Leave it to people with experience. Check every single one.',
  },
  {
    key: 'caesar', name: 'Caesar\'s mushroom', latin: 'Amanita caesarea', fr: 'Oronge, amanite des Césars', color: '#dd6a24', season: ['08-01', '11-10'], page: 'amanita-caesarea',
    habitat: 'Warm oak and chestnut woods on acid soil in the south',
    look: ['Gills, ring and stem all golden yellow', 'Smooth orange cap with a grooved edge', 'Large white bag around the foot'],
    mistakes: [{ key: 'fly-agaric', tell: 'White gills, a white stem and white warts that rain can wash off.', source: 'botany' }, { key: 'death-cap', tell: 'Same white bag, but white gills. Never pick it as a closed egg, when they look alike.', source: 'botany' }],
    use: 'Famous since the Romans. Shown here so that you can recognise it.', caution: 'It belongs to the same family as the death cap, so only pick it with an expert beside you. ' + COOK,
  },
]

const L = (key: string, name: string, latin: string, fr: string, danger: Lookalike['danger'], look: string): Lookalike => ({ key, name, latin, fr, danger, look, mushroom: true })

export const TOXIC_MUSHROOMS: Lookalike[] = [
  L('death-cap', 'Death cap', 'Amanita phalloides', 'Amanite phalloïde', 'deadly', 'Greenish, yellowish or white cap, white gills, a ring, and a white bag around the base that is often buried. Symptoms start 6 or more hours after the meal, when the liver is already damaged.'),
  L('small-lepiota', 'Deadly dapperling', 'Lepiota brunneoincarnata', 'Lépiote brun-rosé', 'deadly', 'A small parasol, 3 to 7 cm across, with brown-pink scales. Holds the same poison as the death cap.'),
  L('webcap', 'Deadly webcap', 'Cortinarius orellanus, C. rubellus', 'Cortinaire couleur de rocou', 'deadly', 'Rusty orange all over, with widely spaced true gills. Destroys the kidneys, with symptoms days later.'),
  L('olive', 'Olive tree fungus', 'Omphalotus olearius', 'Clitocybe de l\'olivier', 'poisonous', 'Bright orange with thin, crowded, true gills. Grows in clumps from wood or buried roots.'),
  L('false-chanterelle', 'False chanterelle', 'Hygrophoropsis aurantiaca', 'Fausse girolle', 'inedible', 'Orange with soft, thin, forking gills. Not worth eating, and upsets some stomachs.'),
  L('satan', 'Satan\'s bolete', 'Rubroboletus satanas', 'Bolet Satan', 'poisonous', 'Pale grey cap, red pores, swollen stem with a red net. Flesh slowly turns blue.'),
  L('bitter-bolete', 'Bitter bolete', 'Tylopilus felleus', 'Bolet amer, bolet de fiel', 'inedible', 'Pores turn pinkish. Dark brown net on the stem. Not dangerous, but far too bitter to eat.'),
  L('false-morel', 'False morel', 'Gyromitra esculenta', 'Gyromitre', 'deadly', 'Reddish-brown cap folded like a brain. Found in spring under conifers.'),
  L('common-inkcap', 'Common inkcap', 'Coprinopsis atramentaria', 'Coprin noir d\'encre', 'poisonous', 'Smooth grey cap in clumps. Causes flushing and sickness if you drink alcohol within a few days.'),
  L('woolly-milkcap', 'Woolly milkcap', 'Lactarius torminosus', 'Lactaire à toison', 'poisonous', 'Pink cap with a shaggy, inrolled edge and white, burning milk.'),
  L('fools-funnel', 'Fool\'s funnel', 'Clitocybe rivulosa', 'Clitocybe blanchi', 'deadly', 'Small, whitish and frosted, in rings on grass. Crowded gills run onto the stem.'),
  L('fly-agaric', 'Fly agaric', 'Amanita muscaria', 'Amanite tue-mouches', 'poisonous', 'Red or orange cap, usually with white warts. White gills and stem.'),
]
