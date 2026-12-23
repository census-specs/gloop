import type {LevelMetaEntry} from './levels';
import {GIFT_META} from './types';
import type {
  BioGift,
  BioGiftKind,
  BiomassPearl,
  DnaShard,
  ElectricHazard,
  Enemy,
  LevelDef,
  LevelId,
  LevelTheme,
  MalusItem,
  MalusKind,
  MovingTooth,
  SalivaZone,
} from './types';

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
    out.push({id: `${prefix}-${i}`, x: startX + i * stepX, y: y + dy, collected: false});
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
  speed = 74,
  shoots = false,
  shootInterval = 2.15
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
    shootCooldown: shoots ? 0.95 : 0,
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
  speed = 78,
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
    timer: Math.random() * 2,
    state: 'idle',
    shoots,
    shootCooldown: shoots ? 0.9 : 0,
    shootInterval,
    shootTelegraph: 0,
  };
}

function lymphocyte(id: string, x: number, floorY: number, minX: number, maxX: number, speed = 68): Enemy {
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
    timer: 0.7,
    state: 'idle',
  };
}

function lysosome(id: string, x: number, topY: number, fallDist = 270, delay = 0.6): Enemy {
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
    speed: 440,
    dir: 1,
    alive: true,
    defeatTimer: 0,
    timer: delay,
    state: 'idle',
  };
}

function microbe(id: string, x: number, floorY: number, minX: number, maxX: number, speed = 46): Enemy {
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

function floatingMicrobe(id: string, x: number, y: number, minX: number, maxX: number, speed = 50): Enemy {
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

function elec(
  id: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cycleDuration = 2.8,
  phaseOffset = 0,
  onRatio = 0.42,
  thickness = 16
): ElectricHazard {
  return {id, x1, y1, x2, y2, thickness, cycleDuration, phaseOffset, onRatio, state: 'off'};
}

function malus(id: string, kind: MalusKind, x: number, y: number): MalusItem {
  return {id, kind, x, y, collected: false};
}

function tooth(
  id: string,
  x: number,
  direction: 'down' | 'up',
  openY: number,
  closedY: number,
  cycleDuration = 2.6,
  phaseOffset = 0,
  w = 82,
  h = 220
): MovingTooth {
  return {id, x, w, h, direction, openY, closedY, y: openY, cycleDuration, phaseOffset, state: 'open'};
}

function buildMazeLevel(cfg: {
  id: LevelId;
  worldLabel: string;
  index: number;
  title: string;
  subtitle: string;
  theme: LevelTheme;
  grid: string[];
  tileSize?: number;
  electricCycle?: number;
  giftKinds: Array<{col: number; row: number; kind: BioGiftKind}>;
  introText: string;
  malusCycle?: MalusKind[];
}): LevelDef {
  const rows = cfg.grid.length;
  const cols = Math.max(...cfg.grid.map((r) => r.length));
  const tileSize = cfg.tileSize ?? 54;
  const offsetX = 64;
  const offsetY = 64;
  const width = offsetX * 2 + cols * tileSize;
  const height = offsetY * 2 + rows * tileSize;

  let spawn = {x: offsetX + tileSize * 1.5 - 18, y: offsetY + tileSize * 1.5 - 16};
  let finishX = width - offsetX - tileSize * 1.5;
  let finishY = height - offsetY - tileSize * 1.5;

  const pearls: BiomassPearl[] = [];
  const dnaShards: DnaShard[] = [];
  const malusItems: MalusItem[] = [];
  const malusKinds: MalusKind[] = cfg.malusCycle ?? ['slow', 'reverse'];
  let mIdx = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = cfg.grid[r]?.[c] ?? '#';
      const cx = offsetX + c * tileSize + tileSize / 2;
      const cy = offsetY + r * tileSize + tileSize / 2;
      if (ch === 'S') {
        spawn = {x: cx - 18, y: cy - 16};
      } else if (ch === 'E') {
        finishX = cx;
        finishY = cy;
      } else if (ch === 'P') {
        pearls.push({id: `${cfg.id}-p-${r}-${c}`, x: cx, y: cy, collected: false});
      } else if (ch === 'D') {
        dnaShards.push({id: `${cfg.id}-d-${r}-${c}`, x: cx, y: cy, collected: false});
      } else if (ch === 'M') {
        malusItems.push(malus(`${cfg.id}-m-${r}-${c}`, malusKinds[mIdx % malusKinds.length], cx, cy));
        mIdx += 1;
      }
    }
  }

  const gifts = cfg.giftKinds.map((g, i) =>
    makeGift(
      `${cfg.id}-g-${i}`,
      g.kind,
      offsetX + g.col * tileSize + tileSize / 2,
      offsetY + g.row * tileSize + tileSize / 2
    )
  );

  return {
    id: cfg.id,
    organId: 'mouth',
    worldLabel: cfg.worldLabel,
    index: cfg.index,
    title: cfg.title,
    subtitle: cfg.subtitle,
    theme: cfg.theme,
    mode: 'maze',
    finishKind: 'dna',
    width,
    height,
    spawn,
    finishX,
    finishY,
    pitY: height + 200,
    platforms: [],
    maze: {
      cols,
      rows,
      tileSize,
      offsetX,
      offsetY,
      grid: cfg.grid,
      electricCycle: cfg.electricCycle ?? 2.6,
    },
    currents: [],
    enemies: [],
    gifts,
    pearls,
    dnaShards,
    malusItems,
    checkpoints: [],
    signs: [],
    npcs: [],
    triggers: [
      {
        id: `${cfg.id}-tr-start`,
        x: spawn.x - 16,
        y: spawn.y - 16,
        w: 68,
        h: 64,
        text: cfg.introText,
      },
    ],
  };
}

export const MOUTH_EXTRA_LEVEL_ORDER: LevelId[] = [
  'mouth_fissures',
  'mouth_maze_gums',
  'mouth_nerves',
  'mouth_papillae_run',
  'mouth_tartar',
  'mouth_maze_palate',
  'mouth_cheek_shaft',
  'mouth_currents',
  'mouth_split_jaws',
  'mouth_electric_rush',
  'mouth_maze_molar',
  'mouth_bitter_hall',
  'mouth_uvula',
  'mouth_maze_abyss',
  'mouth_citadel',
];

export const MOUTH_EXTRA_LEVEL_LIST: LevelMetaEntry[] = [
  // Zone 1 · Avant-bouche (1-5)
  {
    id: 'mouth_fissures',
    organId: 'mouth',
    worldLabel: '1-5',
    index: 5,
    title: 'Fissures d’émail',
    subtitle: 'Impasses, arcs électriques & tartre',
    mechanicTag: 'Impasses · Élec · Malus',
    mode: 'platformer',
    giftKinds: ['calcium', 'fluoride', 'atp'],
    mapX: 84,
    mapY: 56,
  },
  // Zone 2 · Palais & Nerfs (1-6 à 1-10)
  {
    id: 'mouth_maze_gums',
    organId: 'mouth',
    worldLabel: '1-6',
    index: 6,
    title: 'Labyrinthe des gencives',
    subtitle: 'Glisse sur la salive jusqu’à l’ADN',
    mechanicTag: 'Labyrinthe glissant',
    mode: 'maze',
    giftKinds: ['water', 'proline', 'fluoride'],
    mapX: 16,
    mapY: 62,
  },
  {
    id: 'mouth_nerves',
    organId: 'mouth',
    worldLabel: '1-7',
    index: 7,
    title: 'Nerfs sensitifs',
    subtitle: 'Arcs alternés & nerfs amers',
    mechanicTag: 'Élec · Inversé · Dents',
    mode: 'platformer',
    giftKinds: ['atp', 'glucose', 'amylase'],
    mapX: 33,
    mapY: 36,
  },
  {
    id: 'mouth_papillae_run',
    organId: 'mouth',
    worldLabel: '1-8',
    index: 8,
    title: 'Course des papilles',
    subtitle: 'Glissade rapide & barrières élec',
    mechanicTag: 'Courant auto · Élec',
    mode: 'autoscroll',
    giftKinds: ['lysozyme', 'lingual_lipase', 'water'],
    mapX: 52,
    mapY: 64,
  },
  {
    id: 'mouth_tartar',
    organId: 'mouth',
    worldLabel: '1-9',
    index: 9,
    title: 'Cavernes de tartre',
    subtitle: 'Poches impasses & malus lourd',
    mechanicTag: 'Impasses · Ralenti',
    mode: 'platformer',
    giftKinds: ['calcium', 'fluoride', 'proline'],
    mapX: 70,
    mapY: 36,
  },
  {
    id: 'mouth_maze_palate',
    organId: 'mouth',
    worldLabel: '1-10',
    index: 10,
    title: 'Labyrinthe du palais',
    subtitle: 'Cases électriques & fausses pistes',
    mechanicTag: 'Labyrinthe · Élec',
    mode: 'maze',
    giftKinds: ['amylase', 'glucose', 'lysozyme'],
    mapX: 86,
    mapY: 60,
  },
  // Zone 3 · Molaires & Tartre (1-11 à 1-15)
  {
    id: 'mouth_cheek_shaft',
    organId: 'mouth',
    worldLabel: '1-11',
    index: 11,
    title: 'Puits de la joue',
    subtitle: 'Ascension verticale & alcôves pièges',
    mechanicTag: 'Vertical · Impasses · Élec',
    mode: 'platformer',
    giftKinds: ['oxygen', 'atp', 'vitamin_c'],
    mapX: 16,
    mapY: 64,
  },
  {
    id: 'mouth_currents',
    organId: 'mouth',
    worldLabel: '1-12',
    index: 12,
    title: 'Contre-courants',
    subtitle: 'Salive turbo & bulles crevées',
    mechanicTag: 'Courants · Malus d’air',
    mode: 'platformer',
    giftKinds: ['water', 'proline', 'lingual_lipase'],
    mapX: 33,
    mapY: 38,
  },
  {
    id: 'mouth_split_jaws',
    organId: 'mouth',
    worldLabel: '1-13',
    index: 13,
    title: 'Double mâchoire',
    subtitle: 'Voie haute élec vs tunnel de dents',
    mechanicTag: 'Multi-chemins · Dents',
    mode: 'platformer',
    giftKinds: ['calcium', 'antibody', 'glucose'],
    mapX: 51,
    mapY: 64,
  },
  {
    id: 'mouth_electric_rush',
    organId: 'mouth',
    worldLabel: '1-14',
    index: 14,
    title: 'Sprint électrique',
    subtitle: 'Courant rapide & arcs en série',
    mechanicTag: 'Courant auto · Haute tension',
    mode: 'autoscroll',
    giftKinds: ['atp', 'oxygen', 'lysozyme'],
    mapX: 69,
    mapY: 36,
  },
  {
    id: 'mouth_maze_molar',
    organId: 'mouth',
    worldLabel: '1-15',
    index: 15,
    title: 'Labyrinthe molaire',
    subtitle: 'Plaques collantes & nerfs actifs',
    mechanicTag: 'Labyrinthe · Stop',
    mode: 'maze',
    giftKinds: ['fluoride', 'calcium', 'proline'],
    mapX: 86,
    mapY: 58,
  },
  // Zone 4 · Citadelle buccale (1-16 à 1-19)
  {
    id: 'mouth_bitter_hall',
    organId: 'mouth',
    worldLabel: '1-16',
    index: 16,
    title: 'Galerie amère',
    subtitle: 'Commandes inversées & impasses',
    mechanicTag: 'Inversé · Tirs · Élec',
    mode: 'platformer',
    giftKinds: ['amylase', 'vitamin_c', 'antibody'],
    mapX: 18,
    mapY: 62,
  },
  {
    id: 'mouth_uvula',
    organId: 'mouth',
    worldLabel: '1-17',
    index: 17,
    title: 'Gouffre de la luette',
    subtitle: 'Piliers suspendus & rideaux d’élec',
    mechanicTag: 'Flotter · Élec · Air',
    mode: 'platformer',
    giftKinds: ['oxygen', 'water', 'atp'],
    mapX: 40,
    mapY: 36,
  },
  {
    id: 'mouth_maze_abyss',
    organId: 'mouth',
    worldLabel: '1-18',
    index: 18,
    title: 'Labyrinthe des amygdales',
    subtitle: 'Défi expert : stop, élec & malus',
    mechanicTag: 'Labyrinthe expert',
    mode: 'maze',
    giftKinds: ['antibody', 'lysozyme', 'proline'],
    mapX: 63,
    mapY: 62,
  },
  {
    id: 'mouth_citadel',
    organId: 'mouth',
    worldLabel: '1-19',
    index: 19,
    title: 'Citadelle buccale',
    subtitle: 'Grand final de La Bouche',
    mechanicTag: 'Tous dangers · Boss final',
    mode: 'platformer',
    giftKinds: ['antibody', 'vitamin_c', 'oxygen'],
    mapX: 84,
    mapY: 38,
  },
];

