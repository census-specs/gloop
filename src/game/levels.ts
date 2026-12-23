import {CELL_NPCS, CELL_SIGNS} from './content';
import {buildMouthExtraLevel, MOUTH_EXTRA_LEVEL_LIST, MOUTH_EXTRA_LEVEL_ORDER} from './mouthExtraLevels';
import {buildStomachLevel, STOMACH_LEVEL_LIST, STOMACH_LEVEL_ORDER} from './stomachLevels';
import {GIFT_META} from './types';
import type {
  BioGift,
  BioGiftKind,
  BiomassPearl,
  Enemy,
  LevelDef,
  LevelId,
  LevelMode,
  OrganDef,
  OrganId,
} from './types';

export {STOMACH_LEVEL_LIST, STOMACH_LEVEL_ORDER};

function makeGift(id: string, kind: BioGiftKind, x: number, y: number): BioGift {
  return {
    id,
    kind,
    label: GIFT_META[kind].label,
    fact: GIFT_META[kind].fact,
    color: GIFT_META[kind].color,
    x,
    y,
    collected: false,
  };
}

function pearlLine(
  prefix: string,
  startX: number,
  y: number,
  count: number,
  stepX: number,
  arc = 0
): BiomassPearl[] {
  const out: BiomassPearl[] = [];
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0.5;
    const dy = arc !== 0 ? -Math.sin(t * Math.PI) * arc : 0;
    out.push({
      id: `${prefix}-${i}`,
      x: startX + i * stepX,
      y: y + dy,
      collected: false,
    });
  }
  return out;
}

function pearlColumn(prefix: string, x: number, startY: number, count: number, stepY: number): BiomassPearl[] {
  return Array.from({length: count}, (_, i) => ({
    id: `${prefix}-${i}`,
    x,
    y: startY + i * stepY,
    collected: false,
  }));
}

function whiteCell(
  id: string,
  x: number,
  floorY: number,
  minX: number,
  maxX: number,
  speed = 72,
  shoots = false,
  shootInterval = 2.25
): Enemy {
  return {
    id,
    kind: 'white_cell',
    x,
    y: floorY - 38,
    w: 44,
    h: 38,
    vx: speed,
    vy: 0,
    minX,
    maxX,
    baseY: floorY - 38,
    speed,
    dir: -1,
    alive: true,
    defeatTimer: 0,
    timer: 0,
    state: 'idle',
    shoots,
    shootCooldown: shoots ? 1.05 : 0,
    shootInterval,
    shootTelegraph: 0,
  };
}

function floatingWhiteCell(
  id: string,
  x: number,
  y: number,
  minX: number,
  maxX: number,
  speed = 70,
  shoots = false,
  shootInterval = 2.1
): Enemy {
  return {
    id,
    kind: 'white_cell',
    x,
    y,
    w: 44,
    h: 38,
    vx: speed,
    vy: 0,
    minX,
    maxX,
    baseY: y,
    speed,
    dir: -1,
    alive: true,
    defeatTimer: 0,
    timer: Math.random() * 1.8,
    state: 'idle',
    shoots,
    shootCooldown: shoots ? 0.9 : 0,
    shootInterval,
    shootTelegraph: 0,
  };
}

function lymphocyte(id: string, x: number, floorY: number, minX: number, maxX: number, speed = 60): Enemy {
  return {
    id,
    kind: 'lymphocyte',
    x,
    y: floorY - 40,
    w: 40,
    h: 40,
    vx: speed,
    vy: 0,
    minX,
    maxX,
    baseY: floorY - 40,
    speed,
    dir: -1,
    alive: true,
    defeatTimer: 0,
    timer: 0.9,
    state: 'idle',
  };
}

function lysosome(id: string, x: number, topY: number, fallDist = 230, delay = 0.65): Enemy {
  return {
    id,
    kind: 'lysosome',
    x,
    y: topY,
    w: 38,
    h: 42,
    vx: 0,
    vy: 0,
    minX: topY,
    maxX: topY + fallDist,
    baseY: topY,
    speed: 420,
    dir: 1,
    alive: true,
    defeatTimer: 0,
    timer: delay,
    state: 'idle',
  };
}

function microbe(id: string, x: number, floorY: number, minX: number, maxX: number, speed = 44): Enemy {
  return {
    id,
    kind: 'microbe',
    x,
    y: floorY - 22,
    w: 24,
    h: 22,
    vx: speed,
    vy: 0,
    minX,
    maxX,
    baseY: floorY - 22,
    speed,
    dir: 1,
    alive: true,
    defeatTimer: 0,
    timer: 0,
    state: 'idle',
  };
}

function floatingMicrobe(id: string, x: number, y: number, minX: number, maxX: number, speed = 40): Enemy {
  return {
    id,
    kind: 'microbe',
    x,
    y,
    w: 24,
    h: 22,
    vx: speed,
    vy: 0,
    minX,
    maxX,
    baseY: y,
    speed,
    dir: 1,
    alive: true,
    defeatTimer: 0,
    timer: Math.random() * 3,
    state: 'idle',
  };
}

export const ORGANS: OrganDef[] = [
  {
    id: 'mouth',
    index: 1,
    name: 'La Bouche',
    subtitle: 'Dents, Langue, Nerfs & Labyrinthes',
    description:
      "La grande porte d'entrée du garçon en 19 étapes ! Glisse sur la salive, esquive les dents qui se ferment, brave les arcs électriques, les malus et 4 labyrinthes glissants.",
    unlocked: true,
    color: '#5CE67A',
    mapX: 50,
    mapY: 36,
    levelIds: ['mouth_teeth', 'mouth_tongue', 'mouth_slide', 'mouth_tonsils', ...MOUTH_EXTRA_LEVEL_ORDER],
  },
  {
    id: 'esophagus',
    index: 2,
    name: "L'Œsophage",
    subtitle: 'Courant rapide & Bol alimentaire',
    description:
      "Un torrent musculaire où le courant emporte l'écran de plus en plus vite ! Au bout des 3 glissades, un piège t'enferme dans le bol alimentaire...",
    unlocked: true,
    color: '#FF9F43',
    mapX: 50,
    mapY: 50,
    levelIds: ['eso_glide', 'eso_waves', 'eso_torrent', 'eso_bolus'],
  },
  {
    id: 'lungs',
    index: 3,
    name: 'Les Poumons',
    subtitle: 'Souffle & alvéoles',
    description:
      "Des bulles d'oxygène géantes et des courants d'air puissants à dompter en flottaison. Bientôt disponible !",
    unlocked: false,
    color: '#4DD0C4',
    mapX: 62,
    mapY: 57,
    levelIds: [],
  },
  {
    id: 'stomach',
    index: 4,
    name: "L'Estomac",
    subtitle: 'Acide, poison & broyeurs (10 étapes)',
    description:
      "Un chaudron impitoyable en 10 niveaux uniques ! Traverse l'acide avec le bouclier temporaire, esquive les machines à broyage et soigne le poison avec les antidotes.",
    unlocked: true,
    color: '#A3E635',
    mapX: 52,
    mapY: 75,
    levelIds: STOMACH_LEVEL_ORDER,
  },
];

export const MOUTH_LEVEL_ORDER: LevelId[] = [
  'mouth_teeth',
  'mouth_tongue',
  'mouth_slide',
  'mouth_tonsils',
  ...MOUTH_EXTRA_LEVEL_ORDER,
];
export const ESOPHAGUS_LEVEL_ORDER: LevelId[] = ['eso_glide', 'eso_waves', 'eso_torrent', 'eso_bolus'];
export const LEVEL_ORDER: LevelId[] = [
  ...MOUTH_LEVEL_ORDER,
  ...ESOPHAGUS_LEVEL_ORDER,
  ...STOMACH_LEVEL_ORDER,
];

export interface LevelMetaEntry {
  id: LevelId;
  organId: OrganId;
  worldLabel: string;
  index: number;
  title: string;
  subtitle: string;
  mechanicTag: string;
  mode: LevelMode;
  giftKinds: BioGiftKind[];
  mapX: number;
  mapY: number;
}

