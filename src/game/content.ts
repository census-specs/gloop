import type {AnatomySign, BacteriaNPC} from './types';

export const CELL_SIGNS: AnatomySign[] = [
  // --- MONDE 1 : LA BOUCHE ---
  {
    id: 'tooth-enamel',
    levelId: 'mouth_teeth',
    x: 470,
    y: 560,
    title: "L'Émail & la Salive",
    summary:
      "L'émail est la matière la plus dure du corps humain ! Entre deux dents de lait se cachent des fentes et des nappes de salive glissante.",
    funFact:
      "Glisse sur la salive turquoise en mode Flaque pour prendre un grand élan et filer sous les dents qui se ferment !",
    color: '#7CF2D4',
  },
  {
    id: 'molar-climb',
    levelId: 'mouth_teeth',
    x: 2445,
    y: 560,
    title: 'Les Molaires & la Mâchoire',
    summary:
      "Les grosses dents du fond servent à broyer les aliments. Attention : elles claquent en rythme régulier !",
    funFact:
      "Quand une dent tremble, elle va se refermer ! Colle-toi à la paroi ou profite du mini-brin d'ADN caché tout en haut pour gagner +1 vie.",
    color: '#FFF4E6',
  },
  {
    id: 'taste-papillae',
    levelId: 'mouth_tongue',
    x: 610,
    y: 560,
    title: 'Les Papilles gustatives',
    summary:
      "Ces petites bosses recouvrent la langue et repèrent le sucré, le salé, l'acide et l'amer.",
    funFact:
      "Elles sont toutes souples ! Enchaîne un saut juste avant le sol pour réussir un Super Rebond !",
    color: '#FF9AB5',
  },
  {
    id: 'saliva-stream',
    levelId: 'mouth_tongue',
    x: 1510,
    y: 560,
    title: 'Salive glissante & Courants',
    summary:
      "Le corps fabrique près d'un litre de salive par jour ! Certaines flaques t'accélèrent, d'autres courants te repoussent.",
    funFact:
      "Sers-toi des flaques turquoise pour prendre de la vitesse et traverser les ponts muqueux collants !",
    color: '#4DD0C4',
  },
  {
    id: 'tonsil-guards',
    levelId: 'mouth_tonsils',
    x: 495,
    y: 560,
    title: 'Les Amygdales',
    summary:
      "Postées à l'entrée de la gorge, les amygdales surveillent tout ce qui entre et alertent les globules blancs.",
    funFact:
      "Glisse vite sur la salive sous leurs bulles d'anticorps ou rebondis sur leur tête pour les calmer !",
    color: '#FF5D73',
  },
  {
    id: 'dna-nucleus',
    levelId: 'mouth_tonsils',
    x: 4680,
    y: 560,
    title: "Le Noyau et l'ADN",
    summary:
      "Chaque cellule abrite un noyau contenant son ADN : le grand livre d'instructions du corps humain.",
    funFact:
      "Chaque noyau ou mini-brin d'ADN gobé te redonne +1 vie ! Prêt pour L'Œsophage ?",
    color: '#C084FC',
  },

  // --- MONDE 2 : L'ŒSOPHAGE & LE BOL ALIMENTAIRE ---
  {
    id: 'food-bolus-info',
    levelId: 'eso_bolus',
    x: 480,
    y: 960,
    title: 'Le Bol alimentaire',
    summary:
      "Quand on mâche, la nourriture et la salive forment une boule souple appelée bol alimentaire qui glisse dans l'œsophage.",
    funFact:
      "Même en faisant le poirier, les muscles de l'œsophage poussent le bol jusqu'à l'estomac !",
    color: '#FCD34D',
  },
  {
    id: 'peristalsis-sign',
    levelId: 'eso_bolus',
    x: 2635,
    y: 960,
    title: 'Les Fibres & le Péristaltisme',
    summary:
      "Les parois de l'œsophage se contractent en vagues successives pour faire descendre les fibres et les miettes.",
    funFact:
      "Les parois vertes sont collantes : accroche-toi pour escalader ce grand puits de fibres !",
    color: '#4ADE80',
  },
  {
    id: 'cardia-exit',
    levelId: 'eso_bolus',
    x: 5050,
    y: 960,
    title: "Vers l'Estomac",
    summary:
      "Tout au bout du bol alimentaire se trouve une valve musculaire qui protège le passage vers l'estomac.",
    funFact:
      "Sors du bol par le portail doré pour quitter définitivement L'Œsophage !",
    color: '#FB923C',
  },
  // --- MONDE 3 : L'ESTOMAC ---
  {
    id: 'gastric-acid-sign',
    levelId: 'st_cardia',
    x: 470,
    y: 560,
    title: "L'Acide gastrique",
    summary:
      "L'estomac fabrique un liquide très acide qui dissout les aliments. Normalement, un gel de mucus protège ses parois.",
    funFact:
      "Attrape une bulle de protection anti-acide pour traverser les flaques vertes sans perdre de cœur !",
    color: '#A3E635',
  },
  {
    id: 'poison-spores-sign',
    levelId: 'st_spores',
    x: 340,
    y: 560,
    title: 'Spores & Antidotes',
    summary:
      "Certaines poches toxiques peuvent empoisonner Gloop : il perd alors des cœurs petit à petit !",
    funFact:
      "Cherche vite une fiole d'Antidote (croix blanche/verte) pour stopper le poison immédiatement.",
    color: '#C084FC',
  },
  {
    id: 'pylorus-sign',
    levelId: 'st_pylorus',
    x: 310,
    y: 620,
    title: 'Le Pylore',
    summary:
      "C'est la grande porte musclée à la sortie de l'estomac qui contrôle ce qui part vers l'intestin.",
    funFact:
      "Tiens bon sur ces 4 dernières épreuves pour t'échapper enfin de L'Estomac !",
    color: '#FFD147',
  },
];