export function buildMouthExtraLevel(id: LevelId): LevelDef {
  switch (id) {
    case 'mouth_fissures':
      return buildMouthFissures();
    case 'mouth_maze_gums':
      return buildMouthMazeGums();
    case 'mouth_nerves':
      return buildMouthNerves();
    case 'mouth_papillae_run':
      return buildMouthPapillaeRun();
    case 'mouth_tartar':
      return buildMouthTartar();
    case 'mouth_maze_palate':
      return buildMouthMazePalate();
    case 'mouth_cheek_shaft':
      return buildMouthCheekShaft();
    case 'mouth_currents':
      return buildMouthCurrents();
    case 'mouth_split_jaws':
      return buildMouthSplitJaws();
    case 'mouth_electric_rush':
      return buildMouthElectricRush();
    case 'mouth_maze_molar':
      return buildMouthMazeMolar();
    case 'mouth_bitter_hall':
      return buildMouthBitterHall();
    case 'mouth_uvula':
      return buildMouthUvula();
    case 'mouth_maze_abyss':
      return buildMouthMazeAbyss();
    case 'mouth_citadel':
    default:
      return buildMouthCitadel();
  }
}

/* 1-5 · Fissures d'émail */
function buildMouthFissures(): LevelDef {
  return {
    id: 'mouth_fissures',
    organId: 'mouth',
    worldLabel: '1-5',
    index: 5,
    title: 'Fissures d’émail',
    subtitle: 'Impasses, arcs électriques & tartre',
    theme: 'teeth',
    mode: 'platformer',
    finishKind: 'dna',
    width: 5820,
    height: 920,
    spawn: {x: 110, y: 550},
    finishX: 5560,
    finishY: 610,
    pitY: 910,
    signs: [],
    npcs: [],
    platforms: [
      {id: 'f-s1', x: 0, y: 610, w: 1220, h: 300, kind: 'cell'},
      {id: 'f-b1', x: 640, y: 584, w: 72, h: 28, kind: 'bounce'},
      // Impasse haute avec mini-ADN
      {id: 'f-dead1', x: 760, y: 310, w: 320, h: 30, kind: 'membrane'},
      {id: 'f-dead1-w', x: 1050, y: 170, w: 38, h: 170, kind: 'cell'},
      // Zone 2 : Arcs électriques en série + tunnel bas
      {id: 'f-s2', x: 1360, y: 610, w: 1360, h: 300, kind: 'cell'},
      {id: 'f-t1', x: 1680, y: 468, w: 220, h: 112, kind: 'tunnel'},
      {id: 'f-m1', x: 2040, y: 390, w: 280, h: 32, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 'f-dead2', x: 2380, y: 245, w: 220, h: 28, kind: 'membrane'},
      // Zone 3 : Carrefour complexe avec impasse souterraine
      {id: 'f-s3', x: 2860, y: 610, w: 1460, h: 300, kind: 'cell'},
      {id: 'f-wall1', x: 3240, y: 330, w: 56, h: 280, kind: 'cell'},
      {id: 'f-b2', x: 3120, y: 584, w: 72, h: 28, kind: 'bounce'},
      {id: 'f-hi1', x: 3380, y: 375, w: 260, h: 30, kind: 'membrane'},
      {id: 'f-hi2', x: 3780, y: 305, w: 260, h: 30, kind: 'membrane'},
      {id: 'f-dead3', x: 3940, y: 530, w: 260, h: 80, kind: 'cell'},
      // Zone 4 : Final électrifié
      {id: 'f-s4', x: 4460, y: 610, w: 1360, h: 300, kind: 'cell'},
      {id: 'f-end-m', x: 4720, y: 400, w: 210, h: 30, kind: 'membrane'},
      {id: 'f-end-w', x: 5140, y: 380, w: 54, h: 196, kind: 'tunnel'},
    ],
    salivaZones: [
      {id: 'fs-1', x: 420, y: 594, w: 460, h: 18, speedMult: 1.56},
      {id: 'fs-2', x: 2940, y: 594, w: 680, h: 18, speedMult: 1.62},
      {id: 'fs-3', x: 4540, y: 594, w: 520, h: 18, speedMult: 1.65},
    ],
    movingTeeth: [
      tooth('ft-1', 1480, 'down', 180, 390, 2.9, 0),
      tooth('ft-2', 3560, 'down', 180, 390, 2.6, 0.8),
      tooth('ft-3', 4940, 'down', 180, 390, 2.5, 1.3),
    ],
    electricHazards: [
      elec('fe-1', 1940, 410, 1940, 608, 2.7, 0.2, 0.42),
      elec('fe-2', 2280, 240, 2280, 608, 2.7, 1.4, 0.42),
      elec('fe-3', 3680, 330, 3680, 608, 2.4, 0.4, 0.45),
      elec('fe-4', 4760, 430, 4760, 608, 2.4, 1.2, 0.44),
      elec('fe-5', 5240, 300, 5240, 608, 2.2, 0.1, 0.45),
    ],
    malusItems: [
      malus('fm-1', 'slow', 960, 560),
      malus('fm-2', 'slow', 2160, 560),
      malus('fm-3', 'reverse', 3470, 330),
      malus('fm-4', 'slow', 4830, 355),
    ],
    dnaShards: [{id: 'f-dna-1', x: 960, y: 255, collected: false}],
    currents: [],
    enemies: [
      microbe('f-e1', 500, 610, 430, 620, 44),
      whiteCell('f-e2', 1760, 610, 1690, 1900, 74, true, 2.2),
      lymphocyte('f-e3', 2480, 610, 2320, 2660, 68),
      whiteCell('f-e4', 3480, 610, 3340, 3620, 78, false),
      lysosome('f-e5', 3890, 160, 340, 0.6),
      whiteCell('f-e6', 4620, 610, 4520, 4720, 70, true, 2.15),
      whiteCell('f-e7', 5340, 610, 5260, 5460, 74, false),
    ],
    gifts: [
      makeGift('f-g1', 'calcium', 1790, 412),
      makeGift('f-g2', 'fluoride', 2490, 195),
      makeGift('f-g3', 'atp', 3910, 250),
    ],
    pearls: [
      ...pearlLine('fp-1', 790, 275, 4, 52),
      ...pearlLine('fp-2', 1700, 594, 5, 40),
      ...pearlLine('fp-3', 3390, 335, 5, 52),
      ...pearlLine('fp-4', 4750, 365, 4, 48),
    ],
    checkpoints: [
      {id: 'f-cp1', x: 1410, y: 610},
      {id: 'f-cp2', x: 2920, y: 610},
      {id: 'f-cp3', x: 4510, y: 610},
    ],
    triggers: [
      {
        id: 'f-tr1',
        x: 1790,
        y: 440,
        w: 110,
        h: 170,
        text: "Un arc électrique ! Attends qu'il s'éteigne : le courant paralyse et enlève 1 cœur !",
      },
      {
        id: 'f-tr2',
        x: 840,
        y: 450,
        w: 120,
        h: 160,
        text: "Les orbes grises te ralentissent ! Et certaines plateformes hautes cachent des impasses bonus.",
      },
    ],
  };
}

/* 1-6 · Labyrinthe des gencives (13×9 — Intro glissade) */
function buildMouthMazeGums(): LevelDef {
  return buildMazeLevel({
    id: 'mouth_maze_gums',
    worldLabel: '1-6',
    index: 6,
    title: 'Labyrinthe des gencives',
    subtitle: 'Glisse sur la salive jusqu’à l’ADN',
    theme: 'teeth',
    tileSize: 56,
    grid: [
      '#############',
      '#S..#...#..##',
      '#..#.......##',
      '##PT.#P.....#',
      '#.##.....#.##',
      '#.#...P####.#',
      '#PPT#.D.P..##',
      '##...TP..#.E#',
      '#############',
    ],
    giftKinds: [
      {col: 4, row: 3, kind: 'water'},
      {col: 9, row: 6, kind: 'proline'},
      {col: 10, row: 2, kind: 'fluoride'},
    ],
    introText: 'Labyrinthe glissant ! Pousse une direction : Gloop glisse jusqu’au mur ou sur une plaque ambre STOP !',
  });
}

