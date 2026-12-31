/** The practical part of Michael's "Foraging in France" catalogue (December 2026), kept to what helps on the day. */
export const PREFACE: { title: string; points: string[] }[] = [
  { title: 'Whose land is it?', points: [
    'Everything that grows belongs to the owner of the ground, even with no fence or sign. About three quarters of French forest is private.',
    'In the Ardèche, family picking of mushrooms is tolerated up to 5 kg per person per day where land isn\'t reserved or posted. On marked land you need the owner\'s written permission.',
    'In state forest, keep to 5 litres of mushrooms or chestnuts, and a handful of flowers. Selling is not allowed.',
    'Chestnuts and wild bilberries are income for local farms. Always ask first.',
    'In the Gorges de l\'Ardèche reserve, ask the managers before picking anything: gorgesdelardeche.fr.',
  ] },
  { title: 'Before you leave', points: [
    'Check the noticeboard at the town hall and ardeche.gouv.fr. Rules can change each season, and communes can add their own.',
    'Check that the plant isn\'t protected, at inpn.mnhn.fr.',
    'Check hunting days, wear something bright, and tell someone where you\'re going.',
    'Take a basket or crate, a knife, a field guide, water, a whistle and a charged phone. Plastic bags make mushrooms rot.',
  ] },
  { title: 'While you pick', points: [
    'Lift the whole mushroom, base included. The part left in the ground can be the part that tells you it is deadly.',
    'Keep each kind apart, and anything you\'re unsure of in its own bag.',
    'Leave the old, the tiny and most of the patch. Don\'t rake the soil.',
    'Skip roadsides, sprayed fields, and streams below grazing animals.',
  ] },
  { title: 'If it were ever eaten', points: [
    'Have mushrooms checked by a pharmacist trained in mushrooms, or by the Société Mycologique d\'Ardèche in Privas, which runs free sessions in October and November.',
    'Don\'t trust a phone app for mushrooms. Apps are behind many poisonings.',
    'Photograph what you picked and keep some aside. It helps the poison centre.',
    'Cook wild mushrooms for at least 20 minutes, eat a small portion, and never give them to young children.',
    'Wash low-growing plants and berries well, or better, cook them. They can carry fox tapeworm, and freezing doesn\'t kill it.',
  ] },
]

export const EMERGENCY = [
  { name: 'Poison centre, Lyon', note: 'Day and night, covers the Ardèche', number: '04 72 11 69 11' },
  { name: 'Emergency', note: 'Fainting or trouble breathing', number: '15' },
  { name: 'European emergency number', note: 'Any emergency', number: '112' },
]

export const GUIDE_SOURCES = [
  { label: 'Ardèche préfecture, mushroom picking rules (2021)', url: 'https://www.ardeche.gouv.fr/contenu/telechargement/16500/136398/file/cp_cueillette_des_champignons.pdf' },
  { label: 'Anses, mushroom picking', url: 'https://www.anses.fr/fr/content/cueillette-des-champignons-vigilance-face-aux-risques-dintoxications' },
  { label: 'Anses, edible and poisonous plants', url: 'https://www.anses.fr/fr/content/plante-comestible-et-plante-toxique-gare-aux-confusions' },
  { label: 'Swiss health office, fox tapeworm', url: 'https://www.bag.admin.ch/fr/tenia-du-renard-echinococcose' },
]