export const CELL_NPCS: BacteriaNPC[] = [
  {
    id: 'bifi-mouth',
    levelId: 'mouth_teeth',
    name: 'Bifi',
    x: 235,
    y: 560,
    color: '#6CF0B2',
    accentColor: '#2A9D8F',
    hat: 'beret',
    linesBefore: [
      "Bienvenue dans la Bouche ! Tu disposes de 3 vies (chacune avec 3 cœurs) : si elles tombent à zéro, c'est Game Over !",
      "Heureusement, gober un mini-brin d'ADN caché ou absorber le noyau final te redonne +1 vie !",
      "Glisse sur les nappes de salive turquoise pour foncer, et surveille les dents qui tremblent avant de se refermer.",
    ],
    linesAfter: [
      "Gobe 5 microbes orange pour récupérer 1 cœur !",
      "Baisse-toi (Flaque) pour fendre la salive et explore en hauteur pour trouver le mini-brin d'ADN.",
    ],
  },
  {
    id: 'salivi',
    levelId: 'mouth_tongue',
    name: 'Salivi',
    x: 260,
    y: 560,
    color: '#4DD0C4',
    accentColor: '#0E7490',
    hat: 'goggles',
    grantsPlasmaShield: true,
    linesBefore: [
      "Gloup ! Tu es sur la Langue. Ici les courants de salive poussent fort, mais les flaques turquoise t'accélèrent !",
      "Tiens, prends mon enduit glissant : il te protège contre le courant et t'aide à avancer.",
      "Après la Langue, prépare-toi à la grande Glissade salivaire vers les Amygdales !",
    ],
    linesAfter: [
      "Essaie le Super Rebond sur les papilles et cherche le mini-brin d'ADN en hauteur !",
      "Le noyau d'ADN t'attend tout au bout de la langue.",
    ],
  },
  {
    id: 'amygda',
    levelId: 'mouth_tonsils',
    name: 'Amygda',
    x: 250,
    y: 560,
    color: '#FFB86C',
    accentColor: '#C2410C',
    hat: 'beret',
    linesBefore: [
      "Dernière étape : les Amygdales ! Les gardiens rouges tirent des bulles d'anticorps à l'horizontale.",
      "Utilise la salive glissante pour filer sous les tirs, grimpe les murs collants et surveille les dents du fond.",
      "Ce grand noyau final t'ouvre la route vers L'Œsophage !",
    ],
    linesAfter: [
      "Deux chemins s'offrent à toi dans le Bastion : la route basse rapide ou la route haute vers le mini-brin d'ADN !",
      "Courage ! Le grand noyau d'ADN est tout au bout.",
    ],
  },
  {
    id: 'bolo-bolus',
    levelId: 'eso_bolus',
    name: 'Bolo',
    x: 245,
    y: 960,
    color: '#FCD34D',
    accentColor: '#B45309',
    hat: 'goggles',
    linesBefore: [
      "Ouille ! On s'est fait embarquer dans le bol alimentaire que le garçon mangeait !",
      "Ce labyrinthe est long et dangereux : choisis ton chemin par les miettes en bas ou les arches de pain en haut.",
      "Utilise tout ce que tu sais faire : flaque, flottaison, grimpe sur les fibres vertes et Super Rebond !",
    ],
    linesAfter: [
      "Gobe les microbes orange si tu perds des cœurs : 5 microbes te soignent de 1 cœur !",
      "Le portail de sortie vers l'estomac brille tout au bout à droite. Bonne évasion !",
    ],
  },
  {
    id: 'muco-stomach',
    levelId: 'st_cardia',
    name: 'Muco',
    x: 245,
    y: 560,
    color: '#2DD4BF',
    accentColor: '#0F766E',
    hat: 'goggles',
    linesBefore: [
      "Bienvenue dans L'Estomac ! Attention, ici tout brûle : l'acide vert s'étend partout !",
      "Les bulles turquoise te donnent une protection temporaire pour traverser l'acide sans aucun dégât.",
      "Méfie-toi aussi des machines à broyage et des spores toxiques qui t'empoisonnent jusqu'à ce que tu prennes un antidote !",
    ],
    linesAfter: [
      "Les 10 étapes de L'Estomac sont toutes différentes : bon courage pour atteindre la sortie du Pylore !",
    ],
  },
];
