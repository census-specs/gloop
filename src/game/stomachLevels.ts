import {CELL_NPCS, CELL_SIGNS} from './content';
import {GIFT_META} from './types';
import type {
  AcidPool,
  BioGift,
  BioGiftKind,
  BiomassPearl,
  Crusher,
  Enemy,
  LevelDef,
  LevelId,
  LevelMode,
  PickupItem,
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

function acidPool(id: string, x: number, y: number, w: number, h: number, toxic = false): AcidPool {
  return {id, x, y, w, h, toxic};
}

function crusher(
  id: string,
  baseX: number,
  baseY: number,
  w: number,
  h: number,
  axis: 'x' | 'y',
  range: number,
  speed = 2.2,
  phase = 0,
  kind: 'piston' | 'mill' = 'piston'
): Crusher {
  return {id, x: baseX, y: baseY, w, h, baseX, baseY, axis, range, speed, phase, kind};
}

function pickup(id: string, kind: PickupItem['kind'], x: number, y: number): PickupItem {
  return {id, kind, x, y, collected: false, respawnTimer: 0};
}

function pearlLine(
  prefix: string,
  startX: number,
  y: number,
  count: number,
  stepX: number,
  arc = 0
): BiomassPearl[] {
  return Array.from({length: count}, (_, i) => {
    const t = count > 1 ? i / (count - 1) : 0.5;
    return {
      id: `${prefix}-${i}`,
      x: startX + i * stepX,
      y: y + (arc !== 0 ? -Math.sin(t * Math.PI) * arc : 0),
      collected: false,
    };
  });
}

function pearlCol(prefix: string, x: number, startY: number, count: number, stepY: number): BiomassPearl[] {
  return Array.from({length: count}, (_, i) => ({
    id: `${prefix}-${i}`,
    x,
    y: startY + i * stepY,
    collected: false,
  }));
}

function microbe(id: string, x: number, floorY: number, minX: number, maxX: number, speed = 44): Enemy {
  return {
    id, kind: 'microbe', x, y: floorY - 22, w: 24, h: 22, vx: speed, vy: 0,
    minX, maxX, baseY: floorY - 22, speed, dir: 1, alive: true, defeatTimer: 0, timer: 0, state: 'idle',
  };
}

function spore(id: string, x: number, y: number, minX: number, maxX: number, speed = 46): Enemy {
  return {
    id, kind: 'spore', x, y, w: 34, h: 34, vx: speed, vy: 0,
    minX, maxX, baseY: y, speed, dir: -1, alive: true, defeatTimer: 0, timer: Math.random() * 4, state: 'idle',
  };
}

function helicobacter(id: string, x: number, floorY: number, minX: number, maxX: number, speed = 82): Enemy {
  return {
    id, kind: 'helicobacter', x, y: floorY - 34, w: 48, h: 34, vx: speed, vy: 0,
    minX, maxX, baseY: floorY - 34, speed, dir: -1, alive: true, defeatTimer: 0, timer: 0, state: 'idle',
  };
}

function pepsinBlob(
  id: string,
  x: number,
  y: number,
  minX: number,
  maxX: number,
  speed = 55,
  shootInterval = 2.3
): Enemy {
  return {
    id, kind: 'pepsin_blob', x, y, w: 42, h: 40, vx: speed, vy: 0,
    minX, maxX, baseY: y, speed, dir: -1, alive: true, defeatTimer: 0, timer: 0, state: 'idle',
    shoots: true, shootCooldown: 1.0, shootInterval, shootTelegraph: 0,
  };
}

function whiteCell(
  id: string,
  x: number,
  floorY: number,
  minX: number,
  maxX: number,
  speed = 70,
  shoots = false,
  shootInterval = 2.1
): Enemy {
  return {
    id, kind: 'white_cell', x, y: floorY - 38, w: 44, h: 38, vx: speed, vy: 0,
    minX, maxX, baseY: floorY - 38, speed, dir: -1, alive: true, defeatTimer: 0, timer: 0, state: 'idle',
    shoots, shootCooldown: shoots ? 0.95 : 0, shootInterval, shootTelegraph: 0,
  };
}

function lysosome(id: string, x: number, topY: number, fallDist = 250, delay = 0.6): Enemy {
  return {
    id, kind: 'lysosome', x, y: topY, w: 38, h: 42, vx: 0, vy: 0,
    minX: topY, maxX: topY + fallDist, baseY: topY, speed: 430, dir: 1, alive: true, defeatTimer: 0, timer: delay, state: 'idle',
  };
}

export interface StomachLevelMeta {
  id: LevelId;
  organId: 'stomach';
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

export const STOMACH_LEVEL_ORDER: LevelId[] = [
  'st_cardia',
  'st_lakes',
  'st_crushers',
  'st_spores',
  'st_vertical',
  'st_rapids',
  'st_ruins',
  'st_mill',
  'st_gauntlet',
  'st_pylorus',
];

export const STOMACH_LEVEL_LIST: StomachLevelMeta[] = [
  {id: 'st_cardia', organId: 'stomach', worldLabel: '3-1', index: 1, title: 'Porte du Cardia', subtitle: 'Acide & bouclier temporaire', mechanicTag: 'Acide · Bouclier', mode: 'platformer', giftKinds: ['hydrochloric'], mapX: 54, mapY: 15},
  {id: 'st_lakes', organId: 'stomach', worldLabel: '3-2', index: 2, title: 'Lacs de Suc gastrique', subtitle: 'Traversée sur lacs acides', mechanicTag: 'Lacs · Boucliers en chaîne', mode: 'platformer', giftKinds: ['pepsin'], mapX: 35, mapY: 24},
  {id: 'st_crushers', organId: 'stomach', worldLabel: '3-3', index: 3, title: 'La Presse gastrique', subtitle: 'Machines à broyage cadencées', mechanicTag: 'Pistons · Timing', mode: 'platformer', giftKinds: ['mucus_coat'], mapX: 16, mapY: 32},
  {id: 'st_spores', organId: 'stomach', worldLabel: '3-4', index: 4, title: 'Brume toxique', subtitle: 'Spores poison & antidotes', mechanicTag: 'Poison · Antidotes', mode: 'platformer', giftKinds: ['zinc'], mapX: 19, mapY: 56},
  {id: 'st_vertical', organId: 'stomach', worldLabel: '3-5', index: 5, title: 'Puits de Pépsine', subtitle: 'Ascension verticale périlleuse', mechanicTag: 'Tour verticale · Grimpe', mode: 'platformer', giftKinds: ['vitamin_b12'], mapX: 27, mapY: 77},
  {id: 'st_rapids', organId: 'stomach', worldLabel: '3-6', index: 6, title: 'Geysers acides', subtitle: 'Courant rapide & bassins acides', mechanicTag: 'Courant auto · Acide', mode: 'autoscroll', giftKinds: ['gastrin'], mapX: 44, mapY: 79},
  {id: 'st_ruins', organId: 'stomach', worldLabel: '3-7', index: 7, title: 'Miettes empoisonnées', subtitle: 'Labyrinthe toxique multi-voies', mechanicTag: 'Multi-chemins · Poison', mode: 'platformer', giftKinds: ['probiotic'], mapX: 49, mapY: 57},
  {id: 'st_mill', organId: 'stomach', worldLabel: '3-8', index: 8, title: 'Le Grand Moulin', subtitle: 'Courant contraire & moulins', mechanicTag: 'Moulins · Course bouclier', mode: 'platformer', giftKinds: ['iron_ion'], mapX: 62, mapY: 55},
  {id: 'st_gauntlet', organId: 'stomach', worldLabel: '3-9', index: 9, title: "Marais d'Enzymes", subtitle: 'Auto-scroll toxique haute vitesse', mechanicTag: 'Vitesse max · Spores', mode: 'autoscroll', giftKinds: ['folate'], mapX: 72, mapY: 37},
  {id: 'st_pylorus', organId: 'stomach', worldLabel: '3-10', index: 10, title: 'Sortie du Pylore', subtitle: 'Évasion ultime en 4 épreuves', mechanicTag: 'Finale · Tous dangers', mode: 'platformer', giftKinds: ['electrolyte'], mapX: 88, mapY: 55},
];

export function buildStomachLevel(id: LevelId): LevelDef {
  switch (id) {
    case 'st_lakes': return buildLakes();
    case 'st_crushers': return buildCrushers();
    case 'st_spores': return buildSpores();
    case 'st_vertical': return buildVertical();
    case 'st_rapids': return buildRapids();
    case 'st_ruins': return buildRuins();
    case 'st_mill': return buildMill();
    case 'st_gauntlet': return buildGauntlet();
    case 'st_pylorus': return buildPylorus();
    default: return buildCardia();
  }
}

/* 3-1 · PORTE DU CARDIA : Découverte acide + bouclier temporaire + 1er broyeur */
function buildCardia(): LevelDef {
  return {
    id: 'st_cardia', organId: 'stomach', worldLabel: '3-1', index: 1,
    title: 'Porte du Cardia', subtitle: 'Acide & bouclier temporaire',
    theme: 'stomach_acid', mode: 'platformer', finishKind: 'stomach_exit',
    width: 3700, height: 880, spawn: {x: 110, y: 500}, finishX: 3440, finishY: 560, pitY: 870,
    signs: CELL_SIGNS.filter((s) => s.levelId === 'st_cardia').map((s) => ({...s})),
    npcs: CELL_NPCS.filter((n) => n.levelId === 'st_cardia').map((n) => ({...n})),
    platforms: [
      {id: 's1-start', x: 0, y: 560, w: 960, h: 320, kind: 'cell'},
      // Bassin d'acide peu profond avec fond solide (pour le traverser avec le bouclier !)
      {id: 's1-basin-floor', x: 960, y: 635, w: 560, h: 245, kind: 'cell'},
      {id: 's1-mid-1', x: 1520, y: 560, w: 720, h: 320, kind: 'cell'},
      {id: 's1-high-1', x: 1130, y: 405, w: 200, h: 30, kind: 'membrane'},
      // Petite presse de broyage simple
      {id: 's1-press-floor', x: 2240, y: 560, w: 690, h: 320, kind: 'cell'},
      {id: 's1-squeeze', x: 2420, y: 416, w: 180, h: 114, kind: 'tunnel'},
      {id: 's1-basin-2', x: 2930, y: 625, w: 320, h: 255, kind: 'cell'},
      {id: 's1-exit', x: 3250, y: 560, w: 450, h: 320, kind: 'cell'},
    ],
    acidPools: [
      acidPool('s1-ac1', 965, 578, 550, 62, false),
      acidPool('s1-ac2', 2935, 576, 310, 54, false),
    ],
    crushers: [
      crusher('s1-cr1', 2685, 290, 84, 150, 'y', 118, 2.0, 0, 'piston'),
    ],
    pickups: [
      pickup('s1-sh1', 'acid_shield', 890, 505),
      pickup('s1-sh2', 'acid_shield', 2865, 500),
      pickup('s1-hp1', 'heal_heart', 1940, 500),
    ],
    currents: [],
    enemies: [
      microbe('s1-m1', 560, 560, 510, 690, 42),
      microbe('s1-m2', 640, 560, 510, 740, 46),
      helicobacter('s1-h1', 1840, 560, 1580, 2150, 78),
      microbe('s1-m3', 2310, 560, 2260, 2390, 42),
    ],
    gifts: [makeGift('s1-g1', 'hydrochloric', 1230, 340)],
    pearls: [
      ...pearlLine('s1-p1', 1020, 608, 6, 75),
      ...pearlLine('s1-p2', 2980, 600, 4, 65),
    ],
    checkpoints: [{id: 's1-cp1', x: 1600, y: 560}],
    triggers: [
      {id: 's1-t1', x: 760, y: 420, w: 120, h: 140, text: "Prends la bulle turquoise : elle protège temporairement contre l'acide !"},
      {id: 's1-t2', x: 2480, y: 440, w: 150, h: 120, text: "Machine à broyage ! Observe son rythme avant de passer !"},
    ],
  };
}

/* 3-2 · LACS DE SUC GASTRIQUE : Chaîne de lacs acides & plateformes flottantes */
function buildLakes(): LevelDef {
  return {
    id: 'st_lakes', organId: 'stomach', worldLabel: '3-2', index: 2,
    title: 'Lacs de Suc gastrique', subtitle: 'Traversée sur lacs acides',
    theme: 'stomach_lakes', mode: 'platformer', finishKind: 'stomach_exit',
    width: 4350, height: 880, spawn: {x: 110, y: 490}, finishX: 4090, finishY: 560, pitY: 870,
    signs: [], npcs: [],
    platforms: [
      {id: 's2-start', x: 0, y: 560, w: 460, h: 320, kind: 'cell'},
      // Immense fond continu couvert d'acide
      {id: 's2-bed', x: 460, y: 690, w: 3440, h: 190, kind: 'cell'},
      // Archipel d'îlots flottants au-dessus du lac
      {id: 's2-i1', x: 640, y: 515, w: 180, h: 34, kind: 'membrane'},
      {id: 's2-i2', x: 980, y: 460, w: 180, h: 34, kind: 'membrane'},
      {id: 's2-i3', x: 1320, y: 540, w: 220, h: 36, kind: 'cell'},
      {id: 's2-bounce1', x: 1410, y: 514, w: 72, h: 28, kind: 'bounce'},
      {id: 's2-i4', x: 1700, y: 420, w: 210, h: 34, kind: 'membrane'},
      {id: 's2-i5', x: 2050, y: 550, w: 320, h: 140, kind: 'cell'},
      // Caverne basse immergée dans l'acide contenant le trésor Pepsine !
      {id: 's2-cove-top', x: 2540, y: 460, w: 240, h: 42, kind: 'tunnel'},
      {id: 's2-i6', x: 2940, y: 525, w: 190, h: 34, kind: 'membrane'},
      {id: 's2-bounce2', x: 3000, y: 499, w: 72, h: 28, kind: 'bounce'},
      {id: 's2-i7', x: 3280, y: 390, w: 220, h: 34, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 's2-i8', x: 3640, y: 520, w: 170, h: 34, kind: 'membrane'},
      {id: 's2-exit', x: 3900, y: 560, w: 450, h: 320, kind: 'cell'},
    ],
    acidPools: [
      acidPool('s2-ac1', 460, 622, 1590, 74, false),
      acidPool('s2-ac2', 2370, 616, 1530, 80, false),
    ],
    crushers: [
      crusher('s2-cr1', 1805, 195, 76, 125, 'y', 100, 2.3, 0.5, 'piston'),
      crusher('s2-cr2', 3390, 170, 76, 125, 'y', 110, 2.5, 1.4, 'piston'),
    ],
    pickups: [
      pickup('s2-sh1', 'acid_shield', 400, 495),
      pickup('s2-sh2', 'acid_shield', 1245, 515),
      pickup('s2-sh3', 'acid_shield', 2270, 490),
      pickup('s2-sh4', 'acid_shield', 3090, 470),
    ],
    currents: [],
    enemies: [
      microbe('s2-m1', 720, 515, 655, 800, 40),
      pepsinBlob('s2-pb1', 1080, 395, 990, 1140, 45, 2.4),
      helicobacter('s2-h1', 2190, 550, 2065, 2330, 78),
      spore('s2-sp1', 2650, 395, 2550, 2760, 48),
      pepsinBlob('s2-pb2', 3400, 330, 3290, 3470, 50, 2.2),
      microbe('s2-m2', 3710, 520, 3655, 3790, 42),
    ],
    gifts: [makeGift('s2-g1', 'pepsin', 2660, 646)],
    pearls: [
      ...pearlLine('s2-p1', 510, 470, 4, 42, 40),
      ...pearlLine('s2-p2', 2480, 646, 5, 78),
      ...pearlLine('s2-p3', 3130, 360, 4, 42, 42),
    ],
    checkpoints: [{id: 's2-cp1', x: 2100, y: 550}],
    triggers: [
      {id: 's2-t1', x: 2340, y: 450, w: 120, h: 160, text: "Un trésor brille au fond de l'acide ! Fonce le prendre avec le bouclier."},
    ],
  };
}

/* 3-3 · LA PRESSE GASTRIQUE : Usine à broyage rythmée */
function buildCrushers(): LevelDef {
  return {
    id: 'st_crushers', organId: 'stomach', worldLabel: '3-3', index: 3,
    title: 'La Presse gastrique', subtitle: 'Machines à broyage cadencées',
    theme: 'stomach_foundry', mode: 'platformer', finishKind: 'stomach_exit',
    width: 4100, height: 880, spawn: {x: 110, y: 520}, finishX: 3860, finishY: 590, pitY: 870,
    signs: [], npcs: [],
    platforms: [
      {id: 's3-floor', x: 0, y: 590, w: 4100, h: 290, kind: 'cell'},
      // Plafond industriel bas pour encadrer les pistons !
      {id: 's3-roof1', x: 460, y: 120, w: 1520, h: 130, kind: 'cell'},
      // Alcôves sûres entre les presses
      {id: 's3-safe1', x: 890, y: 458, w: 140, h: 42, kind: 'tunnel'},
      {id: 's3-safe2', x: 1450, y: 458, w: 140, h: 42, kind: 'tunnel'},
      // Plafond section 2 : double presse + broyeur horizontal
      {id: 's3-roof2', x: 2220, y: 120, w: 1220, h: 130, kind: 'cell'},
      {id: 's3-ledge1', x: 2560, y: 440, w: 160, h: 30, kind: 'membrane'},
      {id: 's3-bounce1', x: 2450, y: 564, w: 72, h: 28, kind: 'bounce'},
    ],
    acidPools: [
      acidPool('s3-ac1', 2010, 560, 190, 34, false),
    ],
    crushers: [
      crusher('s3-c1', 620, 250, 92, 190, 'y', 148, 2.5, 0, 'piston'),
      crusher('s3-c2', 1100, 250, 92, 190, 'y', 148, 2.7, 1.5, 'piston'),
      crusher('s3-c3', 1270, 250, 92, 190, 'y', 148, 2.7, 3.0, 'piston'),
      crusher('s3-c4', 1660, 250, 92, 190, 'y', 148, 3.0, 0.7, 'piston'),
      crusher('s3-c5', 1820, 250, 92, 190, 'y', 148, 3.0, 2.2, 'piston'),
      // Broyeurs horizontaux (rouleaux/moulins !)
      crusher('s3-m1', 2400, 355, 86, 86, 'x', 190, 2.2, 0, 'mill'),
      crusher('s3-c6', 2820, 250, 98, 195, 'y', 145, 2.8, 0.2, 'piston'),
      crusher('s3-c7', 3010, 250, 98, 195, 'y', 145, 2.8, 1.8, 'piston'),
      crusher('s3-c8', 3200, 250, 98, 195, 'y', 145, 2.8, 3.2, 'piston'),
    ],
    pickups: [
      pickup('s3-sh1', 'acid_shield', 1950, 520),
      pickup('s3-hp1', 'heal_heart', 2140, 525),
    ],
    currents: [],
    enemies: [
      microbe('s3-m-1', 940, 590, 895, 1020, 44),
      helicobacter('s3-h1', 2740, 590, 2400, 2900, 82),
      microbe('s3-m-2', 3510, 590, 3440, 3650, 46),
    ],
    gifts: [makeGift('s3-g1', 'mucus_coat', 2640, 380)],
    pearls: [
      ...pearlLine('s3-p1', 560, 560, 5, 110),
      ...pearlLine('s3-p2', 2790, 560, 5, 105),
    ],
    checkpoints: [{id: 's3-cp1', x: 2230, y: 590}],
    triggers: [
      {id: 's3-t1', x: 420, y: 450, w: 130, h: 140, text: "La Presse gastrique ! Glisse en flaque entre les pistons au bon rythme."},
    ],
  };
}

/* 3-4 · BRUME TOXIQUE : Spores empoisonnantes & course aux antidotes */
function buildSpores(): LevelDef {
  return {
    id: 'st_spores', organId: 'stomach', worldLabel: '3-4', index: 4,
    title: 'Brume toxique', subtitle: 'Spores poison & antidotes',
    theme: 'stomach_toxic', mode: 'platformer', finishKind: 'stomach_exit',
    width: 3950, height: 900, spawn: {x: 110, y: 500}, finishX: 3700, finishY: 560, pitY: 890,
    signs: CELL_SIGNS.filter((s) => s.levelId === 'st_spores').map((s) => ({...s})),
    npcs: [],
    platforms: [
      {id: 's4-start', x: 0, y: 560, w: 940, h: 340, kind: 'cell'},
      {id: 's4-mid1', x: 1090, y: 520, w: 560, h: 380, kind: 'cell'},
      {id: 's4-high1', x: 1200, y: 340, w: 230, h: 32, kind: 'membrane'},
      {id: 's4-bounce1', x: 1110, y: 494, w: 72, h: 28, kind: 'bounce'},
      {id: 's4-toxic-bed', x: 1650, y: 635, w: 520, h: 265, kind: 'cell'},
      {id: 's4-bridge', x: 1750, y: 430, w: 300, h: 34, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 's4-mid2', x: 2170, y: 560, w: 690, h: 340, kind: 'cell'},
      {id: 's4-squeeze', x: 2420, y: 422, w: 190, h: 108, kind: 'tunnel'},
      {id: 's4-last', x: 3010, y: 560, w: 940, h: 340, kind: 'cell'},
      {id: 's4-top2', x: 3180, y: 385, w: 200, h: 30, kind: 'membrane'},
    ],
    acidPools: [
      acidPool('s4-ac1', 1655, 578, 510, 62, true), // toxique ! empoisonne sans bouclier
    ],
    crushers: [],
    pickups: [
      pickup('s4-ad1', 'antidote', 1000, 445),
      pickup('s4-sh1', 'acid_shield', 1600, 460),
      pickup('s4-ad2', 'antidote', 2240, 495),
      pickup('s4-ad3', 'antidote', 3070, 495),
      pickup('s4-hp1', 'heal_heart', 2740, 500),
    ],
    currents: [],
    enemies: [
      spore('s4-sp1', 640, 470, 540, 840, 52),
      spore('s4-sp2', 1320, 450, 1180, 1520, 58),
      pepsinBlob('s4-pb1', 1480, 465, 1340, 1610, 48, 2.2),
      spore('s4-sp3', 1890, 355, 1760, 2040, 60),
      pepsinBlob('s4-pb2', 2680, 500, 2610, 2820, 46, 2.1),
      spore('s4-sp4', 3250, 485, 3070, 3490, 62),
      spore('s4-sp5', 3280, 315, 3160, 3390, 52),
    ],
    gifts: [makeGift('s4-g1', 'zinc', 1315, 275)],
    pearls: [
      ...pearlLine('s4-p1', 940, 480, 4, 40, 38),
      ...pearlLine('s4-p2', 1770, 390, 5, 65),
      ...pearlLine('s4-p3', 2860, 490, 4, 38, 40),
    ],
    checkpoints: [{id: 's4-cp1', x: 2200, y: 560}],
    triggers: [
      {id: 's4-t1', x: 460, y: 420, w: 120, h: 140, text: "Gare aux spores violettes : elles t'empoisonnent ! Attrape une fiole d'Antidote pour guérir !"},
    ],
  };
}

/* 3-5 · PUITS DE PÉPSINE : Vrai niveau VERTICAL d'ascension ! */
function buildVertical(): LevelDef {
  return {
    id: 'st_vertical', organId: 'stomach', worldLabel: '3-5', index: 5,
    title: 'Puits de Pépsine', subtitle: 'Ascension verticale périlleuse',
    theme: 'stomach_well', mode: 'platformer', isVertical: true, finishKind: 'stomach_exit',
    width: 1760, height: 2100, spawn: {x: 840, y: 1840}, finishX: 880, finishY: 280, pitY: 2090,
    signs: [], npcs: [],
    platforms: [
      // Base sûre au-dessus du lac d'acide bouillonnant
      {id: 's5-base', x: 640, y: 1910, w: 480, h: 190, kind: 'cell'},
      {id: 's5-acid-bed', x: 0, y: 2020, w: 1760, h: 80, kind: 'cell'},
      // Hautes parois latérales collantes encadrant le puits !
      {id: 's5-wall-l', x: 240, y: 200, w: 90, h: 1820, kind: 'mucus', stickyEdges: ['right']},
      {id: 's5-wall-r', x: 1430, y: 200, w: 90, h: 1820, kind: 'mucus', stickyEdges: ['left']},
      // Paliers alternés pour grimper en rebond/flottaison/adhérence
      {id: 's5-p1', x: 460, y: 1740, w: 280, h: 36, kind: 'membrane'},
      {id: 's5-b1', x: 540, y: 1714, w: 72, h: 28, kind: 'bounce'},
      {id: 's5-p2', x: 960, y: 1580, w: 320, h: 36, kind: 'membrane'},
      {id: 's5-p3', x: 420, y: 1410, w: 270, h: 36, kind: 'membrane'},
      {id: 's5-col1', x: 840, y: 1200, w: 62, h: 280, kind: 'mucus', stickyEdges: ['left', 'right', 'top']},
      {id: 's5-p4', x: 1030, y: 1240, w: 310, h: 36, kind: 'membrane'},
      {id: 's5-b2', x: 1180, y: 1214, w: 72, h: 28, kind: 'bounce'},
      {id: 's5-p5', x: 370, y: 1050, w: 280, h: 36, kind: 'membrane'},
      // Alcôve secrète trésor B12
      {id: 's5-secret', x: 1180, y: 920, w: 230, h: 34, kind: 'membrane'},
      {id: 's5-p6', x: 690, y: 850, w: 310, h: 36, kind: 'cell'},
      {id: 's5-b3', x: 810, y: 824, w: 72, h: 28, kind: 'bounce'},
      {id: 's5-p7', x: 380, y: 660, w: 290, h: 36, kind: 'membrane'},
      {id: 's5-p8', x: 1040, y: 500, w: 290, h: 36, kind: 'membrane'},
      // Sommet du puits + portail de sortie !
      {id: 's5-top', x: 680, y: 280, w: 400, h: 44, kind: 'cell'},
    ],
    acidPools: [
      acidPool('s5-ac-bot-l', 330, 1955, 310, 68, true),
      acidPool('s5-ac-bot-r', 1120, 1955, 310, 68, true),
    ],
    crushers: [
      crusher('s5-cr1', 640, 1480, 160, 56, 'x', 260, 2.3, 0, 'mill'),
      crusher('s5-cr2', 610, 940, 170, 56, 'x', 280, 2.5, 1.5, 'mill'),
      crusher('s5-cr3', 660, 410, 150, 54, 'x', 260, 2.7, 0.4, 'mill'),
    ],
    pickups: [
      pickup('s5-sh1', 'acid_shield', 740, 1845),
      pickup('s5-ad1', 'antidote', 750, 790),
      pickup('s5-hp1', 'heal_heart', 1140, 1175),
    ],
    currents: [],
    enemies: [
      microbe('s5-m1', 1050, 1580, 975, 1250, 42),
      spore('s5-sp1', 540, 1320, 390, 710, 50),
      pepsinBlob('s5-pb1', 1110, 1175, 1050, 1300, 46, 2.2),
      spore('s5-sp2', 500, 575, 390, 680, 56),
      helicobacter('s5-h1', 840, 850, 710, 960, 74),
    ],
    gifts: [makeGift('s5-g1', 'vitamin_b12', 1295, 855)],
    pearls: [
      ...pearlCol('s5-pc1', 360, 1480, 5, 58),
      ...pearlCol('s5-pc2', 810, 1240, 4, 58),
      ...pearlCol('s5-pc3', 1390, 540, 5, 58),
    ],
    checkpoints: [
      {id: 's5-cp1', x: 1140, y: 1240},
      {id: 's5-cp2', x: 840, y: 850},
    ],
    triggers: [
      {id: 's5-t1', x: 760, y: 1790, w: 240, h: 120, text: "Monte tout en haut du puits ! Les murs verts collent et les rebonds t'aident !"},
    ],
  };
}

/* 3-6 · GEYSERS ACIDES : Auto-scroll acide avec bassins flottants & pistons */
function buildRapids(): LevelDef {
  const W = 6800;
  return {
    id: 'st_rapids', organId: 'stomach', worldLabel: '3-6', index: 6,
    title: 'Geysers acides', subtitle: 'Courant rapide & bassins acides',
    theme: 'stomach_rapids', mode: 'autoscroll', scrollSpeed: 240, finishKind: 'stomach_exit',
    width: W, height: 760, spawn: {x: 150, y: 360}, finishX: W - 260, finishY: 380, pitY: 900,
    signs: [], npcs: [],
    platforms: [
      {id: 's6-ceil', x: 0, y: 0, w: W, h: 74, kind: 'cell'},
      {id: 's6-floor', x: 0, y: 686, w: W, h: 74, kind: 'cell'},
      {id: 's6-v1', x: 960, y: 74, w: 115, h: 255, kind: 'cell'},
      {id: 's6-v2', x: 1560, y: 430, w: 115, h: 256, kind: 'cell'},
      {id: 's6-mid1', x: 2220, y: 325, w: 320, h: 96, kind: 'tunnel'},
      {id: 's6-v3', x: 3180, y: 74, w: 115, h: 205, kind: 'cell'},
      {id: 's6-v4', x: 3180, y: 485, w: 115, h: 201, kind: 'cell'},
      {id: 's6-mid2', x: 4040, y: 215, w: 280, h: 72, kind: 'mucus', stickyEdges: ['top', 'bottom']},
      {id: 's6-mid3', x: 4720, y: 470, w: 280, h: 72, kind: 'mucus', stickyEdges: ['top', 'bottom']},
      {id: 's6-v5', x: 5620, y: 74, w: 115, h: 260, kind: 'cell'},
      {id: 's6-v6', x: 6020, y: 425, w: 115, h: 261, kind: 'cell'},
    ],
    acidPools: [
      acidPool('s6-ac1', 600, 610, 650, 76, false),
      acidPool('s6-ac2', 2020, 612, 720, 74, false),
      acidPool('s6-ac3', 3520, 608, 920, 78, true),
      acidPool('s6-ac4', 5060, 608, 860, 78, false),
    ],
    crushers: [
      crusher('s6-cr1', 1290, 74, 86, 175, 'y', 165, 2.5, 0, 'piston'),
      crusher('s6-cr2', 2840, 74, 86, 175, 'y', 165, 2.7, 1.3, 'piston'),
      crusher('s6-cr3', 4460, 74, 86, 175, 'y', 165, 2.9, 0.5, 'piston'),
      crusher('s6-cr4', 5360, 74, 86, 175, 'y', 165, 3.0, 1.9, 'piston'),
    ],
    pickups: [
      pickup('s6-sh1', 'acid_shield', 520, 440),
      pickup('s6-sh2', 'acid_shield', 2140, 210),
      pickup('s6-ad1', 'antidote', 3920, 390),
      pickup('s6-sh3', 'acid_shield', 4940, 310),
    ],
    currents: [{id: 's6-cur', x: 260, y: 100, w: 6200, h: 560, forceX: 95}],
    enemies: [
      microbe('s6-m1', 760, 320, 660, 880, 50),
      pepsinBlob('s6-pb1', 1780, 280, 1680, 1980, 70, 2.1),
      microbe('s6-m2', 2380, 210, 2240, 2520, 48),
      spore('s6-sp1', 3680, 370, 3510, 3890, 66),
      pepsinBlob('s6-pb2', 4160, 440, 4050, 4340, 72, 2.0),
      whiteCell('s6-w1', 5180, 320, 5080, 5320, 75, true, 2.0),
      microbe('s6-m3', 5840, 460, 5760, 5980, 55),
    ],
    gifts: [makeGift('s6-g1', 'gastrin', 4180, 145)],
    pearls: [
      ...pearlLine('s6-p1', 1100, 470, 4, 65),
      ...pearlLine('s6-p2', 2250, 495, 5, 65),
      ...pearlLine('s6-p3', 3450, 260, 5, 68),
      ...pearlLine('s6-p4', 5760, 270, 4, 65),
    ],
    checkpoints: [
      {id: 's6-cp1', x: 2640, y: 380},
      {id: 's6-cp2', x: 4620, y: 340},
    ],
    triggers: [
      {id: 's6-t1', x: 220, y: 120, w: 180, h: 520, text: "Auto-scroll acide ! Surveille les bassins en bas et attrape les boucliers."},
    ],
  };
}

/* 3-7 · MIETTES EMPOISONNÉES : Labyrinthe toxique à plusieurs chemins */
function buildRuins(): LevelDef {
  return {
    id: 'st_ruins', organId: 'stomach', worldLabel: '3-7', index: 7,
    title: 'Miettes empoisonnées', subtitle: 'Labyrinthe toxique multi-voies',
    theme: 'stomach_toxic', mode: 'platformer', finishKind: 'stomach_exit',
    width: 4750, height: 1120, spawn: {x: 110, y: 800}, finishX: 4510, finishY: 860, pitY: 1110,
    signs: [], npcs: [],
    platforms: [
      {id: 's7-start', x: 0, y: 860, w: 840, h: 260, kind: 'cell'},
      // Fork 1 : haut (spores + probiotic) vs bas (hélicobacter + tunnel)
      {id: 's7-low1', x: 840, y: 860, w: 1080, h: 260, kind: 'cell'},
      {id: 's7-tunn1', x: 1040, y: 720, w: 280, h: 110, kind: 'tunnel'},
      {id: 's7-bounce1', x: 710, y: 834, w: 72, h: 28, kind: 'bounce'},
      {id: 's7-hi1', x: 840, y: 540, w: 380, h: 36, kind: 'membrane'},
      {id: 's7-hi2', x: 1360, y: 450, w: 360, h: 36, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 's7-hi3', x: 1840, y: 560, w: 260, h: 34, kind: 'membrane'},
      // Jonction centrale toxique + acide
      {id: 's7-mid-bed', x: 1920, y: 920, w: 680, h: 200, kind: 'cell'},
      {id: 's7-mid-plat', x: 2150, y: 760, w: 240, h: 34, kind: 'membrane'},
      // Fork 2 : puits étroit vs pont à pistons
      {id: 's7-r2-floor', x: 2600, y: 860, w: 1150, h: 260, kind: 'cell'},
      {id: 's7-wall1', x: 2940, y: 530, w: 58, h: 330, kind: 'mucus', stickyEdges: ['left', 'right', 'top']},
      {id: 's7-wall2', x: 3140, y: 450, w: 58, h: 330, kind: 'mucus', stickyEdges: ['left', 'right', 'top', 'bottom']},
      {id: 's7-r2-hi', x: 3260, y: 480, w: 340, h: 34, kind: 'membrane'},
      // Sprint final empoisonné
      {id: 's7-end', x: 3890, y: 860, w: 860, h: 260, kind: 'cell'},
    ],
    acidPools: [
      acidPool('s7-ac1', 1925, 865, 670, 58, true),
    ],
    crushers: [
      crusher('s7-cr1', 1530, 550, 82, 160, 'y', 150, 2.5, 0, 'piston'),
      crusher('s7-cr2', 3420, 580, 82, 145, 'y', 135, 2.8, 1.1, 'piston'),
    ],
    pickups: [
      pickup('s7-ad1', 'antidote', 1220, 475),
      pickup('s7-sh1', 'acid_shield', 1860, 800),
      pickup('s7-ad2', 'antidote', 2740, 800),
      pickup('s7-ad3', 'antidote', 3970, 800),
      pickup('s7-hp1', 'heal_heart', 2270, 700),
    ],
    currents: [],
    enemies: [
      helicobacter('s7-h1', 1420, 860, 1340, 1840, 84),
      spore('s7-sp1', 1020, 455, 860, 1180, 58),
      spore('s7-sp2', 1540, 365, 1380, 1700, 62),
      microbe('s7-m1', 1120, 860, 1050, 1290, 46),
      microbe('s7-m2', 1220, 860, 1050, 1290, 48),
      pepsinBlob('s7-pb1', 2280, 695, 2170, 2360, 48, 2.2),
      helicobacter('s7-h2', 3450, 860, 3220, 3700, 88),
      spore('s7-sp3', 3400, 395, 3270, 3580, 56),
      pepsinBlob('s7-pb2', 4180, 795, 3980, 4340, 54, 2.0),
    ],
    gifts: [makeGift('s7-g1', 'probiotic', 1540, 385)],
    pearls: [
      ...pearlLine('s7-p1', 1060, 845, 5, 48),
      ...pearlLine('s7-p2', 1400, 410, 5, 65),
      ...pearlCol('s7-pc1', 2905, 580, 5, 54),
    ],
    checkpoints: [
      {id: 's7-cp1', x: 2680, y: 860},
      {id: 's7-cp2', x: 3930, y: 860},
    ],
    triggers: [
      {id: 's7-t1', x: 560, y: 720, w: 120, h: 140, text: "En bas : tunnel serré et microbes. En haut : spores toxiques et trésor rare !"},
    ],
  };
}

/* 3-8 · LE GRAND MOULIN : Courant contraire + boucliers chronométrés + moulins */
function buildMill(): LevelDef {
  return {
    id: 'st_mill', organId: 'stomach', worldLabel: '3-8', index: 8,
    title: 'Le Grand Moulin', subtitle: 'Courant contraire & moulins',
    theme: 'stomach_foundry', mode: 'platformer', finishKind: 'stomach_exit',
    width: 4450, height: 880, spawn: {x: 110, y: 510}, finishX: 4200, finishY: 570, pitY: 870,
    signs: [], npcs: [],
    platforms: [
      {id: 's8-start', x: 0, y: 570, w: 620, h: 310, kind: 'cell'},
      // Long fond acide balayé par un courant contraire !
      {id: 's8-bed', x: 620, y: 650, w: 3120, h: 230, kind: 'cell'},
      // Îles refuges pour reprendre un bouclier
      {id: 's8-r1', x: 1360, y: 540, w: 220, h: 110, kind: 'cell'},
      {id: 's8-r2', x: 2320, y: 540, w: 240, h: 110, kind: 'cell'},
      {id: 's8-r3', x: 3200, y: 520, w: 220, h: 130, kind: 'cell'},
      // Corniches hautes très risquées (trésor Fer !)
      {id: 's8-hi1', x: 1750, y: 365, w: 230, h: 32, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 's8-hi2', x: 2680, y: 375, w: 230, h: 32, kind: 'membrane'},
      {id: 's8-exit', x: 3740, y: 570, w: 710, h: 310, kind: 'cell'},
    ],
    acidPools: [
      acidPool('s8-ac1', 625, 592, 730, 62, false),
      acidPool('s8-ac2', 1585, 592, 730, 62, false),
      acidPool('s8-ac3', 2565, 592, 630, 62, true),
      acidPool('s8-ac4', 3425, 592, 310, 62, false),
    ],
    crushers: [
      crusher('s8-m1', 860, 480, 92, 92, 'x', 240, 2.5, 0, 'mill'),
      crusher('s8-m2', 1800, 480, 92, 92, 'x', 260, 2.7, 1.4, 'mill'),
      crusher('s8-m3', 2740, 480, 96, 96, 'x', 240, 2.9, 0.7, 'mill'),
      crusher('s8-c1', 3510, 310, 88, 175, 'y', 110, 3.0, 0, 'piston'),
    ],
    pickups: [
      pickup('s8-sh1', 'acid_shield', 560, 505),
      pickup('s8-sh2', 'acid_shield', 1470, 475),
      pickup('s8-sh3', 'acid_shield', 2440, 475),
      pickup('s8-sh4', 'acid_shield', 3310, 455),
      pickup('s8-ad1', 'antidote', 3250, 455),
    ],
    currents: [
      {id: 's8-cur1', x: 640, y: 420, w: 700, h: 190, forceX: -220},
      {id: 's8-cur2', x: 1600, y: 420, w: 700, h: 190, forceX: -245},
      {id: 's8-cur3', x: 2580, y: 420, w: 600, h: 190, forceX: -265},
    ],
    enemies: [
      microbe('s8-m-1', 1410, 540, 1375, 1550, 42),
      helicobacter('s8-h1', 2420, 540, 2340, 2530, 82),
      whiteCell('s8-w1', 3920, 570, 3780, 4050, 74, true, 2.0),
    ],
    gifts: [makeGift('s8-g1', 'iron_ion', 1865, 300)],
    pearls: [
      ...pearlLine('s8-p1', 720, 622, 6, 95),
      ...pearlLine('s8-p2', 1680, 622, 6, 95),
      ...pearlLine('s8-p3', 2660, 622, 5, 95),
    ],
    checkpoints: [
      {id: 's8-cp1', x: 1470, y: 540},
      {id: 's8-cp2', x: 2440, y: 540},
    ],
    triggers: [
      {id: 's8-t1', x: 420, y: 430, w: 130, h: 140, text: "Prends le bouclier et fonce en flaque contre le courant avant qu'il ne s'épuise !"},
    ],
  };
}

/* 3-9 · MARAIS D'ENZYMES : Auto-scroll toxique haute vitesse ! */
function buildGauntlet(): LevelDef {
  const W = 7600;
  return {
    id: 'st_gauntlet', organId: 'stomach', worldLabel: '3-9', index: 9,
    title: "Marais d'Enzymes", subtitle: 'Auto-scroll toxique haute vitesse',
    theme: 'stomach_lakes', mode: 'autoscroll', scrollSpeed: 285, finishKind: 'stomach_exit',
    width: W, height: 760, spawn: {x: 150, y: 375}, finishX: W - 260, finishY: 380, pitY: 900,
    signs: [], npcs: [],
    platforms: [
      {id: 's9-ceil', x: 0, y: 0, w: W, h: 72, kind: 'cell'},
      {id: 's9-floor', x: 0, y: 688, w: W, h: 72, kind: 'cell'},
      {id: 's9-v1', x: 940, y: 72, w: 115, h: 250, kind: 'cell'},
      {id: 's9-v2', x: 1420, y: 430, w: 115, h: 258, kind: 'cell'},
      {id: 's9-i1', x: 1960, y: 295, w: 380, h: 110, kind: 'tunnel'},
      {id: 's9-v3', x: 2880, y: 72, w: 115, h: 225, kind: 'cell'},
      {id: 's9-v4', x: 2880, y: 485, w: 115, h: 203, kind: 'cell'},
      {id: 's9-i2', x: 3680, y: 205, w: 320, h: 68, kind: 'mucus', stickyEdges: ['top', 'bottom']},
      {id: 's9-i3', x: 4360, y: 465, w: 320, h: 68, kind: 'mucus', stickyEdges: ['top', 'bottom']},
      {id: 's9-v5', x: 5260, y: 72, w: 115, h: 270, kind: 'cell'},
      {id: 's9-v6', x: 5720, y: 410, w: 115, h: 278, kind: 'cell'},
      {id: 's9-i4', x: 6340, y: 290, w: 310, h: 110, kind: 'tunnel'},
    ],
    acidPools: [
      acidPool('s9-ac1', 700, 616, 620, 72, true),
      acidPool('s9-ac2', 2420, 614, 900, 74, true),
      acidPool('s9-ac3', 4740, 614, 900, 74, false),
      acidPool('s9-ac4', 6060, 614, 960, 74, true),
    ],
    crushers: [
      crusher('s9-cr1', 1680, 72, 86, 175, 'y', 180, 2.9, 0, 'piston'),
      crusher('s9-cr2', 3320, 72, 86, 175, 'y', 185, 3.1, 1.4, 'piston'),
      crusher('s9-cr3', 4980, 72, 86, 175, 'y', 185, 3.2, 0.4, 'piston'),
      crusher('s9-cr4', 6780, 72, 86, 175, 'y', 180, 3.3, 1.9, 'piston'),
    ],
    pickups: [
      pickup('s9-sh1', 'acid_shield', 640, 440),
      pickup('s9-ad1', 'antidote', 2280, 470),
      pickup('s9-sh2', 'acid_shield', 3560, 390),
      pickup('s9-ad2', 'antidote', 4620, 320),
      pickup('s9-sh3', 'acid_shield', 5960, 310),
    ],
    currents: [{id: 's9-cur', x: 260, y: 100, w: 7000, h: 560, forceX: 110}],
    enemies: [
      spore('s9-sp1', 1180, 460, 1080, 1360, 70),
      pepsinBlob('s9-pb1', 2140, 195, 1980, 2320, 82, 1.95),
      spore('s9-sp2', 2580, 355, 2420, 2790, 72),
      pepsinBlob('s9-pb2', 3840, 430, 3690, 3980, 80, 1.9),
      spore('s9-sp3', 4520, 260, 4380, 4690, 74),
      whiteCell('s9-w1', 5480, 460, 5390, 5660, 88, true, 1.85),
      spore('s9-sp4', 6120, 450, 5940, 6280, 74),
      microbe('s9-m1', 6490, 190, 6360, 6620, 56),
      microbe('s9-m2', 6510, 500, 6360, 6620, 56),
    ],
    gifts: [makeGift('s9-g1', 'folate', 3840, 140)],
    pearls: [
      ...pearlLine('s9-p1', 1080, 320, 5, 65),
      ...pearlLine('s9-p2', 2020, 500, 5, 68),
      ...pearlLine('s9-p3', 3180, 360, 5, 65),
      ...pearlLine('s9-p4', 5460, 260, 5, 65),
    ],
    checkpoints: [
      {id: 's9-cp1', x: 2660, y: 360},
      {id: 's9-cp2', x: 5120, y: 380},
    ],
    triggers: [
      {id: 's9-t1', x: 220, y: 120, w: 180, h: 520, text: "Sprint final avant le Pylore ! Spores, acide et broyeurs à plein régime !"},
    ],
  };
}

/* 3-10 · SORTIE DU PYLORE : Évasion finale épique en 4 actes ! */
function buildPylorus(): LevelDef {
  return {
    id: 'st_pylorus', organId: 'stomach', worldLabel: '3-10', index: 10,
    title: 'Sortie du Pylore', subtitle: 'Évasion ultime en 4 épreuves',
    theme: 'stomach_boss', mode: 'platformer', finishKind: 'stomach_exit',
    width: 5650, height: 960, spawn: {x: 110, y: 550}, finishX: 5400, finishY: 620, pitY: 950,
    signs: CELL_SIGNS.filter((s) => s.levelId === 'st_pylorus').map((s) => ({...s})),
    npcs: [],
    platforms: [
      // ACTE 1 : Lac acide bouillonnant avec bouclier
      {id: 's10-start', x: 0, y: 620, w: 460, h: 340, kind: 'cell'},
      {id: 's10-bed1', x: 460, y: 710, w: 920, h: 250, kind: 'cell'},
      {id: 's10-i1', x: 760, y: 565, w: 170, h: 32, kind: 'membrane'},
      {id: 's10-i2', x: 1070, y: 520, w: 170, h: 32, kind: 'membrane'},
      // ACTE 2 : Galerie toxique + antidotes
      {id: 's10-act2', x: 1380, y: 620, w: 1420, h: 340, kind: 'cell'},
      {id: 's10-tunn1', x: 1860, y: 486, w: 240, h: 104, kind: 'tunnel'},
      {id: 's10-hi2', x: 2220, y: 430, w: 260, h: 34, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 's10-b1', x: 2130, y: 594, w: 72, h: 28, kind: 'bounce'},
      // ACTE 3 : Couloir de broyage
      {id: 's10-act3', x: 2800, y: 620, w: 1420, h: 340, kind: 'cell'},
      {id: 's10-roof3', x: 2940, y: 175, w: 1120, h: 120, kind: 'cell'},
      // ACTE 4 : Sprint final courant + acide + portail du Pylore !
      {id: 's10-act4-bed', x: 4220, y: 695, w: 900, h: 265, kind: 'cell'},
      {id: 's10-bridge4', x: 4460, y: 495, w: 320, h: 34, kind: 'mucus', stickyEdges: ['top', 'bottom', 'left', 'right']},
      {id: 's10-hi4', x: 4540, y: 315, w: 170, h: 30, kind: 'membrane'},
      {id: 's10-exit', x: 5120, y: 620, w: 530, h: 340, kind: 'cell'},
    ],
    acidPools: [
      acidPool('s10-ac1', 465, 646, 910, 68, false),
      acidPool('s10-ac2', 4225, 636, 890, 64, true),
    ],
    crushers: [
      crusher('s10-cr1', 3080, 295, 92, 185, 'y', 142, 2.8, 0, 'piston'),
      crusher('s10-cr2', 3310, 295, 92, 185, 'y', 142, 2.9, 1.5, 'piston'),
      crusher('s10-cr3', 3540, 295, 92, 185, 'y', 142, 3.0, 2.9, 'piston'),
      crusher('s10-m1', 3820, 490, 90, 90, 'x', 200, 2.6, 0.5, 'mill'),
    ],
    pickups: [
      pickup('s10-sh1', 'acid_shield', 400, 555),
      pickup('s10-ad1', 'antidote', 1520, 555),
      pickup('s10-ad2', 'antidote', 2680, 555),
      pickup('s10-hp1', 'heal_heart', 2870, 555),
      pickup('s10-sh2', 'acid_shield', 4160, 555),
      pickup('s10-ad3', 'antidote', 5170, 555),
    ],
    currents: [
      {id: 's10-cur4', x: 4260, y: 450, w: 820, h: 200, forceX: -240},
    ],
    enemies: [
      pepsinBlob('s10-pb1', 1700, 555, 1490, 1820, 55, 2.1),
      spore('s10-sp1', 2000, 420, 1820, 2140, 62),
      helicobacter('s10-h1', 2460, 620, 2240, 2660, 88),
      lysosome('s10-ly1', 3190, 320, 250, 0.55),
      microbe('s10-m1', 2980, 620, 2860, 3050, 46),
      microbe('s10-m2', 3990, 620, 3920, 4120, 46),
      whiteCell('s10-w1', 4620, 495, 4480, 4760, 72, true, 1.95),
      spore('s10-sp2', 4920, 470, 4760, 5080, 64),
    ],
    gifts: [makeGift('s10-g1', 'electrolyte', 4625, 250)],
    pearls: [
      ...pearlLine('s10-p1', 540, 675, 6, 125),
      ...pearlLine('s10-p2', 1880, 606, 5, 48),
      ...pearlLine('s10-p3', 4480, 455, 5, 68),
    ],
    checkpoints: [
      {id: 's10-cp1', x: 1430, y: 620},
      {id: 's10-cp2', x: 2850, y: 620},
      {id: 's10-cp3', x: 4180, y: 620},
    ],
    triggers: [
      {id: 's10-t1', x: 350, y: 480, w: 120, h: 140, text: "Dernière épreuve ! 4 zones redoutables avant le Portail du Pylore !"},
      {id: 's10-t2', x: 5060, y: 480, w: 180, h: 140, text: "Le Portail du Pylore ! L'estomac est vaincu !"},
    ],
  };
}