export const MOUTH_LEVEL_LIST: LevelMetaEntry[] = [
  {
    id: 'mouth_teeth',
    organId: 'mouth',
    worldLabel: '1-1',
    index: 1,
    title: 'Les Dents de lait',
    subtitle: 'Dents mobiles, Salive & Fentes',
    mechanicTag: 'Salive · Dents · Flotter',
    mode: 'platformer',
    giftKinds: ['calcium', 'fluoride', 'atp'],
    mapX: 15,
    mapY: 64,
  },
  {
    id: 'mouth_tongue',
    organId: 'mouth',
    worldLabel: '1-2',
    index: 2,
    title: 'La Langue & les Papilles',
    subtitle: 'Super Rebond, Salive & Courants',
    mechanicTag: 'Super Rebond · Glisse',
    mode: 'platformer',
    giftKinds: ['amylase', 'glucose', 'water'],
    mapX: 32,
    mapY: 38,
  },
  {
    id: 'mouth_slide',
    organId: 'mouth',
    worldLabel: '1-3',
    index: 3,
    title: 'Glissade salivaire',
    subtitle: 'Descente rapide sur la langue',
    mechanicTag: 'Courant auto · Dents · Jet',
    mode: 'autoscroll',
    giftKinds: ['lysozyme', 'lingual_lipase', 'proline'],
    mapX: 50,
    mapY: 64,
  },
  {
    id: 'mouth_tonsils',
    organId: 'mouth',
    worldLabel: '1-4',
    index: 4,
    title: 'Les Amygdales',
    subtitle: 'Tirs croisés, Dents & Bastion',
    mechanicTag: 'Tirs · Multi-chemins · Boss',
    mode: 'platformer',
    giftKinds: ['antibody', 'vitamin_c', 'oxygen'],
    mapX: 68,
    mapY: 36,
  },
  ...MOUTH_EXTRA_LEVEL_LIST,
];

export const ESOPHAGUS_LEVEL_LIST: LevelMetaEntry[] = [
  {
    id: 'eso_glide',
    organId: 'esophagus',
    worldLabel: '2-1',
    index: 1,
    title: 'Glissade péristaltique',
    subtitle: 'Courant modéré · Esquive libre',
    mechanicTag: 'Courant auto · Jet d’air',
    mode: 'autoscroll',
    giftKinds: ['mucin', 'saliva_drop', 'glycogen'],
    mapX: 18,
    mapY: 28,
  },
  {
    id: 'eso_waves',
    organId: 'esophagus',
    worldLabel: '2-2',
    index: 2,
    title: 'Vagues rapides',
    subtitle: 'Courant rapide · Valves & Tireurs',
    mechanicTag: 'Vitesse + · Multi-voies',
    mode: 'autoscroll',
    giftKinds: ['collagen', 'potassium', 'bicarbonate'],
    mapX: 38,
    mapY: 57,
  },
  {
    id: 'eso_torrent',
    organId: 'esophagus',
    worldLabel: '2-3',
    index: 3,
    title: 'Torrent final',
    subtitle: 'Courant intense · Vers le piège',
    mechanicTag: 'Vitesse max · Esquive pure',
    mode: 'autoscroll',
    giftKinds: ['myosin', 'magnesium', 'enzyme_lipase'],
    mapX: 60,
    mapY: 63,
  },
  {
    id: 'eso_bolus',
    organId: 'esophagus',
    worldLabel: '2-4',
    index: 4,
    title: 'Le Bol alimentaire',
    subtitle: 'Évasion difficile · Plusieurs chemins',
    mechanicTag: 'Labyrinthe · Tous pouvoirs',
    mode: 'platformer',
    giftKinds: ['starch', 'fiber', 'protein'],
    mapX: 82,
    mapY: 52,
  },
];

export const LEVEL_LIST: LevelMetaEntry[] = [
  ...MOUTH_LEVEL_LIST,
  ...ESOPHAGUS_LEVEL_LIST,
  ...STOMACH_LEVEL_LIST,
];

export const PROTO_LEVEL_LIST: LevelMetaEntry[] = [
  {
    id: 'proto_slime',
    organId: 'mouth',
    worldLabel: 'PROTO',
    index: 0,
    title: "Prototype : terrain d'essai",
    subtitle: 'Slime seul · Mouvements',
    mechanicTag: "Banc d'essai",
    mode: 'platformer',
    giftKinds: [],
    mapX: 50,
    mapY: 90,
  },
];

export function buildLevel(id: LevelId): LevelDef {
  if (STOMACH_LEVEL_ORDER.includes(id)) {
    return buildStomachLevel(id);
  }
  if (MOUTH_EXTRA_LEVEL_ORDER.includes(id)) {
    return buildMouthExtraLevel(id);
  }
  switch (id) {
    case 'mouth_tongue':
      return buildMouthTongueLevel();
    case 'mouth_slide':
      return buildMouthSlideLevel();
    case 'mouth_tonsils':
      return buildMouthTonsilsLevel();
    case 'eso_glide':
      return buildEsoGlideLevel();
    case 'eso_waves':
      return buildEsoWavesLevel();
    case 'eso_torrent':
      return buildEsoTorrentLevel();
    case 'eso_bolus':
      return buildEsoBolusLevel();
    case 'proto_slime':
      return buildProtoSlimeLevel();
    default:
      return buildMouthTeethLevel();
  }
}

/* ============================================================================
 * 0 · NIVEAU PROTOTYPE (Banc d'essai des mouvements — Slime seul, décor vide)
 * ============================================================================ */
export const PROTO_LEVEL_ID: LevelId = 'proto_slime';

export function buildProtoSlimeLevel(): LevelDef {
  const W = 3200;
  return {
    id: PROTO_LEVEL_ID,
    organId: 'mouth',
    worldLabel: 'PROTO',
    index: 0,
    title: "Prototype : terrain d'essai",
    subtitle: 'Slime seul · Mouvements',
    theme: 'prototype',
    mode: 'platformer',
    finishKind: 'dna',
    width: W,
    height: 860,
    spawn: {x: 110, y: 495},
    finishX: W - 220,
    finishY: 560,
    pitY: 850,
    signs: [],
    npcs: [],
    platforms: [
      {id: 'p-floor', x: 0, y: 560, w: W, h: 280, kind: 'cell'},
      {id: 'p-step', x: 1500, y: 430, w: 180, h: 28, kind: 'membrane'},
      {id: 'p-wall', x: W - 60, y: 240, w: 60, h: 320, kind: 'cell'},
    ],
    currents: [],
    enemies: [],
    gifts: [],
    pearls: [],
    checkpoints: [],
    triggers: [
      {
        id: 'p-tr-start',
        x: 200,
        y: 440,
        w: 130,
        h: 120,
        text: "Terrain d'essai ! Cours, saute, gonfle en l'air, écrase-toi en Flaque et teste le Jet d'air !",
      },
    ],
  };
}

/* ============================================================================
 * 1-1 · LES DENTS DE LAIT (Long · ~4 600 px — Salive glissante & Dents mobiles)
 * ============================================================================ */
