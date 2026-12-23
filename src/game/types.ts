export type OrganId = 'mouth' | 'esophagus' | 'stomach' | 'lungs';

export type LevelId =
  | 'mouth_teeth'
  | 'mouth_tongue'
  | 'mouth_slide'
  | 'mouth_tonsils'
  | 'mouth_fissures'
  | 'mouth_maze_gums'
  | 'mouth_nerves'
  | 'mouth_papillae_run'
  | 'mouth_tartar'
  | 'mouth_maze_palate'
  | 'mouth_cheek_shaft'
  | 'mouth_currents'
  | 'mouth_split_jaws'
  | 'mouth_electric_rush'
  | 'mouth_maze_molar'
  | 'mouth_bitter_hall'
  | 'mouth_uvula'
  | 'mouth_maze_abyss'
  | 'mouth_citadel'
  | 'eso_glide'
  | 'eso_waves'
  | 'eso_torrent'
  | 'eso_bolus'
  | 'st_cardia'
  | 'st_lakes'
  | 'st_crushers'
  | 'st_spores'
  | 'st_vertical'
  | 'st_rapids'
  | 'st_ruins'
  | 'st_mill'
  | 'st_gauntlet'
  | 'st_pylorus'
  | 'proto_slime';

export type LevelTheme =
  | 'teeth'
  | 'tongue'
  | 'tonsils'
  | 'esophagus_tube'
  | 'esophagus_rapids'
  | 'esophagus_torrent'
  | 'food_bolus'
  | 'stomach_acid'
  | 'stomach_lakes'
  | 'stomach_foundry'
  | 'stomach_toxic'
  | 'stomach_well'
  | 'stomach_rapids'
  | 'stomach_boss'
  | 'prototype';

export type LevelMode = 'platformer' | 'autoscroll' | 'maze';

export type FinishKind = 'dna' | 'portal' | 'bolus_trap' | 'bolus_exit' | 'stomach_exit';

export type GamePhase =
  | 'title'
  | 'body_map'
  | 'organ_map'
  | 'esophagus_map'
  | 'stomach_map'
  | 'playing'
  | 'paused'
  | 'capturing_dna'
  | 'bolus_trap'
  | 'level_complete'
  | 'game_over';

export type PlatformKind = 'cell' | 'mucus' | 'bounce' | 'membrane' | 'tunnel';

export type BioGiftKind =
  // Monde 1 : La Bouche
  | 'calcium'
  | 'fluoride'
  | 'atp'
  | 'amylase'
  | 'glucose'
  | 'water'
  | 'antibody'
  | 'vitamin_c'
  | 'oxygen'
  | 'lysozyme'
  | 'lingual_lipase'
  | 'proline'
  // Monde 2 : L'Œsophage & Le Bol alimentaire
  | 'mucin'
  | 'saliva_drop'
  | 'glycogen'
  | 'collagen'
  | 'potassium'
  | 'bicarbonate'
  | 'myosin'
  | 'magnesium'
  | 'enzyme_lipase'
  | 'starch'
  | 'fiber'
  | 'protein'
  // Monde 3 : L'Estomac (10 trésors uniques)
  | 'hydrochloric'
  | 'pepsin'
  | 'mucus_coat'
  | 'zinc'
  | 'vitamin_b12'
  | 'gastrin'
  | 'probiotic'
  | 'iron_ion'
  | 'folate'
  | 'electrolyte';

export interface OrganDef {
  id: OrganId;
  index: number;
  name: string;
  subtitle: string;
  description: string;
  unlocked: boolean;
  color: string;
  mapX: number; // % sur la silhouette du garçon
  mapY: number; // % sur la silhouette du garçon
  levelIds: LevelId[];
}

export interface Platform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  stickyEdges?: ('left' | 'right' | 'top' | 'bottom')[];
}

export interface AcidPool {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  toxic?: boolean; // Si true, peut aussi empoisonner Gloop sans bouclier !
}

