export type SourceKey = 'anses-pairs' | 'anses-crocus' | 'anses-summer' | 'msu' | 'anses-fungi' | 'vapko' | 'nature' | 'botany'
export type Lookalike = {
  key: string; name: string; latin: string; fr: string
  danger: 'deadly' | 'poisonous' | 'inedible'
  look: string
  mushroom?: boolean
}
const L = (key: string, name: string, latin: string, fr: string, danger: Lookalike['danger'], look: string): Lookalike => ({ key, name, latin, fr, danger, look })

/** Poisonous plants that get picked by mistake. */
export const LOOKALIKES: Lookalike[] = [
  L('autumn-crocus', 'Autumn crocus', 'Colchicum autumnale', 'Colchique', 'deadly', 'Stiff, fleshy leaves with no stalk, rising straight from the ground in a tuft. No garlic smell. The mauve flowers only come in autumn, so in spring you see leaves alone.'),
  L('lily-of-the-valley', 'Lily of the valley', 'Convallaria majalis', 'Muguet', 'deadly', 'Leaves in twos or threes, wrapped around each other at the base. No garlic smell.'),
  L('arum', 'Lords-and-ladies', 'Arum maculatum, A. italicum', 'Gouet, arum', 'poisonous', 'Glossy arrow-shaped leaves with a net of veins and rounded or outward-pointing lobes. Burns the mouth.'),
  L('foxglove', 'Foxglove', 'Digitalis purpurea', 'Digitale pourpre', 'deadly', 'Soft downy leaves in a rosette with finely toothed edges, and leaf stalks with wings. Very common on Ardèche banks and clearings.'),
  L('dwarf-elder', 'Dwarf elder', 'Sambucus ebulus', 'Sureau hièble', 'poisonous', 'A soft green plant with no wood, usually under 1.5 m. Berries stand upright.'),
  L('black-honeysuckle', 'Black-berried honeysuckle', 'Lonicera nigra', 'Chèvrefeuille à baies noires', 'poisonous', 'A tall woodland shrub. Berries are joined in pairs on one stalk.'),
  L('belladonna', 'Deadly nightshade', 'Atropa bella-donna', 'Belladone', 'deadly', 'Shiny black berries like cherries, each sitting on a green five-pointed star. A few can kill.'),
  L('horse-chestnut', 'Horse chestnut', 'Aesculus hippocastanum', 'Marronnier d\'Inde', 'poisonous', 'Husk has a few short, thick spikes. The nut is round and smooth with no pointed tip. Leaflets spread like a hand.'),
  L('oleander', 'Oleander', 'Nerium oleander', 'Laurier rose', 'deadly', 'Long narrow leaves in threes around the stem. No bay scent when crushed. Garden shrub with pink, white or red flowers.'),
  L('hemlock', 'Hemlock', 'Conium maculatum', 'Grande ciguë', 'deadly', 'Smooth hollow stem with purple blotches. Smells of mice, never of aniseed.'),
  L('water-dropwort', 'Hemlock water-dropwort', 'Oenanthe crocata', 'Œnanthe safranée', 'deadly', 'Grows in wet places, with leaves like parsley or celery and roots like small parsnips. One root can kill.'),
  L('spurge', 'Spurge', 'Euphorbia peplus, E. maculata', 'Euphorbe', 'poisonous', 'Broken stems ooze white milk that burns the skin and eyes.'),
  L('pimpernel', 'Scarlet pimpernel', 'Lysimachia arvensis', 'Mouron rouge', 'poisonous', 'Square stems with no hairs, black dots under the leaves, and red or blue flowers.'),
  L('thorn-apple', 'Thorn apple', 'Datura stramonium', 'Datura, stramoine', 'deadly', 'Large, jagged leaves with a bad smell, white trumpet flowers and spiny seed cases.'),
  L('mercury', 'Annual mercury', 'Mercurialis annua', 'Mercuriale annuelle', 'poisonous', 'Leaves in opposite pairs, bright green and never floury. A common weed of vegetable gardens.'),
  L('laburnum', 'Laburnum', 'Laburnum anagyroides', 'Cytise, faux ébénier', 'deadly', 'Yellow flowers in hanging clusters, and leaves in threes.'),
  L('savin', 'Savin juniper', 'Juniperus sabina', 'Genévrier sabine', 'poisonous', 'Low mountain shrub with flat, scale-like leaves that smell foul when crushed.'),
  L('privet', 'Wild privet', 'Ligustrum vulgare', 'Troène', 'poisonous', 'Tight upright clusters of shiny black berries at the shoot tips, with narrow leaves in pairs and no thorns.'),
  L('mezereon', 'Mezereon', 'Daphne mezereum', 'Bois-joli', 'deadly', 'Red berries sitting directly on a bare stem below the leaves.'),
  L('redoul', 'Redoul', 'Coriaria myrtifolia', 'Redoul', 'deadly', 'Berries look a little like blackberries, but the shrub has no thorns and its smooth leaves are in pairs with three veins.'),
]

export const SOURCES: Record<SourceKey, { label: string; url: string }> = {
  'anses-pairs': { label: 'Anses, plant mix-ups', url: 'https://www.anses.fr/fr/content/confusion-entre-plantes-toxiques-et-plantes-comestibles' },
  'anses-crocus': { label: 'Anses, wild garlic and autumn crocus', url: 'https://www.anses.fr/fr/content/gare-aux-confusions-entre-colchique-et-ail-des-ours-0' },
  'anses-summer': { label: 'Anses, summer plant poisonings', url: 'https://www.anses.fr/fr/actualite/cet-ete-quelles-plantes-faire-attention-eviter-intoxications' },
  msu: { label: 'Mississippi State University Extension', url: 'https://extension.msstate.edu/publications/forgotten-foods-common-purslane' },
  'anses-fungi': { label: 'Anses, mushroom picking', url: 'https://www.anses.fr/fr/content/cueillette-des-champignons-vigilance-face-aux-risques-dintoxications' },
  vapko: { label: 'Vapko, Swiss mushroom inspectors', url: 'https://www.vapko.ch/phocadownload/public/FR/A-Z/confusions.pdf' },
  nature: { label: 'First Nature', url: 'https://www.first-nature.com/fungi/' },
  botany: { label: 'General knowledge, not yet checked against a published guide', url: '' },
}