function buildMouthTeethLevel(): LevelDef {
  return {
    id: 'mouth_teeth',
    organId: 'mouth',
    worldLabel: '1-1',
    index: 1,
    title: 'Les Dents de lait',
    subtitle: 'Dents mobiles, Salive & Fentes',
    theme: 'teeth',
    mode: 'platformer',
    finishKind: 'dna',
    width: 4620,
    height: 860,
    spawn: {x: 110, y: 495},
    finishX: 4370,
    finishY: 560,
    pitY: 850,
    signs: CELL_SIGNS.filter((s) => s.levelId === 'mouth_teeth').map((s) => ({...s})),
    npcs: CELL_NPCS.filter((n) => n.levelId === 'mouth_teeth').map((n) => ({...n})),

    platforms: [
      // Séquence 1 : L'Incisive d'accueil + première salive + fente étroite
      {id: 't-start', x: 0, y: 560, w: 1180, h: 280, kind: 'cell'},
      {id: 't-bounce-1', x: 640, y: 534, w: 74, h: 28, kind: 'bounce'},
      {id: 't-gap-tooth', x: 770, y: 394, w: 220, h: 138, kind: 'tunnel'},
      // Séquence 2 : Le Couloir des Prémolaires (dents qui claquent)
      {id: 't-premolar-floor', x: 1310, y: 560, w: 1020, h: 280, kind: 'cell'},
      {id: 't-step-1', x: 1470, y: 492, w: 92, h: 68, kind: 'membrane'},
      {id: 't-pre-high', x: 1620, y: 365, w: 220, h: 28, kind: 'membrane'},
      // Séquence 3 : La Grande Molaire + double arcade + mini-brin d'ADN caché !
      {id: 't-molar-floor', x: 2450, y: 560, w: 1070, h: 280, kind: 'cell'},
      {id: 't-molar-wall', x: 2630, y: 290, w: 74, h: 270, kind: 'cell'},
      {id: 't-dna-ledge', x: 2820, y: 225, w: 165, h: 28, kind: 'membrane'},
      {id: 't-bounce-2', x: 2510, y: 534, w: 72, h: 28, kind: 'bounce'},
      // Séquence 4 : La Dernière Arcade
      {id: 't-last-island', x: 3650, y: 560, w: 460, h: 280, kind: 'cell'},
      {id: 't-crown-plat', x: 3790, y: 368, w: 185, h: 28, kind: 'membrane'},
      {id: 't-finish', x: 4210, y: 560, w: 410, h: 280, kind: 'cell'},
    ],
    salivaZones: [
      {id: 'ts-1', x: 520, y: 544, w: 560, h: 18, speedMult: 1.52},
      {id: 'ts-2', x: 1700, y: 544, w: 520, h: 18, speedMult: 1.58},
      {id: 'ts-3', x: 2780, y: 544, w: 670, h: 18, speedMult: 1.62},
    ],
    movingTeeth: [
      {
        id: 'mt-1',
        x: 1860,
        w: 84,
        h: 220,
        direction: 'down',
        openY: 165,
        closedY: 340,
        y: 165,
        cycleDuration: 3.1,
        phaseOffset: 0,
        state: 'open',
      },
      {
        id: 'mt-2',
        x: 2110,
        w: 84,
        h: 220,
        direction: 'down',
        openY: 165,
        closedY: 340,
        y: 165,
        cycleDuration: 3.1,
        phaseOffset: 1.55,
        state: 'open',
      },
      {
        id: 'mt-3',
        x: 2940,
        w: 88,
        h: 220,
        direction: 'down',
        openY: 168,
        closedY: 340,
        y: 168,
        cycleDuration: 2.7,
        phaseOffset: 0.4,
        state: 'open',
      },
      {
        id: 'mt-4',
        x: 3240,
        w: 88,
        h: 220,
        direction: 'down',
        openY: 168,
        closedY: 340,
        y: 168,
        cycleDuration: 2.7,
        phaseOffset: 1.75,
        state: 'open',
      },
      {
        id: 'mt-5',
        x: 3960,
        w: 82,
        h: 220,
        direction: 'down',
        openY: 165,
        closedY: 340,
        y: 165,
        cycleDuration: 2.45,
        phaseOffset: 0.9,
        state: 'open',
      },
    ],
    dnaShards: [{id: 't-dna-shard-1', x: 2902, y: 174, collected: false}],
    currents: [],
    enemies: [
      microbe('tm-1', 530, 560, 495, 570, 36),
      microbe('tm-2', 660, 560, 610, 720, 40),
      microbe('tm-3', 1030, 560, 1005, 1075, 42),
      microbe('tm-4', 1125, 560, 1090, 1160, 44),
      microbe('tm-5', 1650, 365, 1630, 1810, 40),
      whiteCell('tw-1', 2010, 560, 1955, 2095, 62, false),
      microbe('tm-6', 3100, 560, 3040, 3220, 45),
      whiteCell('tw-2', 3760, 560, 3670, 3925, 76, false),
      whiteCell('tw-3', 3850, 368, 3800, 3950, 58, false),
    ],
    gifts: [
      makeGift('t-gift-calcium', 'calcium', 880, 330),
      makeGift('t-gift-fluoride', 'fluoride', 2667, 232),
      makeGift('t-gift-atp', 'atp', 3882, 308),
    ],
    pearls: [
      ...pearlLine('tp-1', 790, 546, 5, 38),
      ...pearlLine('tp-1b', 800, 472, 4, 46, 30),
      ...pearlLine('tp-2', 1190, 488, 4, 34, 46),
      ...pearlLine('tp-3', 1730, 515, 6, 72, 60),
      ...pearlColumn('tp-4', 2595, 332, 4, 42),
      ...pearlLine('tp-5', 2840, 520, 7, 84, 42),
      ...pearlLine('tp-6', 3530, 488, 4, 34, 48),
      ...pearlLine('tp-7', 4110, 488, 4, 32, 56),
    ],
    checkpoints: [
      {id: 't-cp-1', x: 1380, y: 560},
      {id: 't-cp-2', x: 2490, y: 560},
    ],
    triggers: [
      {
        id: 't-tr-saliva',
        x: 500,
        y: 440,
        w: 90,
        h: 120,
        text: "De la salive glissante ! Passe dedans en Flaque pour accélérer fort !",
      },
      {
        id: 't-tr-gap',
        x: 700,
        y: 440,
        w: 80,
        h: 120,
        text: "Une fente entre deux dents ! Ma gelée s'aplatit toute seule.",
      },
      {
        id: 't-tr-tooth',
        x: 1730,
        y: 420,
        w: 110,
        h: 140,
        text: "Attention ! Ces dents claquent en rythme. File quand elles s'ouvrent !",
      },
      {
        id: 't-tr-molar',
        x: 2560,
        y: 420,
        w: 80,
        h: 140,
        text: "Grimpe cette grande molaire ! Un mini-brin d'ADN (+1 vie) se cache tout en haut !",
      },
      {
        id: 't-tr-dna',
        x: 4220,
        y: 420,
        w: 130,
        h: 140,
        text: "Le premier noyau d'ADN ! Il te redonne +1 vie en plus.",
      },
    ],
  };
}

/* ============================================================================
 * 1-2 · LA LANGUE & LES PAPILLES (Long · ~4 900 px — Salive rapide & Super Rebond)
 * ============================================================================ */
function buildMouthTongueLevel(): LevelDef {
  return {
    id: 'mouth_tongue',
    organId: 'mouth',
    worldLabel: '1-2',
    index: 2,
    title: 'La Langue & les Papilles',
    subtitle: 'Super Rebond, Salive & Courants',
    theme: 'tongue',
    mode: 'platformer',
    finishKind: 'dna',
    width: 4920,
    height: 860,
    spawn: {x: 110, y: 495},
    finishX: 4670,
    finishY: 560,
    pitY: 850,
    signs: CELL_SIGNS.filter((s) => s.levelId === 'mouth_tongue').map((s) => ({...s})),
    npcs: CELL_NPCS.filter((n) => n.levelId === 'mouth_tongue').map((n) => ({...n})),

    platforms: [
      // Séquence 1 : Bout de la langue + Super Rebond
      {id: 'l-start', x: 0, y: 560, w: 1260, h: 280, kind: 'cell'},
      {id: 'l-bounce-1', x: 820, y: 534, w: 76, h: 28, kind: 'bounce'},
      {id: 'l-high-amylase', x: 940, y: 360, w: 200, h: 28, kind: 'membrane'},
      // Séquence 2 : Rivières de salive opposées & pont collant
      {id: 'l-saliva-1', x: 1380, y: 560, w: 1080, h: 280, kind: 'cell'},
      {
        id: 'l-sticky-bridge',
        x: 1580,
        y: 348,
        w: 440,
        h: 34,
        kind: 'mucus',
        stickyEdges: ['top', 'bottom', 'left', 'right'],
      },
      {id: 'l-bounce-2', x: 2150, y: 534, w: 74, h: 28, kind: 'bounce'},
      // Séquence 3 : Le Puits des Papilles (double chemin bas / haut)
      {id: 'l-chute-floor', x: 2600, y: 560, w: 1020, h: 280, kind: 'cell'},
      {id: 'l-chute-l', x: 2740, y: 332, w: 48, h: 196, kind: 'tunnel'},
      {id: 'l-chute-r', x: 2822, y: 332, w: 48, h: 196, kind: 'tunnel'},
      {
        id: 'l-upper-1',
        x: 2980,
        y: 356,
        w: 180,
        h: 30,
        kind: 'mucus',
        stickyEdges: ['top', 'bottom', 'left', 'right'],
      },
      {id: 'l-upper-dna', x: 3250, y: 245, w: 170, h: 28, kind: 'membrane'},
      {id: 'l-bounce-3', x: 3470, y: 534, w: 72, h: 28, kind: 'bounce'},
      // Séquence 4 : Arrière-Langue (dents molaires du fond + salive turbo)
      {id: 'l-back-tongue', x: 3760, y: 560, w: 620, h: 280, kind: 'cell'},
      {id: 'l-water-ledge', x: 3940, y: 360, w: 195, h: 28, kind: 'membrane'},
      {id: 'l-finish', x: 4510, y: 560, w: 410, h: 280, kind: 'cell'},
    ],
    salivaZones: [
      {id: 'ls-1', x: 520, y: 544, w: 280, h: 18, speedMult: 1.55},
      {id: 'ls-2', x: 2630, y: 544, w: 770, h: 18, speedMult: 1.65},
      {id: 'ls-3', x: 3790, y: 544, w: 540, h: 18, speedMult: 1.68},
    ],
    movingTeeth: [
      {
        id: 'lt-1',
        x: 3860,
        w: 84,
        h: 220,
        direction: 'down',
        openY: 165,
        closedY: 340,
        y: 165,
        cycleDuration: 2.6,
        phaseOffset: 0.2,
        state: 'open',
      },
      {
        id: 'lt-2',
        x: 4190,
        w: 84,
        h: 220,
        direction: 'down',
        openY: 165,
        closedY: 340,
        y: 165,
        cycleDuration: 2.6,
        phaseOffset: 1.5,
        state: 'open',
      },
    ],
    dnaShards: [{id: 'l-dna-shard-1', x: 3335, y: 192, collected: false}],
    currents: [
      {id: 'sal-cur-1', x: 1580, y: 405, w: 430, h: 155, forceX: -240},
      {id: 'sal-cur-2', x: 2950, y: 410, w: 380, h: 150, forceX: -210},
    ],
    enemies: [
      microbe('lm-1', 430, 560, 390, 540, 42),
      microbe('lm-2', 505, 560, 390, 540, 46),
      whiteCell('lw-1', 1750, 560, 1590, 1980, 74, false),
      microbe('lm-3', 1760, 348, 1610, 1980, 44),
      lymphocyte('ll-1', 2310, 560, 2240, 2430, 62),
      microbe('lm-4', 2660, 560, 2610, 2730, 34),
      lymphocyte('ll-2', 3110, 560, 2900, 3380, 68),
      whiteCell('lw-2', 4040, 560, 3955, 4170, 72, true, 2.4),
      microbe('lm-5', 4000, 360, 3955, 4115, 42),
    ],
    gifts: [
      makeGift('l-gift-amylase', 'amylase', 1040, 298),
      makeGift('l-gift-glucose', 'glucose', 2805, 255),
      makeGift('l-gift-water', 'water', 4038, 298),
    ],
    pearls: [
      ...pearlLine('lp-1', 705, 495, 4, 34, 48),
      ...pearlLine('lp-2', 1620, 308, 6, 70),
      ...pearlLine('lp-3', 2465, 486, 4, 36, 46),
      ...pearlColumn('lp-4', 2805, 340, 4, 46),
      ...pearlLine('lp-5', 3015, 316, 4, 42),
      ...pearlLine('lp-6', 3625, 484, 4, 36, 46),
      ...pearlLine('lp-7', 4395, 488, 4, 32, 38),
    ],
    checkpoints: [
      {id: 'l-cp-1', x: 1440, y: 560},
      {id: 'l-cp-2', x: 2635, y: 560},
    ],
    triggers: [
      {
        id: 'l-tr-bounce',
        x: 680,
        y: 440,
        w: 130,
        h: 120,
        text: "Appuie sur Saut juste avant de toucher les papilles pour un Super Rebond !",
      },
      {
        id: 'l-tr-saliva',
        x: 1440,
        y: 420,
        w: 110,
        h: 140,
        text: "Courant de salive ! Grimpe au pont vert au plafond ou file en Flaque.",
      },
      {
        id: 'l-tr-upper',
        x: 2940,
        y: 420,
        w: 110,
        h: 140,
        text: "Deux chemins ! En haut se cache un mini-brin d'ADN (+1 vie) !",
      },
    ],
  };
}