/* 1-7 · Nerfs sensitifs */
function buildMouthNerves(): LevelDef {
  return {
    id: 'mouth_nerves',
    organId: 'mouth',
    worldLabel: '1-7',
    index: 7,
    title: 'Nerfs sensitifs',
    subtitle: 'Arcs alternés & nerfs amers',
    theme: 'teeth',
    mode: 'platformer',
    finishKind: 'dna',
    width: 6220,
    height: 920,
    spawn: {x: 110, y: 550},
    finishX: 5960,
    finishY: 610,
    pitY: 910,
    signs: [],
    npcs: [],
    platforms: [
      {id: 'n-s1', x: 0, y: 610, w: 1280, h: 300, kind: 'cell'},
      {id: 'n-h1', x: 640, y: 400, w: 220, h: 28, kind: 'membrane'},
      {id: 'n-b1', x: 960, y: 584, w: 74, h: 28, kind: 'bounce'},
      // Zone 2 : Batterie d'arcs verticaux et horizontaux
      {id: 'n-s2', x: 1420, y: 610, w: 1520, h: 300, kind: 'cell'},
      {id: 'n-m1', x: 1620, y: 420, w: 220, h: 30, kind: 'membrane'},
      {id: 'n-dead1', x: 1860, y: 230, w: 200, h: 28, kind: 'membrane'},
      {id: 'n-wall1', x: 2040, y: 120, w: 40, h: 138, kind: 'cell'},
      {id: 'n-m2', x: 2220, y: 380, w: 320, h: 32, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 'n-b2', x: 2660, y: 584, w: 74, h: 28, kind: 'bounce'},
      // Zone 3 : Ponts suspendus + commandes inversées
      {id: 'n-s3', x: 3080, y: 610, w: 1440, h: 300, kind: 'cell'},
      {id: 'n-t1', x: 3440, y: 455, w: 240, h: 124, kind: 'tunnel'},
      {id: 'n-m3', x: 3780, y: 360, w: 280, h: 30, kind: 'membrane'},
      {id: 'n-dead2', x: 4080, y: 510, w: 240, h: 100, kind: 'cell'},
      // Zone 4 : Sprint final
      {id: 'n-s4', x: 4680, y: 610, w: 1540, h: 300, kind: 'cell'},
      {id: 'n-m4', x: 4960, y: 390, w: 240, h: 30, kind: 'membrane'},
      {id: 'n-b3', x: 5360, y: 584, w: 74, h: 28, kind: 'bounce'},
      {id: 'n-m5', x: 5500, y: 350, w: 220, h: 30, kind: 'membrane'},
    ],
    salivaZones: [
      {id: 'ns-1', x: 400, y: 594, w: 500, h: 18, speedMult: 1.58},
      {id: 'ns-2', x: 3140, y: 594, w: 580, h: 18, speedMult: 1.65},
      {id: 'ns-3', x: 4740, y: 594, w: 580, h: 18, speedMult: 1.68},
    ],
    movingTeeth: [
      tooth('nt-1', 1520, 'down', 180, 390, 2.5, 0),
      tooth('nt-2', 2480, 'down', 180, 390, 2.5, 1.25),
      tooth('nt-3', 5140, 'down', 180, 390, 2.35, 0.5),
    ],
    electricHazards: [
      elec('ne-1', 780, 440, 780, 608, 2.6, 0, 0.42),
      elec('ne-2', 1880, 340, 1880, 608, 2.4, 0.4, 0.45),
      elec('ne-3', 2140, 340, 2140, 608, 2.4, 1.6, 0.45),
      elec('ne-4', 2420, 420, 2740, 420, 2.5, 0.6, 0.44),
      elec('ne-5', 3760, 410, 3760, 608, 2.3, 0.2, 0.45),
      elec('ne-6', 4180, 260, 4180, 505, 2.3, 1.35, 0.45),
      elec('ne-7', 5060, 430, 5060, 608, 2.2, 0.1, 0.46),
      elec('ne-8', 5460, 390, 5460, 608, 2.2, 1.2, 0.46),
    ],
    malusItems: [
      malus('nm-1', 'reverse', 1100, 555),
      malus('nm-2', 'reverse', 2380, 330),
      malus('nm-3', 'slow', 3320, 555),
      malus('nm-4', 'reverse', 4880, 555),
    ],
    dnaShards: [{id: 'n-dna-1', x: 1960, y: 180, collected: false}],
    currents: [],
    enemies: [
      microbe('n-e1', 500, 610, 420, 620, 48),
      whiteCell('n-e2', 1740, 610, 1650, 1850, 74, true, 2.1),
      lymphocyte('n-e3', 2280, 610, 2180, 2450, 70),
      whiteCell('n-e4', 3550, 610, 3450, 3680, 78, false),
      whiteCell('n-e5', 3910, 360, 3800, 4040, 72, true, 2.05),
      lysosome('n-e6', 4920, 160, 340, 0.55),
      whiteCell('n-e7', 5640, 610, 5520, 5800, 82, true, 2.0),
    ],
    gifts: [
      makeGift('n-g1', 'atp', 750, 345),
      makeGift('n-g2', 'glucose', 2370, 325),
      makeGift('n-g3', 'amylase', 5610, 295),
    ],
    pearls: [
      ...pearlLine('np-1', 670, 365, 4, 52),
      ...pearlLine('np-2', 2260, 345, 5, 58),
      ...pearlLine('np-3', 3470, 594, 5, 44),
      ...pearlLine('np-4', 5530, 315, 4, 52),
    ],
    checkpoints: [
      {id: 'n-cp1', x: 1470, y: 610},
      {id: 'n-cp2', x: 3130, y: 610},
      {id: 'n-cp3', x: 4730, y: 610},
    ],
    triggers: [
      {
        id: 'n-tr1',
        x: 1000,
        y: 440,
        w: 130,
        h: 170,
        text: "Orbe violette : nerf amer ! Tes directions s’inversent pendant 4 secondes !",
      },
    ],
  };
}

/* 1-8 · Course des papilles (Autoscroll) */
function buildMouthPapillaeRun(): LevelDef {
  const W = 7200;
  return {
    id: 'mouth_papillae_run',
    organId: 'mouth',
    worldLabel: '1-8',
    index: 8,
    title: 'Course des papilles',
    subtitle: 'Glissade rapide & barrières élec',
    theme: 'tongue',
    mode: 'autoscroll',
    scrollSpeed: 215,
    finishKind: 'dna',
    width: W,
    height: 760,
    spawn: {x: 140, y: 360},
    finishX: 6940,
    finishY: 440,
    pitY: 960,
    signs: [],
    npcs: [],
    platforms: [
      {id: 'pr-ceil', x: 0, y: 0, w: W, h: 48, kind: 'cell'},
      {id: 'pr-floor', x: 0, y: 712, w: W, h: 48, kind: 'cell'},
      {id: 'pr-1', x: 960, y: 48, w: 96, h: 250, kind: 'mucus', stickyEdges: ['bottom']},
      {id: 'pr-2', x: 1480, y: 462, w: 104, h: 250, kind: 'mucus', stickyEdges: ['top']},
      {id: 'pr-3', x: 2040, y: 280, w: 280, h: 52, kind: 'membrane'},
      {id: 'pr-4', x: 2760, y: 48, w: 110, h: 220, kind: 'cell'},
      {id: 'pr-5', x: 2760, y: 492, w: 110, h: 220, kind: 'cell'},
      {id: 'pr-6', x: 3560, y: 340, w: 300, h: 46, kind: 'tunnel'},
      {id: 'pr-7', x: 4320, y: 48, w: 120, h: 245, kind: 'cell'},
      {id: 'pr-8', x: 4860, y: 465, w: 120, h: 247, kind: 'cell'},
      {id: 'pr-9', x: 5480, y: 260, w: 240, h: 44, kind: 'membrane'},
      {id: 'pr-10', x: 6160, y: 420, w: 220, h: 44, kind: 'membrane'},
    ],
    movingTeeth: [
      tooth('prt-1', 3180, 'down', 48, 225, 2.3, 0, 92, 240),
      tooth('prt-2', 3180, 'up', 472, 295, 2.3, 0, 92, 240),
      tooth('prt-3', 5180, 'down', 48, 225, 2.2, 0.9, 92, 240),
      tooth('prt-4', 5920, 'up', 462, 285, 2.2, 0.4, 92, 240),
    ],
    electricHazards: [
      elec('pre-1', 1240, 60, 1240, 400, 2.4, 0, 0.42),
      elec('pre-2', 1800, 320, 1800, 700, 2.4, 1.1, 0.42),
      elec('pre-3', 2480, 110, 2480, 460, 2.3, 0.5, 0.42),
      elec('pre-4', 3960, 80, 3960, 380, 2.2, 0.2, 0.44),
      elec('pre-5', 4600, 340, 4600, 700, 2.2, 1.1, 0.44),
      elec('pre-6', 5720, 70, 5720, 420, 2.1, 0.4, 0.44),
      elec('pre-7', 6540, 260, 6540, 680, 2.1, 1.3, 0.44),
    ],
    malusItems: [
      malus('prm-1', 'air_drain', 1620, 250),
      malus('prm-2', 'reverse', 2980, 380),
      malus('prm-3', 'slow', 4480, 440),
      malus('prm-4', 'air_drain', 5620, 190),
    ],
    dnaShards: [{id: 'pr-dna-1', x: 3710, y: 175, collected: false}],
    currents: [],
    enemies: [
      floatingMicrobe('pr-e1', 720, 340, 620, 880, 58),
      floatingWhiteCell('pr-e2', 1360, 250, 1260, 1460, 72, false),
      floatingWhiteCell('pr-e3', 2180, 520, 2060, 2320, 78, true, 2.15),
      floatingMicrobe('pr-e4', 3020, 220, 2920, 3120, 56),
      floatingWhiteCell('pr-e5', 3710, 535, 3580, 3850, 82, true, 2.1),
      lysosome('pr-e6', 4160, 76, 390, 0.5),
      floatingWhiteCell('pr-e7', 5060, 240, 4960, 5180, 84, true, 2.0),
      lysosome('pr-e8', 6060, 76, 390, 0.45),
      floatingMicrobe('pr-e9', 6420, 360, 6280, 6540, 60),
    ],
    gifts: [
      makeGift('pr-g1', 'lysozyme', 2180, 200),
      makeGift('pr-g2', 'lingual_lipase', 4380, 540),
      makeGift('pr-g3', 'water', 6270, 340),
    ],
    pearls: [
      ...pearlLine('prp-1', 540, 360, 5, 62, 60),
      ...pearlLine('prp-2', 2060, 190, 5, 60),
      ...pearlLine('prp-3', 3560, 260, 5, 70),
      ...pearlLine('prp-4', 5500, 190, 5, 58),
      ...pearlLine('prp-5', 6200, 520, 5, 58),
    ],
    checkpoints: [{id: 'pr-cp1', x: 3380, y: 360}],
    triggers: [
      {
        id: 'pr-tr1',
        x: 200,
        y: 80,
        w: 140,
        h: 580,
        text: 'Glissade rapide ! Esquive les arcs électriques et méfie-toi des bulles qui vident ton air !',
      },
    ],
  };
}