export interface Crusher {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  baseX: number;
  baseY: number;
  axis: 'x' | 'y';
  range: number;
  speed: number;
  phase: number;
  kind: 'piston' | 'mill';
}

export interface PickupItem {
  id: string;
  kind: 'acid_shield' | 'antidote' | 'heal_heart';
  x: number;
  y: number;
  collected: boolean;
  respawnTimer?: number;
}

export interface SalivaZone {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  speedMult: number;
}

export interface MovingTooth {
  id: string;
  x: number;
  w: number;
  h: number;
  direction: 'down' | 'up';
  openY: number;
  closedY: number;
  y: number;
  cycleDuration: number;
  phaseOffset: number;
  state: 'open' | 'warn' | 'closing' | 'closed' | 'opening';
}

export interface DnaShard {
  id: string;
  x: number;
  y: number;
  collected: boolean;
}

export interface ElectricHazard {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thickness: number;
  cycleDuration: number;
  phaseOffset: number;
  onRatio: number;
  state: 'off' | 'warn' | 'on';
}

export type MalusKind = 'slow' | 'reverse' | 'air_drain';

export interface MalusItem {
  id: string;
  kind: MalusKind;
  x: number;
  y: number;
  collected: boolean;
  respawnTimer?: number;
}

export interface MazeDef {
  cols: number;
  rows: number;
  tileSize: number;
  offsetX: number;
  offsetY: number;
  /**
   * '#' mur, '.' salive glissante, 'S' départ, 'E' sortie ADN,
   * 'T' plaque collante (stoppe), 'Z' nerf électrique temporisé,
   * 'D' mini-ADN (+1 vie), 'P' perle, 'M' orbe malus
   */
  grid: string[];
  electricCycle?: number;
}

export interface PlasmaCurrent {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  forceX: number;
}

export type EnemyKind =
  | 'white_cell'
  | 'lymphocyte'
  | 'lysosome'
  | 'microbe'
  | 'spore'
  | 'helicobacter'
  | 'pepsin_blob';

export interface Enemy {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  minX: number;
  maxX: number;
  baseY: number;
  speed: number;
  dir: number;
  alive: boolean;
  defeatTimer: number;
  absorbed?: boolean;
  timer: number;
  state: 'idle' | 'warn' | 'fall' | 'rise' | 'hop';
  shoots?: boolean;
  shootCooldown?: number;
  shootInterval?: number;
  shootTelegraph?: number;
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
  toxic?: boolean;
}

export interface BioGift {
  id: string;
  kind: BioGiftKind;
  label: string;
  fact: string;
  color: string;
  x: number;
  y: number;
  collected: boolean;
}

export interface BiomassPearl {
  id: string;
  x: number;
  y: number;
  collected: boolean;
}

export interface Checkpoint {
  id: string;
  x: number;
  y: number;
}

export interface AnatomySign {
  id: string;
  levelId: LevelId;
  x: number;
  y: number;
  title: string;
  summary: string;
  funFact: string;
  color: string;
}

export interface BacteriaNPC {
  id: string;
  levelId: LevelId;
  name: string;
  x: number;
  y: number;
  color: string;
  accentColor: string;
  hat: 'beret' | 'goggles';
  grantsPlasmaShield?: boolean;
  linesBefore: string[];
  linesAfter: string[];
}

export interface ThoughtTrigger {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
}

export interface LevelDef {
  id: LevelId;
  organId: OrganId;
  worldLabel: string;
  index: number;
  title: string;
  subtitle: string;
  theme: LevelTheme;
  mode?: LevelMode;
  scrollSpeed?: number;
  finishKind?: FinishKind;
  isVertical?: boolean;
  width: number;
  height: number;
  spawn: {x: number; y: number};
  finishX: number;
  finishY: number;
  pitY: number;
  platforms: Platform[];
  salivaZones?: SalivaZone[];
  movingTeeth?: MovingTooth[];
  dnaShards?: DnaShard[];
  electricHazards?: ElectricHazard[];
  malusItems?: MalusItem[];
  maze?: MazeDef;
  acidPools?: AcidPool[];
  crushers?: Crusher[];
  pickups?: PickupItem[];
  currents: PlasmaCurrent[];
  enemies: Enemy[];
  gifts: BioGift[];
  pearls: BiomassPearl[];
  checkpoints: Checkpoint[];
  signs: AnatomySign[];
  npcs: BacteriaNPC[];
  triggers: ThoughtTrigger[];
}