/* ============================================================================
 * 1-3 · GLISSADE SALIVAIRE (NOUVEAU · Auto-scroll sur la langue · ~6 400 px)
 * ============================================================================ */
function buildMouthSlideLevel(): LevelDef {
  const W = 6400;
  return {
    id: 'mouth_slide',
    organId: 'mouth',
    worldLabel: '1-3',
    index: 3,
    title: 'Glissade salivaire',
    subtitle: 'Descente rapide sur la langue',
    theme: 'tongue',
    mode: 'autoscroll',
    scrollSpeed: 185,
    finishKind: 'dna',
    width: W,
    height: 760,
    spawn: {x: 140, y: 360},
    finishX: 6160,
    finishY: 440,
    pitY: 960,
    signs: [],
    npcs: [],

    platforms: [
      // Voûte palatine et tapis lingual
      {id: 'ms-ceil', x: 0, y: 0, w: W, h: 48, kind: 'cell'},
      {id: 'ms-floor', x: 0, y: 712, w: W, h: 48, kind: 'cell'},
      // Séquence 2 : Slalom des papilles
      {id: 'ms-pap-1', x: 1120, y: 48, w: 96, h: 255, kind: 'mucus', stickyEdges: ['bottom']},
      {id: 'ms-pap-2', x: 1620, y: 445, w: 108, h: 267, kind: 'mucus', stickyEdges: ['top']},
      {id: 'ms-pap-3', x: 2120, y: 270, w: 220, h: 52, kind: 'membrane'},
      {id: 'ms-pap-4', x: 2560, y: 48, w: 96, h: 230, kind: 'cell'},
      {id: 'ms-pap-5', x: 2560, y: 470, w: 96, h: 242, kind: 'cell'},
      // Séquence 3 : Mâchoire du fond (tunnels + dents mobiles)
      {id: 'ms-arch-1', x: 3240, y: 48, w: 120, h: 175, kind: 'tunnel'},
      {id: 'ms-mid-bar', x: 3780, y: 335, w: 320, h: 44, kind: 'membrane'},
      {id: 'ms-low-bar', x: 4320, y: 500, w: 140, h: 212, kind: 'cell'},
      {id: 'ms-top-bar', x: 4680, y: 48, w: 140, h: 215, kind: 'cell'},
      // Séquence 4 : Cascade du Palais vers le noyau
      {id: 'ms-end-1', x: 5280, y: 255, w: 160, h: 44, kind: 'membrane'},
      {id: 'ms-end-2', x: 5620, y: 440, w: 160, h: 44, kind: 'membrane'},
    ],
    movingTeeth: [
      {
        id: 'mst-1',
        x: 3490,
        w: 92,
        h: 250,
        direction: 'down',
        openY: 48,
        closedY: 220,
        y: 48,
        cycleDuration: 2.5,
        phaseOffset: 0,
        state: 'open',
      },
      {
        id: 'mst-2',
        x: 3490,
        w: 92,
        h: 250,
        direction: 'up',
        openY: 462,
        closedY: 290,
        y: 462,
        cycleDuration: 2.5,
        phaseOffset: 0,
        state: 'open',
      },
      {
        id: 'mst-3',
        x: 4160,
        w: 92,
        h: 240,
        direction: 'down',
        openY: 48,
        closedY: 215,
        y: 48,
        cycleDuration: 2.25,
        phaseOffset: 1.1,
        state: 'open',
      },
      {
        id: 'mst-4',
        x: 4990,
        w: 94,
        h: 255,
        direction: 'up',
        openY: 458,
        closedY: 280,
        y: 458,
        cycleDuration: 2.2,
        phaseOffset: 0.6,
        state: 'open',
      },
    ],
    dnaShards: [{id: 'ms-dna-shard-1', x: 3940, y: 175, collected: false}],
    currents: [],
    enemies: [
      floatingMicrobe('msm-1', 760, 320, 680, 920, 52),
      floatingMicrobe('msm-2', 850, 410, 740, 980, 48),
      floatingWhiteCell('msw-1', 1420, 260, 1280, 1550, 70, false),
      floatingMicrobe('msm-3', 1860, 280, 1780, 2040, 48),
      floatingWhiteCell('msw-2', 2380, 480, 2240, 2500, 72, true, 2.3),
      floatingMicrobe('msm-4', 2840, 360, 2740, 3040, 54),
      floatingWhiteCell('msw-3', 3960, 495, 3820, 4080, 76, true, 2.2),
      lysosome('msy-1', 4520, 76, 360, 0.55),
      floatingWhiteCell('msw-4', 5460, 210, 5320, 5600, 82, true, 2.1),
      lysosome('msy-2', 5860, 76, 360, 0.45),
      floatingMicrobe('msm-5', 5980, 420, 5880, 6080, 50),
    ],
    gifts: [
      makeGift('ms-gift-lysozyme', 'lysozyme', 1420, 560),
      makeGift('ms-gift-lipase', 'lingual_lipase', 3020, 200),
      makeGift('ms-gift-proline', 'proline', 5360, 170),
    ],
    pearls: [
      ...pearlLine('msp-1', 540, 360, 5, 62, 60),
      ...pearlLine('msp-2', 1760, 240, 5, 60),
      ...pearlLine('msp-3', 2480, 370, 4, 48),
      ...pearlLine('msp-4', 3760, 270, 5, 72),
      ...pearlLine('msp-5', 4820, 420, 5, 64, 52),
      ...pearlLine('msp-6', 5760, 370, 4, 58),
    ],
    checkpoints: [{id: 'ms-cp-1', x: 3060, y: 360}],
    triggers: [
      {
        id: 'ms-tr-start',
        x: 200,
        y: 80,
        w: 140,
        h: 580,
        text: "Glissade salivaire ! Bouge partout, rétrécis avec Glisser et fonce au Jet d'air !",
      },
      {
        id: 'ms-tr-teeth',
        x: 3260,
        y: 80,
        w: 140,
        h: 580,
        text: "Mâchoire du fond ! Passe au milieu quand les molaires s'écartent !",
      },
    ],
  };
}