/* 1-9 · Cavernes de tartre */
function buildMouthTartar(): LevelDef {
  return {
    id: 'mouth_tartar',
    organId: 'mouth',
    worldLabel: '1-9',
    index: 9,
    title: 'Cavernes de tartre',
    subtitle: 'Poches impasses & malus lourd',
    theme: 'teeth',
    mode: 'platformer',
    finishKind: 'dna',
    width: 6420,
    height: 980,
    spawn: {x: 110, y: 610},
    finishX: 6160,
    finishY: 670,
    pitY: 970,
    signs: [],
    npcs: [],
    platforms: [
      {id: 'ta-s1', x: 0, y: 670, w: 1280, h: 310, kind: 'cell'},
      {id: 'ta-t1', x: 640, y: 528, w: 260, h: 112, kind: 'tunnel'},
      {id: 'ta-dead1', x: 960, y: 340, w: 260, h: 30, kind: 'membrane'},
      {id: 'ta-dead1-w', x: 1190, y: 190, w: 36, h: 180, kind: 'cell'},
      // Zone 2 : Multi-niveaux de tartre + fosses
      {id: 'ta-s2', x: 1420, y: 670, w: 1440, h: 310, kind: 'cell'},
      {id: 'ta-w1', x: 1680, y: 390, w: 58, h: 280, kind: 'cell'},
      {id: 'ta-b1', x: 1555, y: 644, w: 72, h: 28, kind: 'bounce'},
      {id: 'ta-p1', x: 1840, y: 410, w: 320, h: 32, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 'ta-p2', x: 2260, y: 290, w: 240, h: 30, kind: 'membrane'},
      {id: 'ta-dead2', x: 2340, y: 520, w: 320, h: 42, kind: 'tunnel'},
      // Zone 3 : Grand labyrinthe latéral
      {id: 'ta-s3', x: 3000, y: 670, w: 1540, h: 310, kind: 'cell'},
      {id: 'ta-t2', x: 3280, y: 528, w: 240, h: 112, kind: 'tunnel'},
      {id: 'ta-p3', x: 3560, y: 360, w: 300, h: 32, kind: 'membrane'},
      {id: 'ta-dead3', x: 3940, y: 210, w: 260, h: 28, kind: 'membrane'},
      {id: 'ta-t3', x: 4060, y: 528, w: 220, h: 112, kind: 'tunnel'},
      // Zone 4 : Final de la caverne
      {id: 'ta-s4', x: 4700, y: 670, w: 1720, h: 310, kind: 'cell'},
      {id: 'ta-b2', x: 4860, y: 644, w: 72, h: 28, kind: 'bounce'},
      {id: 'ta-p4', x: 5000, y: 430, w: 300, h: 30, kind: 'membrane'},
      {id: 'ta-w2', x: 5480, y: 390, w: 60, h: 248, kind: 'tunnel'},
      {id: 'ta-p5', x: 5660, y: 380, w: 220, h: 30, kind: 'membrane'},
    ],
    salivaZones: [
      {id: 'tas-1', x: 360, y: 654, w: 540, h: 18, speedMult: 1.56},
      {id: 'tas-2', x: 3060, y: 654, w: 660, h: 18, speedMult: 1.62},
      {id: 'tas-3', x: 5560, y: 654, w: 460, h: 18, speedMult: 1.65},
    ],
    movingTeeth: [
      tooth('tat-1', 2140, 'down', 220, 450, 2.7, 0),
      tooth('tat-2', 3780, 'down', 220, 450, 2.6, 1.1),
      tooth('tat-3', 5360, 'down', 220, 450, 2.45, 0.5),
    ],
    electricHazards: [
      elec('tae-1', 1980, 460, 1980, 668, 2.5, 0, 0.44),
      elec('tae-2', 2600, 340, 2600, 668, 2.5, 1.2, 0.44),
      elec('tae-3', 3660, 410, 3660, 668, 2.3, 0.3, 0.45),
      elec('tae-4', 5180, 470, 5180, 668, 2.3, 1.0, 0.45),
      elec('tae-5', 5800, 240, 5800, 668, 2.2, 0.2, 0.46),
    ],
    malusItems: [
      malus('tam-1', 'slow', 770, 480),
      malus('tam-2', 'slow', 2000, 365),
      malus('tam-3', 'reverse', 3420, 480),
      malus('tam-4', 'slow', 4940, 615),
      malus('tam-5', 'slow', 5760, 335),
    ],
    dnaShards: [{id: 'ta-dna-1', x: 4070, y: 158, collected: false}],
    currents: [],
    enemies: [
      microbe('ta-e1', 500, 670, 420, 610, 46),
      whiteCell('ta-e2', 1840, 670, 1750, 1950, 74, true, 2.2),
      lysosome('ta-e3', 2380, 200, 340, 0.6),
      lymphocyte('ta-e4', 2520, 670, 2320, 2740, 72),
      whiteCell('ta-e5', 3390, 670, 3300, 3500, 76, false),
      whiteCell('ta-e6', 3710, 360, 3580, 3840, 72, true, 2.1),
      lysosome('ta-e7', 4260, 200, 360, 0.5),
      whiteCell('ta-e8', 5150, 430, 5020, 5280, 76, true, 2.05),
      whiteCell('ta-e9', 5740, 670, 5580, 5940, 82, false),
    ],
    gifts: [
      makeGift('ta-g1', 'calcium', 1080, 285),
      makeGift('ta-g2', 'fluoride', 2380, 235),
      makeGift('ta-g3', 'proline', 5770, 325),
    ],
    pearls: [
      ...pearlLine('tap-1', 660, 654, 5, 48),
      ...pearlLine('tap-2', 1860, 375, 5, 58),
      ...pearlLine('tap-3', 3300, 654, 5, 44),
      ...pearlLine('tap-4', 5020, 395, 5, 58),
    ],
    checkpoints: [
      {id: 'ta-cp1', x: 1470, y: 670},
      {id: 'ta-cp2', x: 3050, y: 670},
      {id: 'ta-cp3', x: 4750, y: 670},
    ],
    triggers: [
      {
        id: 'ta-tr1',
        x: 1500,
        y: 500,
        w: 120,
        h: 170,
        text: 'Plein de recoins et de fausses pistes ! Regarde bien en hauteur pour trouver le mini-ADN.',
      },
    ],
  };
}

/* 1-10 · Labyrinthe du palais (15×10 — Cases électriques Z) */
function buildMouthMazePalate(): LevelDef {
  return buildMazeLevel({
    id: 'mouth_maze_palate',
    worldLabel: '1-10',
    index: 10,
    title: 'Labyrinthe du palais',
    subtitle: 'Cases électriques & fausses pistes',
    theme: 'tongue',
    tileSize: 52,
    electricCycle: 2.7,
    grid: [
      '###############',
      '#S.#P......T#.#',
      '##T...#...#...#',
      '#T.#.#....##Z##',
      '#.Z.Z..#..##..#',
      '#ZP.....##D...#',
      '##.P.P.#..P#..#',
      '#.P.##P#P..T.##',
      '#.#Z#.....#..E#',
      '###############',
    ],
    giftKinds: [
      {col: 8, row: 6, kind: 'amylase'},
      {col: 9, row: 2, kind: 'glucose'},
      {col: 5, row: 2, kind: 'lysozyme'},
    ],
    introText: 'Nouveau piège : les dalles électriques (éclairs) ! Attends qu’elles s’éteignent avant de glisser dessus.',
  });
}

