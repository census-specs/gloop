import type {LevelId, LevelRecord, SaveData} from './types';

const STORAGE_KEY = 'gloop_cellular_save_v9';
const LEGACY_KEYS = [
  'gloop_cellular_save_v8',
  'gloop_cellular_save_v7',
  'gloop_cellular_save_v6',
  'gloop_cellular_save_v5',
  'gloop_cellular_save_v4',
  'gloop_cellular_save_v3',
];

function freshRecord(): LevelRecord {
  return {completed: false, dnaCaptured: false, bestTime: null, gifts: []};
}

const ALL_LEVEL_IDS: LevelId[] = [
  'mouth_teeth',
  'mouth_tongue',
  'mouth_slide',
  'mouth_tonsils',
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
  'eso_glide',
  'eso_waves',
  'eso_torrent',
  'eso_bolus',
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
  'proto_slime',
];

export function createFreshSave(muted = false): SaveData {
  const levels = {} as Record<LevelId, LevelRecord>;
  for (const id of ALL_LEVEL_IDS) {
    levels[id] = freshRecord();
  }
  return {
    version: 9,
    levels,
    readSigns: [],
    talkedNpcs: [],
    collectedGifts: [],
    hasPlasmaShield: false,
    totalMicrobes: 0,
    muted,
  };
}

function hydrateSave(parsed: Partial<SaveData>, mutedFallback = false): SaveData {
  const fresh = createFreshSave(mutedFallback);
  const levels = {...fresh.levels};
  for (const id of ALL_LEVEL_IDS) {
    levels[id] = {
      ...fresh.levels[id],
      ...(parsed.levels?.[id] ?? {}),
    };
  }
  return {
    ...fresh,
    ...parsed,
    version: 9,
    levels,
    readSigns: Array.isArray(parsed.readSigns) ? parsed.readSigns : [],
    talkedNpcs: Array.isArray(parsed.talkedNpcs) ? parsed.talkedNpcs : [],
    collectedGifts: Array.isArray(parsed.collectedGifts) ? parsed.collectedGifts : [],
    hasPlasmaShield: Boolean(parsed.hasPlasmaShield),
    totalMicrobes: typeof parsed.totalMicrobes === 'number' ? parsed.totalMicrobes : 0,
    muted: Boolean(parsed.muted ?? mutedFallback),
  };
}

export function loadSave(): SaveData {
  if (typeof window === 'undefined') return createFreshSave();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      if (parsed && typeof parsed === 'object' && parsed.version === 9) {
        return hydrateSave(parsed);
      }
    }
    for (const oldKey of LEGACY_KEYS) {
      const oldRaw = window.localStorage.getItem(oldKey);
      if (!oldRaw) continue;
      const oldParsed = JSON.parse(oldRaw) as Partial<SaveData>;
      if (oldParsed && typeof oldParsed === 'object' && oldParsed.levels) {
        const migrated = hydrateSave(oldParsed);
        writeSave(migrated);
        return migrated;
      }
      return createFreshSave(Boolean(oldParsed?.muted));
    }
    return createFreshSave();
  } catch {
    return createFreshSave();
  }
}

export function writeSave(save: SaveData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Stockage indisponible
  }
}