/* ============================================================================
 * 1-4 · LES AMYGDALES (Longue finale · ~5 200 px — Tirs croisés & Dents mobiles)
 * ============================================================================ */
function buildMouthTonsilsLevel(): LevelDef {
  return {
    id: 'mouth_tonsils',
    organId: 'mouth',
    worldLabel: '1-4',
    index: 4,
    title: 'Les Amygdales',
    subtitle: 'Tirs croisés, Dents & Bastion',
    theme: 'tonsils',
    mode: 'platformer',
    finishKind: 'dna',
    width: 5220,
    height: 860,
    spawn: {x: 110, y: 495},
    finishX: 4960,
    finishY: 560,
    pitY: 850,
    signs: CELL_SIGNS.filter((s) => s.levelId === 'mouth_tonsils').map((s) => ({...s})),
    npcs: CELL_NPCS.filter((n) => n.levelId === 'mouth_tonsils').map((n) => ({...n})),

    platforms: [
      // Séquence 1 : Avant-poste des Amygdales
      {id: 'a-start', x: 0, y: 560, w: 1260, h: 280, kind: 'cell'},
      {id: 'a-low-arch', x: 740, y: 420, w: 165, h: 112, kind: 'tunnel'},
      // Séquence 2 : Galerie des tirs croisés
      {id: 'a-arch-floor', x: 1380, y: 560, w: 1180, h: 280, kind: 'cell'},
      {id: 'a-bounce-1', x: 1470, y: 534, w: 72, h: 28, kind: 'bounce'},
      {id: 'a-high-1', x: 1580, y: 365, w: 240, h: 30, kind: 'membrane'},
      {id: 'a-tall-wall', x: 2040, y: 292, w: 62, h: 268, kind: 'cell'},
      {id: 'a-high-2', x: 2210, y: 356, w: 230, h: 28, kind: 'membrane'},
      // Séquence 3 : Bastion du Palais (Route basse salive / Route haute ADN)
      {id: 'a-split-floor', x: 2680, y: 560, w: 1210, h: 280, kind: 'cell'},
      {id: 'a-tunnel-mid', x: 2860, y: 416, w: 280, h: 116, kind: 'tunnel'},
      {
        id: 'a-sticky-top',
        x: 2880,
        y: 280,
        w: 240,
        h: 32,
        kind: 'mucus',
        stickyEdges: ['bottom', 'top', 'left', 'right'],
      },
      {id: 'a-dna-top', x: 3260, y: 215, w: 170, h: 28, kind: 'membrane'},
      {
        id: 'a-sticky-right',
        x: 3520,
        y: 310,
        w: 190,
        h: 30,
        kind: 'mucus',
        stickyEdges: ['top', 'bottom', 'left', 'right'],
      },
      // Séquence 4 : Grande Porte de la Gorge
      {id: 'a-final-floor', x: 4020, y: 560, w: 1200, h: 280, kind: 'cell'},
      {id: 'a-bounce-end', x: 4150, y: 534, w: 72, h: 28, kind: 'bounce'},
      {id: 'a-final-ledge', x: 4320, y: 360, w: 220, h: 28, kind: 'membrane'},
    ],
    salivaZones: [
      {id: 'as-1', x: 600, y: 544, w: 500, h: 18, speedMult: 1.56},
      {id: 'as-2', x: 2800, y: 544, w: 940, h: 18, speedMult: 1.65},
      {id: 'as-3', x: 4230, y: 544, w: 460, h: 18, speedMult: 1.6},
    ],
    movingTeeth: [
      {
        id: 'at-1',
        x: 1890,
        w: 84,
        h: 220,
        direction: 'down',
        openY: 165,
        closedY: 340,
        y: 165,
        cycleDuration: 2.55,
        phaseOffset: 0.3,
        state: 'open',
      },
      {
        id: 'at-2',
        x: 3400,
        w: 86,
        h: 220,
        direction: 'down',
        openY: 165,
        closedY: 340,
        y: 165,
        cycleDuration: 2.4,
        phaseOffset: 0.9,
        state: 'open',
      },
      {
        id: 'at-3',
        x: 3670,
        w: 86,
        h: 220,
        direction: 'down',
        openY: 165,
        closedY: 340,
        y: 165,
        cycleDuration: 2.4,
        phaseOffset: 2.1,
        state: 'open',
      },
    ],
    dnaShards: [{id: 'a-dna-shard-1', x: 3345, y: 162, collected: false}],
    currents: [],
    enemies: [
      microbe('am-1', 420, 560, 385, 480, 38),
      whiteCell('aw-1', 1060, 560, 925, 1210, 66, true, 2.25),
      lysosome('ay-1', 1805, 195, 290, 0.7),
      lymphocyte('al-1', 1650, 560, 1550, 1850, 66),
      whiteCell('aw-2', 2320, 560, 2150, 2510, 72, true, 2.15),
      microbe('am-2', 2920, 560, 2875, 3110, 44),
      microbe('am-3', 3020, 560, 2875, 3110, 48),
      whiteCell('aw-3', 3550, 560, 3495, 3650, 64, true, 2.1),
      whiteCell('aw-4', 4110, 560, 4040, 4135, 58, true, 2.1),
      lymphocyte('al-2', 4450, 560, 4250, 4640, 72),
      lysosome('ay-2', 4590, 195, 290, 0.55),
      whiteCell('aw-5', 4740, 560, 4675, 4830, 64, true, 2.0),
      microbe('am-4', 4390, 360, 4335, 4510, 42),
    ],
    gifts: [
      makeGift('a-gift-antibody', 'antibody', 1700, 304),
      makeGift('a-gift-vitc', 'vitamin_c', 3000, 218),
      makeGift('a-gift-oxygen', 'oxygen', 4430, 298),
    ],
    pearls: [
      ...pearlLine('ap-1', 760, 546, 4, 34),
      ...pearlLine('ap-2', 1255, 486, 4, 34, 46),
      ...pearlColumn('ap-3', 2005, 338, 4, 44),
      ...pearlLine('ap-4', 2555, 486, 4, 36, 46),
      ...pearlLine('ap-5', 2900, 546, 5, 54),
      ...pearlLine('ap-6', 3890, 486, 4, 36, 46),
      ...pearlLine('ap-7', 4770, 485, 4, 36, 36),
    ],
    checkpoints: [
      {id: 'a-cp-1', x: 1425, y: 560},
      {id: 'a-cp-2', x: 2725, y: 560},
      {id: 'a-cp-3', x: 4065, y: 560},
    ],
    triggers: [
      {
        id: 'a-tr-shooter',
        x: 610,
        y: 440,
        w: 120,
        h: 120,
        text: "Un globule blanc tireur ! Glisse sur la salive sous ses bulles rouges ou saute sur sa tête.",
      },
      {
        id: 'a-tr-split',
        x: 2760,
        y: 420,
        w: 110,
        h: 140,
        text: "Le Bastion ! Route basse rapide ou route haute collante vers un mini-brin d'ADN !",
      },
      {
        id: 'a-tr-exit',
        x: 4620,
        y: 420,
        w: 180,
        h: 140,
        text: "Le dernier noyau de La Bouche ! Direction L'Œsophage !",
      },
    ],
  };
}

/* ============================================================================
 * 2-1 · GLISSADE PÉRISTALTIQUE (Auto-scroll modéré — 185 px/s)
 * ============================================================================ */