/* 1-11 · Puits de la joue (Vertical) */
function buildMouthCheekShaft(): LevelDef {
  return {
    id: 'mouth_cheek_shaft',
    organId: 'mouth',
    worldLabel: '1-11',
    index: 11,
    title: 'Puits de la joue',
    subtitle: 'Ascension verticale & alcôves pièges',
    theme: 'tonsils',
    mode: 'platformer',
    finishKind: 'dna',
    isVertical: true,
    width: 1180,
    height: 2300,
    spawn: {x: 160, y: 2040},
    finishX: 920,
    finishY: 280,
    pitY: 2280,
    signs: [],
    npcs: [],
    platforms: [
      {id: 'cs-floor', x: 0, y: 2100, w: 1180, h: 200, kind: 'cell'},
      {id: 'cs-wl', x: 0, y: 0, w: 56, h: 2300, kind: 'cell'},
      {id: 'cs-wr', x: 1124, y: 0, w: 56, h: 2300, kind: 'cell'},
      // Étages en zigzag + alcôves impasses
      {id: 'cs-b1', x: 240, y: 2074, w: 72, h: 28, kind: 'bounce'},
      {id: 'cs-1', x: 120, y: 1870, w: 340, h: 32, kind: 'membrane'},
      {id: 'cs-2', x: 640, y: 1750, w: 380, h: 34, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 'cs-dead1', x: 840, y: 1580, w: 240, h: 28, kind: 'membrane'},
      {id: 'cs-3', x: 180, y: 1560, w: 360, h: 34, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 'cs-b2', x: 420, y: 1534, w: 72, h: 28, kind: 'bounce'},
      {id: 'cs-4', x: 520, y: 1320, w: 420, h: 32, kind: 'membrane'},
      {id: 'cs-5', x: 120, y: 1140, w: 340, h: 34, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 'cs-dead2', x: 110, y: 950, w: 220, h: 28, kind: 'membrane'},
      {id: 'cs-6', x: 540, y: 960, w: 400, h: 32, kind: 'membrane'},
      {id: 'cs-b3', x: 820, y: 934, w: 72, h: 28, kind: 'bounce'},
      {id: 'cs-7', x: 220, y: 710, w: 400, h: 34, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 'cs-8', x: 680, y: 520, w: 360, h: 32, kind: 'membrane'},
      {id: 'cs-top', x: 180, y: 280, w: 944, h: 36, kind: 'cell'},
    ],
    salivaZones: [{id: 'css-1', x: 260, y: 264, w: 460, h: 18, speedMult: 1.65}],
    electricHazards: [
      elec('cse-1', 460, 1740, 640, 1740, 2.5, 0, 0.42),
      elec('cse-2', 540, 1360, 540, 1560, 2.4, 0.9, 0.44),
      elec('cse-3', 340, 960, 540, 960, 2.4, 0.3, 0.44),
      elec('cse-4', 640, 560, 640, 740, 2.2, 1.1, 0.45),
      elec('cse-5', 560, 110, 560, 278, 2.2, 0.4, 0.45),
    ],
    malusItems: [
      malus('csm-1', 'air_drain', 740, 1695),
      malus('csm-2', 'reverse', 710, 1265),
      malus('csm-3', 'slow', 410, 655),
    ],
    dnaShards: [{id: 'cs-dna-1', x: 205, y: 895, collected: false}],
    currents: [],
    enemies: [
      whiteCell('cs-e1', 790, 1750, 660, 960, 68, true, 2.2),
      lymphocyte('cs-e2', 320, 1560, 200, 480, 64),
      whiteCell('cs-e3', 700, 1320, 540, 900, 72, false),
      whiteCell('cs-e4', 730, 960, 560, 900, 74, true, 2.15),
      microbe('cs-e5', 380, 710, 240, 580, 48),
      whiteCell('cs-e6', 840, 520, 700, 990, 70, true, 2.1),
    ],
    gifts: [
      makeGift('cs-g1', 'oxygen', 950, 1525),
      makeGift('cs-g2', 'atp', 260, 1085),
      makeGift('cs-g3', 'vitamin_c', 820, 465),
    ],
    pearls: [
      ...pearlColumn('csp-1', 276, 1890, 4, 44),
      ...pearlLine('csp-2', 560, 1285, 5, 68),
      ...pearlLine('csp-3', 580, 925, 5, 66),
      ...pearlLine('csp-4', 280, 238, 6, 68),
    ],
    checkpoints: [
      {id: 'cs-cp1', x: 640, y: 1320},
      {id: 'cs-cp2', x: 640, y: 960},
    ],
    triggers: [
      {
        id: 'cs-tr1',
        x: 120,
        y: 1940,
        w: 220,
        h: 160,
        text: 'Grimpe tout en haut du puits ! Utilise les murs collants, les ressorts et ta flottaison.',
      },
    ],
  };
}

/* 1-12 · Contre-courants */
function buildMouthCurrents(): LevelDef {
  return {
    id: 'mouth_currents',
    organId: 'mouth',
    worldLabel: '1-12',
    index: 12,
    title: 'Contre-courants',
    subtitle: 'Salive turbo & bulles crevées',
    theme: 'tongue',
    mode: 'platformer',
    finishKind: 'dna',
    width: 6520,
    height: 920,
    spawn: {x: 110, y: 550},
    finishX: 6260,
    finishY: 610,
    pitY: 910,
    signs: [],
    npcs: [],
    platforms: [
      {id: 'cu-s1', x: 0, y: 610, w: 1460, h: 300, kind: 'cell'},
      {id: 'cu-m1', x: 860, y: 390, w: 320, h: 30, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 'cu-s2', x: 1620, y: 610, w: 1440, h: 300, kind: 'cell'},
      {id: 'cu-b1', x: 1760, y: 584, w: 72, h: 28, kind: 'bounce'},
      {id: 'cu-m2', x: 1960, y: 340, w: 360, h: 30, kind: 'membrane'},
      {id: 'cu-dead1', x: 2420, y: 245, w: 240, h: 28, kind: 'membrane'},
      {id: 'cu-s3', x: 3220, y: 610, w: 1520, h: 300, kind: 'cell'},
      {id: 'cu-t1', x: 3560, y: 468, w: 260, h: 112, kind: 'tunnel'},
      {id: 'cu-m3', x: 3880, y: 355, w: 320, h: 32, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 'cu-s4', x: 4920, y: 610, w: 1600, h: 300, kind: 'cell'},
      {id: 'cu-m4', x: 5200, y: 390, w: 280, h: 30, kind: 'membrane'},
      {id: 'cu-b2', x: 5620, y: 584, w: 72, h: 28, kind: 'bounce'},
      {id: 'cu-m5', x: 5760, y: 340, w: 240, h: 30, kind: 'membrane'},
    ],
    salivaZones: [
      {id: 'cus-1', x: 460, y: 594, w: 840, h: 18, speedMult: 1.72},
      {id: 'cus-2', x: 3280, y: 594, w: 1080, h: 18, speedMult: 1.75},
      {id: 'cus-3', x: 5000, y: 594, w: 580, h: 18, speedMult: 1.72},
    ],
    movingTeeth: [
      tooth('cut-1', 2160, 'down', 180, 390, 2.5, 0),
      tooth('cut-2', 4180, 'down', 180, 390, 2.4, 0.8),
      tooth('cut-3', 5480, 'down', 180, 390, 2.35, 1.2),
    ],
    electricHazards: [
      elec('cue-1', 1020, 440, 1020, 608, 2.5, 0, 0.42),
      elec('cue-2', 2680, 340, 2680, 608, 2.4, 0.6, 0.44),
      elec('cue-3', 3980, 405, 3980, 608, 2.3, 1.1, 0.45),
      elec('cue-4', 5340, 430, 5340, 608, 2.2, 0.3, 0.46),
      elec('cue-5', 5900, 385, 5900, 608, 2.1, 1.2, 0.46),
    ],
    malusItems: [
      malus('cum-1', 'air_drain', 1540, 495),
      malus('cum-2', 'air_drain', 3140, 485),
      malus('cum-3', 'reverse', 4020, 305),
      malus('cum-4', 'air_drain', 4840, 480),
    ],
    dnaShards: [{id: 'cu-dna-1', x: 2540, y: 192, collected: false}],
    currents: [
      {id: 'cu-c1', x: 640, y: 430, w: 600, h: 180, forceX: -250},
      {id: 'cu-c2', x: 2240, y: 420, w: 560, h: 190, forceX: -270},
      {id: 'cu-c3', x: 3560, y: 430, w: 700, h: 180, forceX: -260},
      {id: 'cu-c4', x: 5160, y: 430, w: 620, h: 180, forceX: -280},
    ],
    enemies: [
      microbe('cu-e1', 760, 610, 620, 960, 48),
      whiteCell('cu-e2', 2060, 610, 1920, 2140, 74, true, 2.15),
      lymphocyte('cu-e3', 2740, 610, 2500, 2960, 74),
      whiteCell('cu-e4', 3680, 610, 3570, 3810, 78, false),
      whiteCell('cu-e5', 4020, 355, 3900, 4160, 70, true, 2.05),
      lysosome('cu-e6', 5060, 170, 350, 0.5),
      whiteCell('cu-e7', 5860, 610, 5690, 6080, 84, true, 1.95),
    ],
    gifts: [
      makeGift('cu-g1', 'water', 1020, 335),
      makeGift('cu-g2', 'proline', 2140, 285),
      makeGift('cu-g3', 'lingual_lipase', 5880, 285),
    ],
    pearls: [
      ...pearlLine('cup-1', 880, 355, 5, 62),
      ...pearlLine('cup-2', 1990, 305, 5, 66),
      ...pearlLine('cup-3', 3910, 315, 5, 62),
      ...pearlLine('cup-4', 5780, 305, 4, 58),
    ],
    checkpoints: [
      {id: 'cu-cp1', x: 1680, y: 610},
      {id: 'cu-cp2', x: 3270, y: 610},
      {id: 'cu-cp3', x: 4970, y: 610},
    ],
    triggers: [
      {
        id: 'cu-tr1',
        x: 1320,
        y: 440,
        w: 140,
        h: 170,
        text: "Gare aux bulles bleues barrées : elles crèvent ta réserve d’air au-dessus du vide !",
      },
    ],
  };
}