export interface BubbleAnchor {
  x: number;
  y: number;
}

export interface ActiveDialogue {
  speaker: string;
  speakerKind: 'npc' | 'sign';
  accent: string;
  lines: string[];
  index: number;
  npcId?: string;
  signId?: string;
  grantsPlasmaShield?: boolean;
  anchor: BubbleAnchor;
}

export interface ActiveToast {
  id: number;
  title: string;
  subtitle?: string;
  accent: string;
}

export interface LevelRecord {
  completed: boolean;
  dnaCaptured: boolean;
  bestTime: number | null;
  gifts: string[];
}

export interface SaveData {
  version: number;
  levels: Record<LevelId, LevelRecord>;
  readSigns: string[];
  talkedNpcs: string[];
  collectedGifts: string[];
  hasPlasmaShield: boolean;
  totalMicrobes: number;
  muted: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  organId: OrganId;
  levelId: LevelId;
  levelMode: LevelMode;
  finishKind: FinishKind;
  scrollSpeed: number;
  worldLabel: string;
  levelIndex: number;
  levelTitle: string;
  levelSubtitle: string;
  progress: number;
  lives: number;
  maxLives: number;
  hp: number;
  maxHp: number;
  onSaliva: boolean;
  puddleActive: boolean;
  puffing: boolean;
  air: number;
  airRefillFlash: number;
  acidShieldTime: number;
  acidShieldMax: number;
  poisoned: boolean;
  poisonTimer: number;
  paralyzedTimer: number;
  slowMalusTimer: number;
  reverseMalusTimer: number;
  clinging: boolean;
  bounceTier: number;
  hasPlasmaShield: boolean;
  pearlsCount: number;
  totalPearls: number;
  giftsCollected: BioGiftKind[];
  levelGifts: Array<{id: string; kind: BioGiftKind; label: string; color: string; collected: boolean}>;
  microbesCount: number;
  stompedCount: number;
  comboCount: number;
  elapsedSeconds: number;
  dnaCount: number;
  totalDna: number;
  esophagusDoneCount: number;
  esophagusTotalCount: number;
  stomachDoneCount: number;
  stomachTotalCount: number;
  dnaCaptureProgress: number;
  bolusTrapProgress: number;
  interactHint: {
    kind: 'npc' | 'sign';
    label: string;
  } | null;
  dialogue: ActiveDialogue | null;
  thoughtBubble: {text: string; ttl: number; anchor: BubbleAnchor} | null;
  toast: ActiveToast | null;
  readSigns: string[];
  allCollectedGifts: string[];
  levelsMeta: Record<LevelId, LevelRecord>;
  muted: boolean;
  showTouchControls: boolean;
  hasNextLevel: boolean;
}

export interface InputState {
  moveX: number;
  moveY: number;
  jumpPressed: boolean;
  jumpHeld: boolean;
  interactPressed: boolean;
  puddleHeld: boolean;
}

export const GIFT_META: Record<
  BioGiftKind,
  {label: string; color: string; fact: string; organ: OrganId}