function buildEsoGlideLevel(): LevelDef {
  const W = 6100;
  return {
    id: 'eso_glide',
    organId: 'esophagus',
    worldLabel: '2-1',
    index: 1,
    title: 'Glissade péristaltique',
    subtitle: 'Courant modéré · Esquive libre',
    theme: 'esophagus_tube',
    mode: 'autoscroll',
    scrollSpeed: 185,
    finishKind: 'portal',
    width: W,
    height: 760,
    spawn: {x: 150, y: 365},
    finishX: W - 260,
    finishY: 380,
    pitY: 900,
    signs: [],
    npcs: [],

    platforms: [
      // Parois musculaires haute et basse du tube œsophagien
      {id: 'e1-ceil', x: 0, y: 0, w: W, h: 84, kind: 'cell'},
      {id: 'e1-floor', x: 0, y: 676, w: W, h: 84, kind: 'cell'},

      // Valves douces alternées (haut puis bas)
      {id: 'e1-v1', x: 960, y: 84, w: 120, h: 250, kind: 'cell'},
      {id: 'e1-v2', x: 1460, y: 426, w: 125, h: 250, kind: 'cell'},
      {id: 'e1-v3', x: 1960, y: 84, w: 125, h: 225, kind: 'cell'},

      // Îlot central (passage haut ou passage bas)
      {id: 'e1-mid1', x: 2480, y: 315, w: 320, h: 125, kind: 'mucus', stickyEdges: ['top', 'bottom']},

      // Section resserrement progressif
      {id: 'e1-v4', x: 3180, y: 84, w: 110, h: 195, kind: 'cell'},
      {id: 'e1-v5', x: 3180, y: 505, w: 110, h: 171, kind: 'cell'},

      {id: 'e1-v6', x: 3740, y: 410, w: 130, h: 266, kind: 'cell'},
      {id: 'e1-v7', x: 4200, y: 84, w: 130, h: 265, kind: 'cell'},

      // Double îlot final avant la valve de sortie
      {id: 'e1-mid2', x: 4720, y: 205, w: 220, h: 92, kind: 'tunnel'},
      {id: 'e1-mid3', x: 4980, y: 455, w: 230, h: 92, kind: 'tunnel'},
      {id: 'e1-v8', x: 5440, y: 84, w: 110, h: 175, kind: 'cell'},
      {id: 'e1-v9', x: 5440, y: 505, w: 110, h: 171, kind: 'cell'},
    ],
    currents: [
      {id: 'e1-c1', x: 300, y: 120, w: 5300, h: 520, forceX: 60},
    ],
    enemies: [
      floatingMicrobe('e1m-1', 640, 310, 560, 790, 48),
      floatingMicrobe('e1m-2', 710, 355, 560, 820, 42),
      floatingMicrobe('e1m-3', 1240, 520, 1130, 1410, 52),
      floatingWhiteCell('e1w-1', 1730, 260, 1620, 1900, 68, false),
      floatingMicrobe('e1m-4', 2280, 220, 2170, 2430, 46),
      floatingWhiteCell('e1w-2', 2620, 520, 2450, 2860, 78, false),
      floatingMicrobe('e1m-5', 2630, 185, 2500, 2790, 40),
      floatingWhiteCell('e1w-3', 3500, 345, 3360, 3680, 72, false),
      lysosome('e1y-1', 3990, 120, 380, 0.7),
      floatingMicrobe('e1m-6', 4470, 465, 4370, 4670, 50),
      floatingWhiteCell('e1w-4', 4850, 380, 4700, 5040, 75, false),
      floatingMicrobe('e1m-7', 5240, 270, 5140, 5380, 46),
      floatingMicrobe('e1m-8', 5620, 360, 5560, 5740, 40),
    ],
    gifts: [
      makeGift('e1-gift-mucin', 'mucin', 1522, 230),
      makeGift('e1-gift-saliva', 'saliva_drop', 2640, 190),
      makeGift('e1-gift-glycogen', 'glycogen', 4830, 145),
    ],
    pearls: [
      ...pearlLine('e1p-1', 500, 370, 5, 65),
      ...pearlLine('e1p-2', 1140, 480, 4, 65, -70),
      ...pearlLine('e1p-3', 1640, 250, 4, 60),
      ...pearlLine('e1p-4', 2490, 210, 5, 70),
      ...pearlLine('e1p-5', 3060, 390, 5, 60),
      ...pearlLine('e1p-6', 3940, 270, 4, 65),
      ...pearlLine('e1p-7', 4520, 355, 5, 65, 65),
      ...pearlLine('e1p-8', 5340, 380, 5, 62),
    ],
    checkpoints: [
      {id: 'e1-cp-1', x: 2150, y: 400},
      {id: 'e1-cp-2', x: 4380, y: 420},
    ],
    triggers: [
      {
        id: 'e1-tr-start',
        x: 220,
        y: 120,
        w: 180,
        h: 520,
        text: "Le courant de l'œsophage t'emporte ! Bouge librement pour esquiver, Flaque rétrécit ton corps et Saut lance un Jet d'air !",
      },
      {
        id: 'e1-tr-valve',
        x: 3000,
        y: 120,
        w: 160,
        h: 520,
        text: "Attention aux vagues musculaires ! Vise le milieu et gobe les microbes pour rester en pleine forme.",
      },
    ],
  };
}

/* ============================================================================
 * 2-2 · VAGUES RAPIDES (Auto-scroll rapide — 245 px/s + tireurs !)
 * ============================================================================ */
function buildEsoWavesLevel(): LevelDef {
  const W = 7100;
  return {
    id: 'eso_waves',
    organId: 'esophagus',
    worldLabel: '2-2',
    index: 2,
    title: 'Vagues rapides',
    subtitle: 'Courant rapide · Valves & Tireurs',
    theme: 'esophagus_rapids',
    mode: 'autoscroll',
    scrollSpeed: 245,
    finishKind: 'portal',
    width: W,
    height: 760,
    spawn: {x: 150, y: 375},
    finishX: W - 260,
    finishY: 380,
    pitY: 900,
    signs: [],
    npcs: [],

    platforms: [
      {id: 'e2-ceil', x: 0, y: 0, w: W, h: 78, kind: 'cell'},
      {id: 'e2-floor', x: 0, y: 682, w: W, h: 78, kind: 'cell'},

      // Slalom rapide
      {id: 'e2-v1', x: 860, y: 78, w: 120, h: 270, kind: 'cell'},
      {id: 'e2-v2', x: 1280, y: 392, w: 120, h: 290, kind: 'cell'},
      {id: 'e2-v3', x: 1700, y: 78, w: 120, h: 295, kind: 'cell'},

      // Triple couloir : haut (trésor), milieu (serré), bas (microbes)
      {id: 'e2-b1', x: 2180, y: 230, w: 410, h: 68, kind: 'tunnel'},
      {id: 'e2-b2', x: 2180, y: 472, w: 410, h: 68, kind: 'tunnel'},

      // Pincement + enzyme tombante
      {id: 'e2-p1', x: 2980, y: 78, w: 110, h: 205, kind: 'cell'},
      {id: 'e2-p2', x: 2980, y: 495, w: 110, h: 187, kind: 'cell'},

      // Blocs en chicane rapide
      {id: 'e2-c1', x: 3560, y: 320, w: 220, h: 110, kind: 'mucus', stickyEdges: ['top', 'bottom']},
      {id: 'e2-v4', x: 4040, y: 78, w: 120, h: 245, kind: 'cell'},
      {id: 'e2-v5', x: 4480, y: 435, w: 120, h: 247, kind: 'cell'},
      {id: 'e2-v6', x: 4920, y: 78, w: 115, h: 215, kind: 'cell'},
      {id: 'e2-v7', x: 4920, y: 505, w: 115, h: 177, kind: 'cell'},

      // Grande séparation finale
      {id: 'e2-s1', x: 5440, y: 270, w: 380, h: 90, kind: 'tunnel'},
      {id: 'e2-v8', x: 6160, y: 415, w: 120, h: 267, kind: 'cell'},
      {id: 'e2-v9', x: 6460, y: 78, w: 120, h: 240, kind: 'cell'},
    ],
    currents: [
      {id: 'e2-c-all', x: 300, y: 110, w: 6300, h: 540, forceX: 90},
    ],
    enemies: [
      floatingMicrobe('e2m-1', 600, 480, 520, 790, 55),
      floatingWhiteCell('e2w-1', 1090, 455, 1020, 1220, 76, true, 2.2),
      lysosome('e2y-1', 1520, 110, 380, 0.55),
      floatingMicrobe('e2m-2', 1940, 260, 1850, 2120, 50),
      floatingWhiteCell('e2w-2', 2380, 360, 2210, 2550, 88, false),
      floatingMicrobe('e2m-3', 2360, 590, 2210, 2550, 52),
      floatingMicrobe('e2m-4', 2440, 590, 2210, 2550, 56),
      floatingWhiteCell('e2w-3', 3260, 330, 3150, 3490, 78, true, 2.1),
      floatingWhiteCell('e2w-4', 3640, 185, 3510, 3820, 80, false),
      lysosome('e2y-2', 3910, 110, 410, 0.45),
      floatingMicrobe('e2m-5', 4260, 480, 4190, 4440, 55),
      floatingWhiteCell('e2w-5', 4680, 280, 4620, 4880, 80, true, 2.0),
      floatingMicrobe('e2m-6', 5180, 380, 5090, 5370, 50),
      floatingWhiteCell('e2w-6', 5640, 495, 5450, 5820, 92, true, 2.15),
      floatingMicrobe('e2m-7', 5980, 230, 5890, 6130, 50),
      lysosome('e2y-3', 6340, 110, 370, 0.55),
      floatingWhiteCell('e2w-7', 6660, 465, 6590, 6780, 74, false),
    ],
    gifts: [
      makeGift('e2-gift-collagen', 'collagen', 2385, 150),
      makeGift('e2-gift-potassium', 'potassium', 4260, 590),
      makeGift('e2-gift-bicarb', 'bicarbonate', 5630, 175),
    ],
    pearls: [
      ...pearlLine('e2p-1', 500, 400, 5, 65, 60),
      ...pearlLine('e2p-2', 1020, 530, 4, 65),
      ...pearlLine('e2p-3', 2220, 150, 5, 80),
      ...pearlLine('e2p-4', 2840, 385, 5, 65),
      ...pearlLine('e2p-5', 3520, 545, 5, 68),
      ...pearlLine('e2p-6', 4440, 260, 5, 72),
      ...pearlLine('e2p-7', 5470, 185, 5, 80),
      ...pearlLine('e2p-8', 6320, 365, 5, 60),
    ],
    checkpoints: [
      {id: 'e2-cp-1', x: 2740, y: 385},
      {id: 'e2-cp-2', x: 5160, y: 385},
    ],
    triggers: [
      {
        id: 'e2-tr-start',
        x: 240,
        y: 120,
        w: 180,
        h: 520,
        text: "Le courant accélère ! Gare aux globules blancs tireurs et choisis bien ta ligne.",
      },
    ],
  };
}