/* 1-13 · Double mâchoire */
function buildMouthSplitJaws(): LevelDef {
  return {
    id: 'mouth_split_jaws',
    organId: 'mouth',
    worldLabel: '1-13',
    index: 13,
    title: 'Double mâchoire',
    subtitle: 'Voie haute élec vs tunnel de dents',
    theme: 'teeth',
    mode: 'platformer',
    finishKind: 'dna',
    width: 6620,
    height: 940,
    spawn: {x: 110, y: 570},
    finishX: 6360,
    finishY: 630,
    pitY: 930,
    signs: [],
    npcs: [],
    platforms: [
      {id: 'sj-s1', x: 0, y: 630, w: 1280, h: 310, kind: 'cell'},
      {id: 'sj-b1', x: 760, y: 604, w: 72, h: 28, kind: 'bounce'},
      // Séparation haute / basse 1
      {id: 'sj-s2', x: 1420, y: 630, w: 1660, h: 310, kind: 'cell'},
      {id: 'sj-div1', x: 1640, y: 390, w: 1160, h: 48, kind: 'tunnel'},
      {id: 'sj-dead1', x: 2480, y: 215, w: 220, h: 28, kind: 'membrane'},
      // Séparation haute / basse 2
      {id: 'sj-s3', x: 3220, y: 630, w: 1700, h: 310, kind: 'cell'},
      {id: 'sj-div2', x: 3460, y: 390, w: 1220, h: 48, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 'sj-b2', x: 3320, y: 604, w: 72, h: 28, kind: 'bounce'},
      // Zone finale
      {id: 'sj-s4', x: 5080, y: 630, w: 1540, h: 310, kind: 'cell'},
      {id: 'sj-p1', x: 5420, y: 400, w: 300, h: 30, kind: 'membrane'},
      {id: 'sj-p2', x: 5860, y: 340, w: 260, h: 30, kind: 'membrane'},
    ],
    salivaZones: [
      {id: 'sjs-1', x: 1700, y: 614, w: 1040, h: 18, speedMult: 1.68},
      {id: 'sjs-2', x: 3520, y: 614, w: 1080, h: 18, speedMult: 1.7},
      {id: 'sjs-3', x: 5160, y: 614, w: 780, h: 18, speedMult: 1.68},
    ],
    movingTeeth: [
      tooth('sjt-1', 1860, 'down', 438, 438, 2.4, 0, 82, 192),
      tooth('sjt-2', 2260, 'down', 438, 438, 2.4, 1.2, 82, 192),
      tooth('sjt-3', 3740, 'down', 438, 438, 2.25, 0.3, 82, 192),
      tooth('sjt-4', 4160, 'down', 438, 438, 2.25, 1.4, 82, 192),
      tooth('sjt-5', 5620, 'down', 200, 410, 2.25, 0.4),
    ],
    electricHazards: [
      elec('sje-1', 1880, 170, 1880, 386, 2.3, 0, 0.45),
      elec('sje-2', 2200, 170, 2200, 386, 2.3, 1.1, 0.45),
      elec('sje-3', 2600, 170, 2600, 386, 2.3, 0.5, 0.45),
      elec('sje-4', 3700, 180, 3700, 386, 2.2, 0.2, 0.45),
      elec('sje-5', 4060, 180, 4060, 386, 2.2, 1.2, 0.45),
      elec('sje-6', 4420, 180, 4420, 386, 2.2, 0.7, 0.45),
      elec('sje-7', 5540, 440, 5540, 628, 2.1, 0.1, 0.46),
      elec('sje-8', 5980, 390, 5980, 628, 2.1, 1.1, 0.46),
    ],
    malusItems: [
      malus('sjm-1', 'slow', 2040, 575),
      malus('sjm-2', 'reverse', 2360, 330),
      malus('sjm-3', 'slow', 3880, 575),
      malus('sjm-4', 'reverse', 4260, 330),
      malus('sjm-5', 'air_drain', 5740, 285),
    ],
    dnaShards: [{id: 'sj-dna-1', x: 2590, y: 162, collected: false}],
    currents: [],
    enemies: [
      whiteCell('sj-e1', 2040, 390, 1740, 2180, 74, true, 2.1),
      microbe('sj-e2', 2060, 630, 1960, 2240, 52),
      whiteCell('sj-e3', 2460, 630, 2360, 2720, 78, false),
      whiteCell('sj-e4', 3920, 390, 3560, 4300, 78, true, 2.0),
      lymphocyte('sj-e5', 3940, 630, 3840, 4120, 74),
      whiteCell('sj-e6', 5560, 400, 5430, 5690, 72, true, 2.0),
      whiteCell('sj-e7', 6040, 630, 5880, 6220, 86, true, 1.95),
    ],
    gifts: [
      makeGift('sj-g1', 'calcium', 2050, 330),
      makeGift('sj-g2', 'antibody', 3980, 330),
      makeGift('sj-g3', 'glucose', 5990, 285),
    ],
    pearls: [
      ...pearlLine('sjp-1', 1760, 350, 6, 95),
      ...pearlLine('sjp-2', 3560, 350, 6, 95),
      ...pearlLine('sjp-3', 5450, 365, 5, 58),
    ],
    checkpoints: [
      {id: 'sj-cp1', x: 1480, y: 630},
      {id: 'sj-cp2', x: 3270, y: 630},
      {id: 'sj-cp3', x: 5130, y: 630},
    ],
    triggers: [
      {
        id: 'sj-tr1',
        x: 1520,
        y: 460,
        w: 110,
        h: 170,
        text: 'Voie haute électrifiée ou tunnel de dents en bas ! Choisis bien ton rythme.',
      },
    ],
  };
}

/* 1-14 · Sprint électrique (Autoscroll rapide) */
function buildMouthElectricRush(): LevelDef {
  const W = 7800;
  return {
    id: 'mouth_electric_rush',
    organId: 'mouth',
    worldLabel: '1-14',
    index: 14,
    title: 'Sprint électrique',
    subtitle: 'Courant rapide & arcs en série',
    theme: 'tonsils',
    mode: 'autoscroll',
    scrollSpeed: 238,
    finishKind: 'dna',
    width: W,
    height: 760,
    spawn: {x: 140, y: 360},
    finishX: 7540,
    finishY: 420,
    pitY: 960,
    signs: [],
    npcs: [],
    platforms: [
      {id: 'er-ceil', x: 0, y: 0, w: W, h: 48, kind: 'cell'},
      {id: 'er-floor', x: 0, y: 712, w: W, h: 48, kind: 'cell'},
      {id: 'er-1', x: 960, y: 48, w: 110, h: 260, kind: 'cell'},
      {id: 'er-2', x: 1540, y: 452, w: 110, h: 260, kind: 'cell'},
      {id: 'er-3', x: 2140, y: 300, w: 280, h: 50, kind: 'tunnel'},
      {id: 'er-4', x: 2920, y: 48, w: 120, h: 220, kind: 'cell'},
      {id: 'er-5', x: 2920, y: 492, w: 120, h: 220, kind: 'cell'},
      {id: 'er-6', x: 3760, y: 320, w: 300, h: 48, kind: 'mucus', stickyEdges: ['top', 'bottom']},
      {id: 'er-7', x: 4620, y: 48, w: 120, h: 255, kind: 'cell'},
      {id: 'er-8', x: 5220, y: 455, w: 120, h: 257, kind: 'cell'},
      {id: 'er-9', x: 5880, y: 260, w: 260, h: 46, kind: 'membrane'},
      {id: 'er-10', x: 6620, y: 430, w: 240, h: 46, kind: 'membrane'},
    ],
    movingTeeth: [
      tooth('ert-1', 3360, 'down', 48, 225, 2.15, 0, 92, 240),
      tooth('ert-2', 3360, 'up', 472, 295, 2.15, 0, 92, 240),
      tooth('ert-3', 5540, 'down', 48, 225, 2.05, 0.8, 92, 240),
      tooth('ert-4', 6360, 'up', 462, 285, 2.05, 0.3, 92, 240),
    ],
    electricHazards: [
      elec('ere-1', 1260, 60, 1260, 420, 2.1, 0, 0.44),
      elec('ere-2', 1840, 320, 1840, 700, 2.1, 0.9, 0.44),
      elec('ere-3', 2600, 70, 2600, 440, 2.05, 0.4, 0.44),
      elec('ere-4', 4180, 60, 4180, 400, 2.0, 0.1, 0.45),
      elec('ere-5', 4420, 340, 4420, 700, 2.0, 1.0, 0.45),
      elec('ere-6', 4940, 70, 4940, 430, 2.0, 0.3, 0.45),
      elec('ere-7', 6180, 70, 6180, 440, 1.95, 0.6, 0.46),
      elec('ere-8', 7060, 280, 7060, 700, 1.95, 1.3, 0.46),
    ],
    malusItems: [
      malus('erm-1', 'reverse', 1680, 260),
      malus('erm-2', 'air_drain', 2300, 210),
      malus('erm-3', 'reverse', 3920, 225),
      malus('erm-4', 'slow', 5380, 300),
      malus('erm-5', 'reverse', 6740, 350),
    ],
    dnaShards: [{id: 'er-dna-1', x: 3910, y: 155, collected: false}],
    currents: [],
    enemies: [
      floatingMicrobe('er-e1', 740, 340, 640, 900, 60),
      floatingWhiteCell('er-e2', 1380, 240, 1280, 1480, 78, true, 2.05),
      floatingWhiteCell('er-e3', 2280, 520, 2140, 2420, 82, true, 2.0),
      lysosome('er-e4', 3160, 76, 390, 0.45),
      floatingWhiteCell('er-e5', 3900, 520, 3780, 4040, 86, true, 1.95),
      floatingWhiteCell('er-e6', 5060, 240, 4960, 5180, 86, true, 1.95),
      lysosome('er-e7', 5720, 76, 390, 0.45),
      floatingWhiteCell('er-e8', 6740, 230, 6620, 6860, 88, true, 1.9),
      floatingMicrobe('er-e9', 7280, 380, 7180, 7380, 62),
    ],
    gifts: [
      makeGift('er-g1', 'atp', 2280, 220),
      makeGift('er-g2', 'oxygen', 4680, 540),
      makeGift('er-g3', 'lysozyme', 6010, 180),
    ],
    pearls: [
      ...pearlLine('erp-1', 560, 360, 5, 62, 60),
      ...pearlLine('erp-2', 2160, 195, 5, 60),
      ...pearlLine('erp-3', 3780, 240, 5, 68),
      ...pearlLine('erp-4', 5900, 190, 5, 60),
      ...pearlLine('erp-5', 6640, 530, 5, 60),
    ],
    checkpoints: [{id: 'er-cp1', x: 3560, y: 360}],
    triggers: [
      {
        id: 'er-tr1',
        x: 200,
        y: 80,
        w: 140,
        h: 580,
        text: 'Haute tension ! Ce couloir va très vite : enchaîne les Jets d’air entre deux arcs électriques !',
      },
    ],
  };
}

/* 1-15 · Labyrinthe molaire (16×11 — Stop pads + Z) */
function buildMouthMazeMolar(): LevelDef {
  return buildMazeLevel({
    id: 'mouth_maze_molar',
    worldLabel: '1-15',
    index: 15,
    title: 'Labyrinthe molaire',
    subtitle: 'Plaques collantes & nerfs actifs',
    theme: 'teeth',
    tileSize: 48,
    electricCycle: 2.5,
    grid: [
      '################',
      '#S.###ZP..##..M#',
      '##...Z#.......##',
      '#..T#P#..#.T.TP#',
      '##..#...#..#P..#',
      '#...#..#TP#.##.#',
      '#....#..T..P####',
      '#.#...P..#Z.Z..#',
      '##...###P...Z..#',
      '#.##..MD#P..Z.E#',
      '################',
    ],
    giftKinds: [
      {col: 3, row: 5, kind: 'fluoride'},
      {col: 13, row: 7, kind: 'calcium'},
      {col: 1, row: 7, kind: 'proline'},
    ],
    introText: 'Les plaques ambre STOP t’arrêtent net pour choisir un virage — attention aux orbes malus !',
  });
}