> = {
  // --- MONDE 1 : LA BOUCHE ---
  calcium: {
    label: 'Cristal de Calcium',
    color: '#FFF4E6',
    fact: "Le minéral vedette qui rend les dents de lait et les os solides comme du roc.",
    organ: 'mouth',
  },
  fluoride: {
    label: 'Perle de Fluor',
    color: '#7CF2D4',
    fact: "Il renforce l'émail des dents et forme un bouclier naturel contre les caries.",
    organ: 'mouth',
  },
  atp: {
    label: "Molécule d'ATP",
    color: '#FFD147',
    fact: "La pile énergétique des cellules ! Elle alimente chaque mouvement et chaque saut.",
    organ: 'mouth',
  },
  amylase: {
    label: "Enzyme d'Amylase",
    color: '#FF9F43',
    fact: "Présente dans la salive, elle commence déjà à découper les sucres dans la bouche !",
    organ: 'mouth',
  },
  glucose: {
    label: 'Cristal de Glucose',
    color: '#52D1FF',
    fact: "Le carburant sucré préféré du cerveau et des muscles, libéré dès la mastication.",
    organ: 'mouth',
  },
  water: {
    label: 'Goutte d’Eau (H₂O)',
    color: '#38BDF8',
    fact: "La salive est composée à 99 % d'eau : elle aide à goûter et à avaler facilement.",
    organ: 'mouth',
  },
  antibody: {
    label: 'Anticorps (IgG)',
    color: '#4DD0C4',
    fact: "Une protéine en forme de Y fabriquée autour des amygdales pour repérer les intrus.",
    organ: 'mouth',
  },
  vitamin_c: {
    label: 'Vitamine C',
    color: '#FF9F43',
    fact: "Un allié naturel qui soutient les défenses immunitaires et protège les muqueuses.",
    organ: 'mouth',
  },
  oxygen: {
    label: "Bulle d'Oxygène (O₂)",
    color: '#FF758F',
    fact: "Elle passe par l'arrière de la gorge avant de rejoindre les poumons puis tout le corps.",
    organ: 'mouth',
  },
  lysozyme: {
    label: 'Enzyme Lysozyme',
    color: '#7CF2D4',
    fact: "Un vrai gardien présent dans la salive qui aide à stopper les microbes dès la bouche !",
    organ: 'mouth',
  },
  lingual_lipase: {
    label: 'Lipase linguale',
    color: '#FBBF24',
    fact: "Produite à la base de la langue, elle glisse avec la salive pour amorcer la digestion des graisses.",
    organ: 'mouth',
  },
  proline: {
    label: 'Protéine Proline',
    color: '#A78BFA',
    fact: "Riche dans la salive, elle rend la surface des dents et de la langue bien lisse et protégée.",
    organ: 'mouth',
  },

  // --- MONDE 2 : L'ŒSOPHAGE & LE BOL ALIMENTAIRE ---
  mucin: {
    label: 'Perle de Mucine',
    color: '#6EE7E0',
    fact: "Une protéine ultra glissante qui tapisse l'œsophage pour faire descendre les aliments sans frotter.",
    organ: 'esophagus',
  },
  saliva_drop: {
    label: 'Flux Salivaire',
    color: '#38BDF8',
    fact: "En avalant, une vague de salive accompagne chaque bouchée jusqu'à l'estomac en quelques secondes.",
    organ: 'esophagus',
  },
  glycogen: {
    label: 'Réserve de Glycogène',
    color: '#FBBF24',
    fact: "Un sucre stocké dans les muscles qui fournit l'énergie rapide aux vagues de péristaltisme.",
    organ: 'esophagus',
  },
  collagen: {
    label: 'Fibre de Collagène',
    color: '#F9A8D4',
    fact: "Une corde naturelle super résistante qui garde les parois de l'œsophage souples et élastiques.",
    organ: 'esophagus',
  },
  potassium: {
    label: 'Ion Potassium (K⁺)',
    color: '#A78BFA',
    fact: "Essentiel pour transmettre le signal nerveux qui contracte les muscles de la gorge en rythme.",
    organ: 'esophagus',
  },
  bicarbonate: {
    label: 'Bicarbonate Tampon',
    color: '#E0F2FE',
    fact: "Il neutralise l'acidité pour protéger les parois délicates près de l'entrée de l'estomac.",
    organ: 'esophagus',
  },
  myosin: {
    label: 'Fibre de Myosine',
    color: '#FB7185',
    fact: "Le petit moteur microscopique qui serre et relâche les muscles pour pousser la bouchée vers le bas.",
    organ: 'esophagus',
  },
  magnesium: {
    label: 'Ion Magnésium (Mg²⁺)',
    color: '#34D399',
    fact: "Il aide les muscles de l'œsophage à se relâcher tranquillement après chaque contraction.",
    organ: 'esophagus',
  },
  enzyme_lipase: {
    label: 'Enzyme Lipase',
    color: '#FDBA74',
    fact: "Déjà libérée au fond de la gorge, elle prépare la découpe des petites graisses du repas.",
    organ: 'esophagus',
  },
  starch: {
    label: 'Grain d’Amidon',
    color: '#FCD34D',
    fact: "L'énergie de longue durée contenue dans le pain et les pommes de terre du bol alimentaire !",
    organ: 'esophagus',
  },
  fiber: {
    label: 'Fibre Végétale',
    color: '#4ADE80',
    fact: "Présente dans les légumes croquants, elle forme un filet qui aide la digestion tout le long du trajet.",
    organ: 'esophagus',
  },
  protein: {
    label: 'Chaîne de Protéines',
    color: '#F472B6',
    fact: "Des briques minuscules qui servent à réparer et construire les muscles et les cellules du corps.",
    organ: 'esophagus',
  },

  // --- MONDE 3 : L'ESTOMAC (10 trésors uniques) ---
  hydrochloric: {
    label: 'Acide Chlorhydrique (HCl)',
    color: '#A3E635',
    fact: "Un liquide très puissant produit par l'estomac pour dissoudre les aliments et éliminer les intrus.",
    organ: 'stomach',
  },
  pepsin: {
    label: 'Enzyme de Pepsine',
    color: '#4ADE80',
    fact: "La championne de l'estomac : elle découpe les protéines en petits morceaux faciles à absorber.",
    organ: 'stomach',
  },
  mucus_coat: {
    label: 'Gel de Mucus',
    color: '#2DD4BF',
    fact: "Ce manteau épais protège les parois de l'estomac pour qu'il ne se digère pas lui-même !",
    organ: 'stomach',
  },
  zinc: {
    label: 'Ion Zinc (Zn²⁺)',
    color: '#93C5FD',
    fact: "Indispensable pour fabriquer les enzymes digestives et réparer rapidement la muqueuse.",
    organ: 'stomach',
  },
  vitamin_b12: {
    label: 'Vitamine B12',
    color: '#F472B6',
    fact: "L'estomac produit une protéine spéciale pour aider le corps à capter cette vitamine précieuse.",
    organ: 'stomach',
  },
  gastrin: {
    label: 'Hormone Gastrine',
    color: '#FBBF24',
    fact: "C'est le signal d'alarme du repas qui ordonne à l'estomac de se mettre au travail.",
    organ: 'stomach',
  },
  probiotic: {
    label: 'Probiotique allié',
    color: '#34D399',
    fact: "Des micro-amis costauds capables de survivre à l'acidité pour aider tout le ventre.",
    organ: 'stomach',
  },
  iron_ion: {
    label: 'Ion Fer (Fe²⁺)',
    color: '#FB923C',
    fact: "L'acidité de l'estomac aide le corps à mieux absorber le fer des aliments.",
    organ: 'stomach',
  },
  folate: {
    label: 'Vitamine B9 (Folate)',
    color: '#C084FC',
    fact: "Une vitamine clé qui aide les nouvelles cellules du corps à se renouveler vite.",
    organ: 'stomach',
  },
  electrolyte: {
    label: 'Électrolyte vital',
    color: '#38BDF8',
    fact: "De précieux minéraux qui maintiennent l'équilibre en eau et en énergie dans tout le corps.",
    organ: 'stomach',
  },
};