/* ============================================================================
 * 2-3 · TORRENT FINAL (Auto-scroll intense — 300 px/s → PIÈGE DU BOL !)
 * ============================================================================ */
function buildEsoTorrentLevel(): LevelDef {
  const W = 8050;
  return {
    id: 'eso_torrent',
    organId: 'esophagus',
    worldLabel: '2-3',
    index: 3,
    title: 'Torrent final',
    subtitle: 'Courant intense · Vers le piège',
    theme: 'esophagus_torrent',
    mode: 'autoscroll',
    scrollSpeed: 300,
    finishKind: 'bolus_trap',
    width: W,
    height: 760,
    spawn: {x: 150, y: 380},
    finishX: W - 260,
    finishY: 380,
    pitY: 900,
    signs: [],
    npcs: [],

    platforms: [
      {id: 'e3-ceil', x: 0, y: 0, w: W, h: 74, kind: 'cell'},
      {id: 'e3-floor', x: 0, y: 686, w: W, h: 74, kind: 'cell'},

      // Vagues nerveuses rapprochées
      {id: 'e3-v1', x: 920, y: 74, w: 115, h: 275, kind: 'cell'},
      {id: 'e3-v2', x: 1310, y: 405, w: 115, h: 281, kind: 'cell'},
      {id: 'e3-v3', x: 1710, y: 74, w: 115, h: 225, kind: 'cell'},
      {id: 'e3-v4', x: 1710, y: 500, w: 115, h: 186, kind: 'cell'},

      // Grande île centrale + passage serré
      {id: 'e3-i1', x: 2180, y: 270, w: 460, h: 195, kind: 'tunnel'},

      // Chicane + enzymes
      {id: 'e3-v5', x: 3060, y: 390, w: 120, h: 296, kind: 'cell'},
      {id: 'e3-v6', x: 3490, y: 74, w: 120, h: 290, kind: 'cell'},
      {id: 'e3-v7', x: 3920, y: 430, w: 120, h: 256, kind: 'cell'},

      // Double tunnel rapide
      {id: 'e3-d1', x: 4380, y: 210, w: 380, h: 74, kind: 'mucus', stickyEdges: ['top', 'bottom']},
      {id: 'e3-d2', x: 4380, y: 478, w: 380, h: 74, kind: 'mucus', stickyEdges: ['top', 'bottom']},

      // Sprint des amygdales inférieures
      {id: 'e3-p1', x: 5220, y: 74, w: 110, h: 210, kind: 'cell'},
      {id: 'e3-p2', x: 5220, y: 492, w: 110, h: 194, kind: 'cell'},
      {id: 'e3-i2', x: 5720, y: 315, w: 290, h: 110, kind: 'tunnel'},
      {id: 'e3-v8', x: 6380, y: 74, w: 120, h: 280, kind: 'cell'},
      {id: 'e3-v9', x: 6780, y: 405, w: 120, h: 281, kind: 'cell'},
      {id: 'e3-p3', x: 7190, y: 74, w: 110, h: 195, kind: 'cell'},
      {id: 'e3-p4', x: 7190, y: 498, w: 110, h: 188, kind: 'cell'},
    ],
    currents: [
      {id: 'e3-c-all', x: 260, y: 100, w: 7400, h: 560, forceX: 115},
    ],
    enemies: [
      floatingMicrobe('e3m-1', 640, 260, 560, 820, 62),
      floatingWhiteCell('e3w-1', 1120, 490, 1050, 1270, 84, true, 1.95),
      lysosome('e3y-1', 1520, 105, 420, 0.4),
      floatingMicrobe('e3m-2', 1960, 360, 1870, 2120, 55),
      floatingWhiteCell('e3w-2', 2380, 165, 2210, 2590, 95, true, 2.0),
      floatingMicrobe('e3m-3', 2330, 575, 2200, 2590, 55),
      floatingMicrobe('e3m-4', 2460, 575, 2200, 2590, 60),
      floatingWhiteCell('e3w-3', 3290, 240, 3210, 3440, 86, true, 1.85),
      lysosome('e3y-2', 3710, 105, 430, 0.35),
      floatingWhiteCell('e3w-4', 4160, 285, 4080, 4320, 84, false),
      floatingWhiteCell('e3w-5', 4560, 370, 4420, 4710, 92, true, 1.95),
      floatingMicrobe('e3m-5', 4520, 140, 4410, 4700, 52),
      floatingMicrobe('e3m-6', 4620, 610, 4410, 4720, 58),
      floatingWhiteCell('e3w-6', 5490, 330, 5380, 5660, 88, true, 1.9),
      lysosome('e3y-3', 6160, 105, 410, 0.45),
      floatingWhiteCell('e3w-7', 6580, 515, 6510, 6730, 86, true, 1.85),
      floatingWhiteCell('e3w-8', 6980, 240, 6920, 7140, 90, false),
      floatingMicrobe('e3m-7', 7420, 360, 7340, 7600, 60),
    ],
    gifts: [
      makeGift('e3-gift-myosin', 'myosin', 2410, 165),
      makeGift('e3-gift-magnesium', 'magnesium', 4570, 130),
      makeGift('e3-gift-lipase', 'enzyme_lipase', 5865, 225),
    ],
    pearls: [
      ...pearlLine('e3p-1', 500, 380, 5, 65),
      ...pearlLine('e3p-2', 1100, 220, 5, 70),
      ...pearlLine('e3p-3', 2220, 595, 6, 68),
      ...pearlLine('e3p-4', 2890, 250, 5, 70),
      ...pearlLine('e3p-5', 3710, 495, 5, 65),
      ...pearlLine('e3p-6', 4940, 380, 5, 60),
      ...pearlLine('e3p-7', 5750, 540, 5, 65),
      ...pearlLine('e3p-8', 6560, 240, 5, 70),
    ],
    checkpoints: [
      {id: 'e3-cp-1', x: 2800, y: 390},
      {id: 'e3-cp-2', x: 5000, y: 380},
    ],
    triggers: [
      {
        id: 'e3-tr-start',
        x: 240,
        y: 120,
        w: 180,
        h: 520,
        text: "Vitesse maximale ! Quelque chose d'énorme arrive tout au bout du tunnel...",
      },
      {
        id: 'e3-tr-trap',
        x: W - 980,
        y: 120,
        w: 220,
        h: 520,
        text: "Oh non ! Un énorme bol alimentaire bloque la sortie !",
      },
    ],
  };
}

/* ============================================================================
 * 2-4 · LE BOL ALIMENTAIRE (Évasion difficile, multi-chemins, long !)
 * Exploite TOUTES les mécaniques : flaque/fentes, flottaison Kirby, grimpe sur
 * fibres collantes, Super Rebond, rebonds carotte, courants, tireurs & soin !
 * ============================================================================ */