/* 1-16 · Galerie amère */
function buildMouthBitterHall(): LevelDef {
  return {
    id: 'mouth_bitter_hall',
    organId: 'mouth',
    worldLabel: '1-16',
    index: 16,
    title: 'Galerie amère',
    subtitle: 'Commandes inversées & impasses',
    theme: 'tonsils',
    mode: 'platformer',
    finishKind: 'dna',
    width: 6820,
    height: 940,
    spawn: {x: 110, y: 570},
    finishX: 6560,
    finishY: 630,
    pitY: 930,
    signs: [],
    npcs: [],
    platforms: [
      {id: 'bh-s1', x: 0, y: 630, w: 1320, h: 310, kind: 'cell'},
      {id: 'bh-dead1', x: 760, y: 310, w: 300, h: 30, kind: 'membrane'},
      {id: 'bh-w1', x: 1030, y: 170, w: 36, h: 170, kind: 'cell'},
      {id: 'bh-s2', x: 1480, y: 630, w: 1580, h: 310, kind: 'cell'},
      {id: 'bh-t1', x: 1740, y: 488, w: 260, h: 112, kind: 'tunnel'},
      {id: 'bh-p1', x: 2120, y: 375, w: 340, h: 32, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 'bh-dead2', x: 2560, y: 240, w: 260, h: 28, kind: 'membrane'},
      {id: 'bh-s3', x: 3220, y: 630, w: 1660, h: 310, kind: 'cell'},
      {id: 'bh-b1', x: 3340, y: 604, w: 72, h: 28, kind: 'bounce'},
      {id: 'bh-p2', x: 3480, y: 360, w: 360, h: 32, kind: 'membrane'},
      {id: 'bh-p3', x: 4000, y: 300, w: 340, h: 32, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 'bh-dead3', x: 4460, y: 480, w: 260, h: 40, kind: 'tunnel'},
      {id: 'bh-s4', x: 5040, y: 630, w: 1780, h: 310, kind: 'cell'},
      {id: 'bh-p4', x: 5340, y: 380, w: 320, h: 30, kind: 'membrane'},
      {id: 'bh-b2', x: 5820, y: 604, w: 72, h: 28, kind: 'bounce'},
      {id: 'bh-p5', x: 5980, y: 340, w: 280, h: 30, kind: 'membrane'},
    ],
    salivaZones: [
      {id: 'bhs-1', x: 380, y: 614, w: 580, h: 18, speedMult: 1.65},
      {id: 'bhs-2', x: 3560, y: 614, w: 780, h: 18, speedMult: 1.72},
      {id: 'bhs-3', x: 5140, y: 614, w: 620, h: 18, speedMult: 1.72},
    ],
    movingTeeth: [
      tooth('bht-1', 2380, 'down', 190, 410, 2.35, 0),
      tooth('bht-2', 4180, 'down', 190, 410, 2.25, 0.9),
      tooth('bht-3', 5660, 'down', 190, 410, 2.2, 0.4),
    ],
    electricHazards: [
      elec('bhe-1', 2040, 410, 2040, 628, 2.2, 0, 0.45),
      elec('bhe-2', 2740, 320, 2740, 628, 2.2, 1.0, 0.45),
      elec('bhe-3', 3880, 390, 3880, 628, 2.15, 0.3, 0.46),
      elec('bhe-4', 4420, 260, 4420, 628, 2.15, 1.2, 0.46),
      elec('bhe-5', 5500, 420, 5500, 628, 2.05, 0.2, 0.46),
      elec('bhe-6', 6140, 385, 6140, 628, 2.05, 1.1, 0.46),
    ],
    malusItems: [
      malus('bhm-1', 'reverse', 1120, 575),
      malus('bhm-2', 'reverse', 2280, 325),
      malus('bhm-3', 'reverse', 3660, 310),
      malus('bhm-4', 'slow', 4160, 250),
      malus('bhm-5', 'reverse', 5480, 330),
      malus('bhm-6', 'air_drain', 6080, 290),
    ],
    dnaShards: [{id: 'bh-dna-1', x: 2690, y: 185, collected: false}],
    currents: [],
    enemies: [
      whiteCell('bh-e1', 1840, 630, 1750, 1980, 76, true, 2.05),
      lymphocyte('bh-e2', 2520, 630, 2320, 2720, 76),
      whiteCell('bh-e3', 3660, 630, 3460, 3840, 80, true, 2.0),
      lysosome('bh-e4', 4020, 160, 350, 0.5),
      whiteCell('bh-e5', 4200, 300, 4020, 4320, 74, true, 1.95),
      whiteCell('bh-e6', 5480, 630, 5200, 5720, 82, true, 1.95),
      whiteCell('bh-e7', 6180, 630, 5980, 6420, 86, true, 1.9),
    ],
    gifts: [
      makeGift('bh-g1', 'amylase', 910, 255),
      makeGift('bh-g2', 'vitamin_c', 2280, 325),
      makeGift('bh-g3', 'antibody', 6120, 285),
    ],
    pearls: [
      ...pearlLine('bhp-1', 790, 275, 4, 52),
      ...pearlLine('bhp-2', 2140, 335, 5, 62),
      ...pearlLine('bhp-3', 3510, 320, 5, 66),
      ...pearlLine('bhp-4', 6010, 305, 4, 62),
    ],
    checkpoints: [
      {id: 'bh-cp1', x: 1530, y: 630},
      {id: 'bh-cp2', x: 3270, y: 630},
      {id: 'bh-cp3', x: 5090, y: 630},
    ],
    triggers: [
      {
        id: 'bh-tr1',
        x: 1000,
        y: 470,
        w: 140,
        h: 160,
        text: 'Tout est amer ici : évite les orbes violettes si tu veux garder le contrôle !',
      },
    ],
  };
}

/* 1-17 · Gouffre de la luette */
function buildMouthUvula(): LevelDef {
  return {
    id: 'mouth_uvula',
    organId: 'mouth',
    worldLabel: '1-17',
    index: 17,
    title: 'Gouffre de la luette',
    subtitle: 'Piliers suspendus & rideaux d’élec',
    theme: 'tonsils',
    mode: 'platformer',
    finishKind: 'dna',
    width: 7020,
    height: 980,
    spawn: {x: 110, y: 540},
    finishX: 6760,
    finishY: 600,
    pitY: 970,
    signs: [],
    npcs: [],
    platforms: [
      {id: 'uv-s1', x: 0, y: 600, w: 920, h: 380, kind: 'cell'},
      // Piliers de la luette au-dessus du vide
      {id: 'uv-p1', x: 1080, y: 560, w: 220, h: 420, kind: 'cell'},
      {id: 'uv-p2', x: 1480, y: 490, w: 210, h: 490, kind: 'cell'},
      {id: 'uv-dead1', x: 1620, y: 245, w: 210, h: 28, kind: 'membrane'},
      {id: 'uv-p3', x: 1890, y: 560, w: 240, h: 420, kind: 'cell'},
      {id: 'uv-b1', x: 1970, y: 534, w: 72, h: 28, kind: 'bounce'},
      {id: 'uv-p4', x: 2340, y: 430, w: 260, h: 34, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 'uv-p5', x: 2800, y: 540, w: 460, h: 440, kind: 'cell'},
      // Deuxième traversée avec courants & rideaux électriques
      {id: 'uv-p6', x: 3480, y: 560, w: 240, h: 420, kind: 'cell'},
      {id: 'uv-p7', x: 3920, y: 470, w: 260, h: 34, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 'uv-p8', x: 4380, y: 560, w: 260, h: 420, kind: 'cell'},
      {id: 'uv-b2', x: 4480, y: 534, w: 72, h: 28, kind: 'bounce'},
      {id: 'uv-p9', x: 4840, y: 390, w: 280, h: 32, kind: 'membrane'},
      {id: 'uv-p10', x: 5320, y: 560, w: 460, h: 420, kind: 'cell'},
      // Derniers piliers avant le noyau
      {id: 'uv-p11', x: 5980, y: 500, w: 260, h: 480, kind: 'cell'},
      {id: 'uv-end', x: 6420, y: 600, w: 600, h: 380, kind: 'cell'},
    ],
    salivaZones: [
      {id: 'uvs-1', x: 420, y: 584, w: 420, h: 18, speedMult: 1.65},
      {id: 'uvs-2', x: 2860, y: 524, w: 340, h: 18, speedMult: 1.65},
      {id: 'uvs-3', x: 5380, y: 544, w: 340, h: 18, speedMult: 1.68},
    ],
    movingTeeth: [
      tooth('uvt-1', 1940, 'down', 180, 360, 2.35, 0),
      tooth('uvt-2', 4420, 'down', 180, 360, 2.2, 0.8),
      tooth('uvt-3', 6060, 'down', 160, 300, 2.15, 0.4),
    ],
    electricHazards: [
      elec('uve-1', 1390, 240, 1390, 590, 2.2, 0, 0.44),
      elec('uve-2', 2220, 200, 2220, 540, 2.2, 0.9, 0.44),
      elec('uve-3', 2690, 220, 2690, 560, 2.15, 0.4, 0.45),
      elec('uve-4', 3820, 240, 3820, 580, 2.15, 1.1, 0.45),
      elec('uve-5', 4280, 200, 4280, 560, 2.1, 0.2, 0.46),
      elec('uve-6', 5220, 210, 5220, 560, 2.1, 1.0, 0.46),
      elec('uve-7', 5880, 220, 5880, 560, 2.0, 0.5, 0.46),
      elec('uve-8', 6320, 220, 6320, 580, 2.0, 1.2, 0.46),
    ],
    malusItems: [
      malus('uvm-1', 'air_drain', 1200, 495),
      malus('uvm-2', 'air_drain', 3600, 495),
      malus('uvm-3', 'reverse', 4980, 340),
      malus('uvm-4', 'air_drain', 6100, 435),
    ],
    dnaShards: [{id: 'uv-dna-1', x: 1725, y: 192, collected: false}],
    currents: [
      {id: 'uv-c1', x: 2260, y: 260, w: 460, h: 160, forceX: -220},
      {id: 'uv-c2', x: 4720, y: 240, w: 500, h: 150, forceX: -230},
    ],
    enemies: [
      whiteCell('uv-e1', 1580, 490, 1490, 1670, 68, true, 2.1),
      whiteCell('uv-e2', 2980, 540, 2820, 3200, 76, true, 2.05),
      lymphocyte('uv-e3', 4040, 470, 3940, 4160, 70),
      whiteCell('uv-e4', 4980, 390, 4860, 5100, 74, true, 2.0),
      whiteCell('uv-e5', 5540, 560, 5340, 5740, 82, true, 1.95),
      whiteCell('uv-e6', 6560, 600, 6440, 6660, 74, false),
    ],
    gifts: [
      makeGift('uv-g1', 'oxygen', 1585, 435),
      makeGift('uv-g2', 'water', 2470, 375),
      makeGift('uv-g3', 'atp', 4980, 335),
    ],
    pearls: [
      ...pearlLine('uvp-1', 1110, 520, 4, 48),
      ...pearlLine('uvp-2', 2360, 390, 5, 52),
      ...pearlLine('uvp-3', 3940, 430, 5, 52),
      ...pearlLine('uvp-4', 4860, 350, 5, 56),
    ],
    checkpoints: [
      {id: 'uv-cp1', x: 2890, y: 540},
      {id: 'uv-cp2', x: 5410, y: 560},
    ],
    triggers: [
      {
        id: 'uv-tr1',
        x: 820,
        y: 420,
        w: 140,
        h: 180,
        text: 'Le gouffre de la luette ! Dose bien ta flottaison entre les piliers et évite les bulles crevées !',
      },
    ],
  };
}

/* 1-18 · Labyrinthe des amygdales (18×12 — Expert) */
function buildMouthMazeAbyss(): LevelDef {
  return buildMazeLevel({
    id: 'mouth_maze_abyss',
    worldLabel: '1-18',
    index: 18,
    title: 'Labyrinthe des amygdales',
    subtitle: 'Défi expert : stop, élec & malus',
    theme: 'tonsils',
    tileSize: 44,
    electricCycle: 2.35,
    malusCycle: ['reverse', 'slow'],
    grid: [
      '##################',
      '#S..T##..#.....###',
      '#..#..#...##.##ZM#',
      '##..#ZZ###..#.#..#',
      '##..##...#.Z.#..M#',
      '#.##....T....P.P.#',
      '#..P...#T..ZPD..Z#',
      '#...P#.T##..M..P.#',
      '#.TP.....Z#.#....#',
      '#....#.#..TP#.#Z##',
      '#..P.....#.P.##.E#',
      '##################',
    ],
    giftKinds: [
      {col: 11, row: 8, kind: 'antibody'},
      {col: 16, row: 8, kind: 'lysozyme'},
      {col: 9, row: 6, kind: 'proline'},
    ],
    introText: 'Labyrinthe expert des amygdales ! Combine plaques STOP, timing électrique et fausses pistes pour atteindre l’ADN.',
  });
}

/* 1-19 · Citadelle buccale (Grand final de La Bouche) */
function buildMouthCitadel(): LevelDef {
  return {
    id: 'mouth_citadel',
    organId: 'mouth',
    worldLabel: '1-19',
    index: 19,
    title: 'Citadelle buccale',
    subtitle: 'Grand final de La Bouche',
    theme: 'tonsils',
    mode: 'platformer',
    finishKind: 'dna',
    width: 7620,
    height: 960,
    spawn: {x: 110, y: 590},
    finishX: 7340,
    finishY: 650,
    pitY: 950,
    signs: [],
    npcs: [],
    platforms: [
      // Bastion 1 : Entrée électrifiée
      {id: 'ci-s1', x: 0, y: 650, w: 1460, h: 310, kind: 'cell'},
      {id: 'ci-b1', x: 640, y: 624, w: 72, h: 28, kind: 'bounce'},
      {id: 'ci-dead1', x: 780, y: 310, w: 320, h: 30, kind: 'membrane'},
      {id: 'ci-w1', x: 1070, y: 170, w: 36, h: 170, kind: 'cell'},
      // Bastion 2 : Double corridor + dents + courants
      {id: 'ci-s2', x: 1620, y: 650, w: 1720, h: 310, kind: 'cell'},
      {id: 'ci-div1', x: 1840, y: 400, w: 1220, h: 48, kind: 'tunnel'},
      {id: 'ci-p1', x: 2220, y: 215, w: 260, h: 28, kind: 'membrane'},
      // Bastion 3 : Arène des nerfs & malus
      {id: 'ci-s3', x: 3500, y: 650, w: 1760, h: 310, kind: 'cell'},
      {id: 'ci-b2', x: 3660, y: 624, w: 72, h: 28, kind: 'bounce'},
      {id: 'ci-p2', x: 3800, y: 370, w: 340, h: 32, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 'ci-p3', x: 4320, y: 310, w: 320, h: 32, kind: 'membrane'},
      {id: 'ci-t1', x: 4540, y: 508, w: 280, h: 112, kind: 'tunnel'},
      {id: 'ci-dead2', x: 4880, y: 440, w: 240, h: 32, kind: 'membrane'},
      // Bastion 4 : Dernière ligne droite vers le noyau royal
      {id: 'ci-s4', x: 5440, y: 650, w: 2180, h: 310, kind: 'cell'},
      {id: 'ci-b3', x: 5620, y: 624, w: 72, h: 28, kind: 'bounce'},
      {id: 'ci-p4', x: 5780, y: 390, w: 300, h: 32, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 'ci-p5', x: 6240, y: 340, w: 300, h: 30, kind: 'membrane'},
      {id: 'ci-t2', x: 6680, y: 508, w: 240, h: 112, kind: 'tunnel'},
    ],
    salivaZones: [
      {id: 'cis-1', x: 420, y: 634, w: 800, h: 18, speedMult: 1.7},
      {id: 'cis-2', x: 1900, y: 634, w: 1100, h: 18, speedMult: 1.74},
      {id: 'cis-3', x: 3920, y: 634, w: 620, h: 18, speedMult: 1.72},
      {id: 'cis-4', x: 5780, y: 634, w: 880, h: 18, speedMult: 1.75},
    ],
    movingTeeth: [
      tooth('cit-1', 2060, 'down', 448, 448, 2.25, 0, 82, 202),
      tooth('cit-2', 2520, 'down', 448, 448, 2.25, 1.1, 82, 202),
      tooth('cit-3', 4240, 'down', 190, 420, 2.2, 0.3),
      tooth('cit-4', 6060, 'down', 190, 420, 2.1, 0.9),
      tooth('cit-5', 6580, 'down', 190, 420, 2.1, 1.9),
    ],
    electricHazards: [
      elec('cie-1', 960, 390, 960, 648, 2.2, 0, 0.45),
      elec('cie-2', 1240, 340, 1240, 648, 2.2, 1.0, 0.45),
      elec('cie-3', 2080, 190, 2080, 398, 2.15, 0.2, 0.45),
      elec('cie-4', 2680, 190, 2680, 398, 2.15, 1.1, 0.45),
      elec('cie-5', 3960, 405, 3960, 648, 2.1, 0.4, 0.46),
      elec('cie-6', 4460, 345, 4460, 505, 2.1, 1.3, 0.46),
      elec('cie-7', 5920, 425, 5920, 648, 2.0, 0.1, 0.46),
      elec('cie-8', 6400, 375, 6400, 648, 2.0, 1.0, 0.46),
      elec('cie-9', 6980, 300, 6980, 648, 1.95, 0.5, 0.46),
    ],
    malusItems: [
      malus('cim-1', 'slow', 1080, 595),
      malus('cim-2', 'reverse', 2380, 350),
      malus('cim-3', 'air_drain', 3420, 500),
      malus('cim-4', 'reverse', 4020, 320),
      malus('cim-5', 'slow', 5340, 510),
      malus('cim-6', 'reverse', 6360, 290),
    ],
    dnaShards: [
      {id: 'ci-dna-1', x: 930, y: 255, collected: false},
      {id: 'ci-dna-2', x: 2350, y: 162, collected: false},
    ],
    currents: [
      {id: 'ci-c1', x: 1920, y: 450, w: 680, h: 190, forceX: -240},
      {id: 'ci-c2', x: 5840, y: 450, w: 720, h: 190, forceX: -250},
    ],
    enemies: [
      whiteCell('ci-e1', 1120, 650, 980, 1320, 78, true, 2.05),
      whiteCell('ci-e2', 2260, 400, 1920, 2600, 80, true, 2.0),
      lymphocyte('ci-e3', 2740, 650, 2600, 2960, 78),
      whiteCell('ci-e4', 3940, 370, 3820, 4120, 76, true, 1.95),
      lysosome('ci-e5', 4320, 160, 360, 0.45),
      whiteCell('ci-e6', 4660, 650, 4560, 4800, 80, true, 1.95),
      whiteCell('ci-e7', 5920, 390, 5800, 6060, 80, true, 1.9),
      lysosome('ci-e8', 6360, 160, 360, 0.45),
      whiteCell('ci-e9', 6820, 650, 6700, 6920, 84, true, 1.9),
      whiteCell('ci-e10', 7120, 650, 7020, 7220, 78, true, 1.85),
    ],
    gifts: [
      makeGift('ci-g1', 'antibody', 2350, 345),
      makeGift('ci-g2', 'vitamin_c', 4480, 255),
      makeGift('ci-g3', 'oxygen', 6390, 285),
    ],
    pearls: [
      ...pearlLine('cip-1', 820, 275, 4, 56),
      ...pearlLine('cip-2', 2000, 360, 6, 90),
      ...pearlLine('cip-3', 3840, 330, 5, 62),
      ...pearlLine('cip-4', 5800, 350, 5, 62),
      ...pearlLine('cip-5', 7040, 560, 4, 48),
    ],
    checkpoints: [
      {id: 'ci-cp1', x: 1680, y: 650},
      {id: 'ci-cp2', x: 3560, y: 650},
      {id: 'ci-cp3', x: 5500, y: 650},
    ],
    triggers: [
      {
        id: 'ci-tr1',
        x: 160,
        y: 470,
        w: 160,
        h: 180,
        text: 'Dernière épreuve de La Bouche ! Dents mobiles, arcs électriques, courants et malus t’attendent.',
      },
      {
        id: 'ci-tr2',
        x: 7020,
        y: 470,
        w: 180,
        h: 180,
        text: 'Le grand noyau final de La Bouche ! Bravo d’être arrivé jusqu’ici !',
      },
    ],
  };
}