function buildEsoBolusLevel(): LevelDef {
  return {
    id: 'eso_bolus',
    organId: 'esophagus',
    worldLabel: '2-4',
    index: 4,
    title: 'Le Bol alimentaire',
    subtitle: 'Évasion difficile · Plusieurs chemins',
    theme: 'food_bolus',
    mode: 'platformer',
    finishKind: 'bolus_exit',
    width: 5600,
    height: 1220,
    spawn: {x: 110, y: 895},
    finishX: 5360,
    finishY: 960,
    pitY: 1210,
    signs: CELL_SIGNS.filter((s) => s.levelId === 'eso_bolus').map((s) => ({...s})),
    npcs: CELL_NPCS.filter((n) => n.levelId === 'eso_bolus').map((n) => ({...n})),

    platforms: [
      // --- ZONE 1 : LE CŒUR DU BOL (x = 0..1240) ---
      // Base + Bolo + panneau d'explication
      {id: 'b-start', x: 0, y: 960, w: 1240, h: 260, kind: 'cell'},
      // Voie BASSE : tunnel de mie serré (ouverture 28px ! auto-aplatissement)
      {id: 'b-crumb-low', x: 740, y: 790, w: 300, h: 142, kind: 'tunnel'},
      // Voie HAUTE : mur d'écorce à grimper / rebond carotte vers l'arche de pain
      {id: 'b-bounce-1', x: 645, y: 934, w: 72, h: 28, kind: 'bounce'},
      {id: 'b-upper-1', x: 740, y: 615, w: 360, h: 36, kind: 'membrane'},
      {id: 'b-upper-2', x: 1170, y: 540, w: 280, h: 34, kind: 'membrane'},

      // --- ZONE 2 : LA FOSSE AUX CAROTTES (x = 1240..2520) ---
      // Îlots sur la voie moyenne/basse (danger de chute !)
      {id: 'b-mid-1', x: 1380, y: 960, w: 270, h: 260, kind: 'cell'},
      {id: 'b-bounce-2', x: 1525, y: 934, w: 72, h: 28, kind: 'bounce'},
      {id: 'b-mid-2', x: 1800, y: 910, w: 230, h: 310, kind: 'cell'},
      {id: 'b-low-squeeze', x: 1855, y: 778, w: 140, h: 104, kind: 'tunnel'},
      {id: 'b-mid-3', x: 2180, y: 960, w: 370, h: 260, kind: 'cell'},

      // Voie HAUTE difficile au-dessus de la fosse (trésor Amidon !)
      {id: 'b-high-car1', x: 1560, y: 470, w: 170, h: 32, kind: 'membrane'},
      {id: 'b-bounce-high', x: 1620, y: 444, w: 68, h: 28, kind: 'bounce'},
      {id: 'b-high-car2', x: 1830, y: 360, w: 230, h: 32, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 'b-high-car3', x: 2160, y: 520, w: 220, h: 34, kind: 'membrane'},

      // --- ZONE 3 : LE PUITS DE FIBRES (x = 2520..3980) ---
      // Sol de départ du puits + Checkpoint 1
      {id: 'b-shaft-floor', x: 2550, y: 960, w: 410, h: 260, kind: 'cell'},
      // Hautes colonnes de fibres collantes pour escalader ou sauter de mur en mur !
      {id: 'b-col-1', x: 2920, y: 520, w: 58, h: 440, kind: 'mucus', stickyEdges: ['left', 'right', 'top']},
      {id: 'b-col-2', x: 3145, y: 420, w: 58, h: 410, kind: 'mucus', stickyEdges: ['left', 'right', 'top', 'bottom']},
      // Passage secret ultra-bas sous col-2 (ouverture 30px !)
      {id: 'b-sub-floor', x: 2960, y: 960, w: 990, h: 260, kind: 'cell'},
      {id: 'b-sub-roof', x: 3020, y: 830, w: 320, h: 100, kind: 'tunnel'},
      // Plateforme haute de récompense (trésor Fibre végétale !)
      {id: 'b-fiber-plat', x: 3260, y: 390, w: 230, h: 34, kind: 'membrane'},
      // Mur d'écorce final du puits (conduit vertical 36px OU saut/flottaison par-dessus)
      {id: 'b-col-3', x: 3560, y: 540, w: 62, h: 390, kind: 'cell'},
      {id: 'b-col-4', x: 3658, y: 540, w: 62, h: 390, kind: 'cell'},
      {id: 'b-bounce-shaft', x: 3440, y: 934, w: 72, h: 28, kind: 'bounce'},
      {id: 'b-mid-bridge', x: 3740, y: 690, w: 190, h: 32, kind: 'membrane'},

      // --- ZONE 4 : LA SORTIE PÉRILLEUSE (x = 3980..5600) ---
      {id: 'b-out-1', x: 4040, y: 960, w: 330, h: 260, kind: 'cell'},
      {id: 'b-bounce-out1', x: 4255, y: 934, w: 72, h: 28, kind: 'bounce'},
      // Îlots aériens au-dessus d'un large ravin digestif
      {id: 'b-air-1', x: 4410, y: 760, w: 140, h: 32, kind: 'membrane'},
      {id: 'b-out-2', x: 4540, y: 960, w: 590, h: 260, kind: 'cell'},
      // Courant digestif final à double étage : pont collant au-dessus (trésor Protéine !)
      {
        id: 'b-sticky-exit',
        x: 4680,
        y: 660,
        w: 330,
        h: 36,
        kind: 'mucus',
        stickyEdges: ['top', 'bottom', 'left', 'right'],
      },
      {id: 'b-high-protein', x: 4780, y: 475, w: 150, h: 30, kind: 'membrane'},
      {id: 'b-bounce-out2', x: 4620, y: 934, w: 68, h: 28, kind: 'bounce'},
      // Plateforme d'évasion finale vers l'Estomac !
      {id: 'b-exit', x: 5200, y: 960, w: 400, h: 260, kind: 'cell'},
    ],

    currents: [
      {id: 'b-cur-1', x: 4590, y: 710, w: 500, h: 250, forceX: -275},
    ],

    enemies: [
      // Zone 1 : microbes utiles pour se soigner + 1er globule blanc
      microbe('bm-1', 550, 960, 505, 635, 42),
      microbe('bm-2', 820, 960, 760, 1020, 48),
      whiteCell('bw-1', 940, 615, 760, 1080, 68, false),

      // Zone 2 : tireurs & lymphocytes
      whiteCell('bw-2', 1480, 960, 1400, 1620, 64, true, 2.2),
      microbe('bm-3', 1880, 910, 1820, 2000, 40),
      lymphocyte('bl-1', 2310, 960, 2200, 2500, 68),
      whiteCell('bw-3', 1940, 360, 1850, 2030, 60, true, 2.1),
      microbe('bm-4', 2260, 520, 2180, 2360, 46),
      lysosome('by-1', 1730, 580, 340, 0.55),

      // Zone 3 : puits de fibres dangereux !
      microbe('bm-5', 3090, 960, 3040, 3310, 50),
      microbe('bm-6', 3200, 960, 3040, 3310, 54),
      whiteCell('bw-4', 3390, 390, 3275, 3465, 62, true, 2.0),
      lysosome('by-2', 3040, 300, 360, 0.5),
      lymphocyte('bl-2', 3790, 960, 3730, 3930, 72),
      microbe('bm-7', 3820, 690, 3755, 3915, 44),

      // Zone 4 : gauntlet final
      whiteCell('bw-5', 4160, 960, 4060, 4240, 64, true, 2.1),
      lysosome('by-3', 4480, 510, 340, 0.5),
      whiteCell('bw-6', 4850, 960, 4710, 5080, 72, true, 1.95),
      whiteCell('bw-7', 4840, 660, 4700, 4990, 66, false),
      microbe('bm-8', 4630, 960, 4560, 4690, 44),
      microbe('bm-9', 5010, 960, 4920, 5110, 46),
    ],

    gifts: [
      makeGift('b-gift-starch', 'starch', 1945, 295),
      makeGift('b-gift-fiber', 'fiber', 3375, 325),
      makeGift('b-gift-protein', 'protein', 4855, 410),
    ],

    pearls: [
      ...pearlLine('bp-1', 780, 946, 5, 52),
      ...pearlLine('bp-2', 790, 565, 5, 68),
      ...pearlLine('bp-3', 1650, 845, 4, 38, 52),
      ...pearlLine('bp-4', 1860, 896, 4, 42),
      ...pearlColumn('bp-5', 2890, 580, 5, 64),
      ...pearlColumn('bp-6', 3640, 580, 5, 68),
      ...pearlLine('bp-7', 4360, 695, 4, 36, 40),
      ...pearlLine('bp-8', 4710, 610, 5, 68),
      ...pearlLine('bp-9', 5130, 890, 4, 32, 36),
    ],

    checkpoints: [
      {id: 'b-cp-1', x: 2595, y: 960},
      {id: 'b-cp-2', x: 3860, y: 960},
      {id: 'b-cp-3', x: 4585, y: 960},
    ],

    triggers: [
      {
        id: 'b-tr-split',
        x: 560,
        y: 800,
        w: 110,
        h: 160,
        text: "Deux chemins ! En bas en flaque dans les miettes, ou en haut sur les croûtes de pain !",
      },
      {
        id: 'b-tr-shaft',
        x: 2740,
        y: 800,
        w: 140,
        h: 160,
        text: "Grimpe les fibres vertes collantes ou faufile-toi tout en bas entre les miettes !",
      },
      {
        id: 'b-tr-final',
        x: 4560,
        y: 800,
        w: 110,
        h: 160,
        text: "Dernier sprint ! Un fort courant bloque la sortie du bol : passe par le pont vert ou en flaque !",
      },
    ],
  };
}
