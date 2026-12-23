import {
  BookOpen,
  Bug,
  Dna,
  Flame,
  Gamepad2,
  Heart,
  Map,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {AnatomyCodexModal} from './components/AnatomyCodexModal';
import {BioGiftIcon} from './components/BioGiftIcon';
import {BodyWorldMap} from './components/BodyWorldMap';
import {ComicDialogueBubble, ComicThoughtBubble} from './components/ComicBubble';
import {OrganEsophagusMap} from './components/OrganEsophagusMap';
import {OrganMouthMap} from './components/OrganMouthMap';
import {OrganStomachMap} from './components/OrganStomachMap';
import {OfflineIndicator, PWAInstallButton} from './components/PWAInstallButton';
import {TouchControls} from './components/TouchControls';
import {GloopCellularEngine} from './game/engine';
import {ESOPHAGUS_LEVEL_LIST, MOUTH_LEVEL_LIST, STOMACH_LEVEL_LIST} from './game/levels';
import type {HudSnapshot} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  organId: 'mouth',
  levelId: 'mouth_teeth',
  levelMode: 'platformer',
  finishKind: 'dna',
  scrollSpeed: 0,
  worldLabel: '1-1',
  levelIndex: 1,
  levelTitle: 'Les Dents de lait',
  levelSubtitle: 'Dents mobiles & salive glissante',
  progress: 0,
  lives: 3,
  maxLives: 5,
  hp: 3,
  maxHp: 3,
  onSaliva: false,
  puddleActive: false,
  puffing: false,
  air: 1,
  airRefillFlash: 0,
  acidShieldTime: 0,
  acidShieldMax: 7.5,
  poisoned: false,
  poisonTimer: 0,
  paralyzedTimer: 0,
  slowMalusTimer: 0,
  reverseMalusTimer: 0,
  clinging: false,
  bounceTier: 0,
  hasPlasmaShield: false,
  pearlsCount: 0,
  totalPearls: 0,
  giftsCollected: [],
  levelGifts: [
    {id: 't-gift-calcium', kind: 'calcium', label: 'Cristal de Calcium', color: '#FFF4E6', collected: false},
    {id: 't-gift-fluoride', kind: 'fluoride', label: 'Perle de Fluor', color: '#7CF2D4', collected: false},
    {id: 't-gift-atp', kind: 'atp', label: "Molécule d'ATP", color: '#FFD147', collected: false},
  ],
  microbesCount: 0,
  stompedCount: 0,
  comboCount: 0,
  elapsedSeconds: 0,
  dnaCount: 0,
  totalDna: MOUTH_LEVEL_LIST.length,
  esophagusDoneCount: 0,
  esophagusTotalCount: ESOPHAGUS_LEVEL_LIST.length,
  stomachDoneCount: 0,
  stomachTotalCount: STOMACH_LEVEL_LIST.length,
  dnaCaptureProgress: 0,
  bolusTrapProgress: 0,
  interactHint: null,
  dialogue: null,
  thoughtBubble: null,
  toast: null,
  readSigns: [],
  allCollectedGifts: [],
  levelsMeta: {
    mouth_teeth: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_tongue: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_slide: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_tonsils: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_fissures: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_maze_gums: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_nerves: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_papillae_run: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_tartar: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_maze_palate: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_cheek_shaft: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_currents: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_split_jaws: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_electric_rush: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_maze_molar: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_bitter_hall: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_uvula: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_maze_abyss: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    mouth_citadel: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    eso_glide: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    eso_waves: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    eso_torrent: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    eso_bolus: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    st_cardia: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    st_lakes: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    st_crushers: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    st_spores: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    st_vertical: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    st_rapids: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    st_ruins: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    st_mill: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    st_gauntlet: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
    st_pylorus: {completed: false, dnaCaptured: false, bestTime: null, gifts: []},
  },
  muted: false,
  showTouchControls: true,
  hasNextLevel: true,
};

function formatTime(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GloopCellularEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [showCodex, setShowCodex] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GloopCellularEngine(canvas, (snap) => setHud(snap));
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleOpenCodex = () => {
    setShowCodex(true);
    if (hud.phase === 'playing') engineRef.current?.setPhase('paused');
  };

  const handleCloseCodex = () => {
    setShowCodex(false);
    if (hud.phase === 'paused') engineRef.current?.setPhase('playing');
  };

  const inGameplay =
    hud.phase === 'playing' ||
    hud.phase === 'paused' ||
    hud.phase === 'capturing_dna' ||
    hud.phase === 'bolus_trap' ||
    hud.phase === 'level_complete' ||
    hud.phase === 'game_over';

  const currentOrganList =
    hud.organId === 'stomach'
      ? STOMACH_LEVEL_LIST
      : hud.organId === 'esophagus'
      ? ESOPHAGUS_LEVEL_LIST
      : MOUTH_LEVEL_LIST;
  const currentOrganName =
    hud.organId === 'stomach'
      ? "L'Estomac"
      : hud.organId === 'esophagus'
      ? "L'Œsophage"
      : 'La Bouche';
  const currentOrganMapPhase =
    hud.organId === 'stomach'
      ? 'stomach_map'
      : hud.organId === 'esophagus'
      ? 'esophagus_map'
      : 'organ_map';

  const nextLevelEntry = (() => {
    const idx = currentOrganList.findIndex((l) => l.id === hud.levelId);
    return idx >= 0 && idx + 1 < currentOrganList.length ? currentOrganList[idx + 1] : null;
  })();

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#5F1A3B] select-none">
      <canvas ref={canvasRef} className="block w-full h-full" />

      <OfflineIndicator />

      {/* --- ÉCRAN D'ACCUEIL PLEIN ÉCRAN ANIMÉ --- */}
      {hud.phase === 'title' && (
        <div className="fixed inset-0 z-20 flex flex-col items-center justify-between p-5 pt-safe pb-safe overflow-hidden">
          <img
            src="/src/assets/images/title_hero_mouth_1797937974190.jpg"
            alt="Univers buccal coloré"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#491B3A]/40 via-[#491B3A]/15 to-[#2A1123]/72 pointer-events-none" />

          {/* Bulles flottantes douces en décor */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <span className="absolute left-[10%] top-[22%] w-12 h-12 rounded-full bg-[#7CF2D4]/30 border-2 border-white/40 animate-float-slow" />
            <span className="absolute right-[12%] top-[28%] w-8 h-8 rounded-full bg-[#FFE066]/35 border-2 border-white/40 animate-float-slow" />
            <span className="absolute left-[18%] bottom-[26%] w-10 h-10 rounded-full bg-[#5CE67A]/30 border-2 border-white/40 animate-float-slow" />
            <span className="absolute right-[16%] bottom-[30%] w-14 h-14 rounded-full bg-[#C084FC]/30 border-2 border-white/35 animate-float-slow" />
          </div>

          {/* Barre supérieure ultra sobre */}
          <div className="relative z-10 w-full max-w-5xl flex items-center justify-between gap-3">
            <span className="rounded-full bg-[#2A1123]/45 px-3 py-1.5 font-display text-xs sm:text-sm font-bold text-[#FFF4EC] tabular-nums backdrop-blur-sm">
              {hud.dnaCount}/{hud.totalDna} ADN · {hud.esophagusDoneCount}/{hud.esophagusTotalCount} Œso · {hud.stomachDoneCount}/{hud.stomachTotalCount} Estomac · {hud.allCollectedGifts.length}/34 trésors
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                aria-label={hud.muted ? 'Activer le son' : 'Couper le son'}
                className="min-w-[44px] min-h-[44px] rounded-2xl border-[3px] border-[#2A1123] bg-[#FFF4EC] text-[#2A1123] flex items-center justify-center comic-shadow-sm comic-press cursor-pointer"
              >
                {hud.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
              <PWAInstallButton compact />
            </div>
          </div>

          {/* Centre focal : Mascotte Gloop + Titre GLOOP */}
          <div className="relative z-10 flex flex-col items-center text-center animate-pop-in">
            <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-[2.2rem] border-4 border-[#2A1123] bg-[#F48C86] overflow-hidden comic-shadow-lg animate-float-slow">
              <img
                src="/src/assets/images/gloop_app_icon_1797933499299.jpg"
                alt="Gloop la gelée extraterrestre"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <h1 className="mt-4 font-display text-6xl sm:text-7xl font-bold tracking-tight text-[#5CE67A] text-stroke-ink-lg leading-none">
              GLOOP
            </h1>
            <p className="mt-2 font-display text-lg sm:text-2xl font-bold text-[#FFF4EC] text-stroke-ink">
              Aventure dans le corps humain
            </p>
          </div>

          {/* Zone basse pouce : 1 CTA fort Jouer + raccourci Carnet */}
          <div className="relative z-10 w-full max-w-xs flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => engineRef.current?.setPhase('body_map')}
              className="w-full min-h-[60px] rounded-3xl border-4 border-[#2A1123] bg-[#5CE67A] hover:bg-[#72F08E] text-[#2A1123] font-display text-2xl font-bold flex items-center justify-center gap-2.5 comic-shadow-lg comic-press cursor-pointer"
            >
              <Play className="w-6 h-6 fill-current" />
              Jouer
            </button>

            <button
              type="button"
              onClick={() => setShowCodex(true)}
              className="min-h-[44px] px-5 rounded-2xl border-[3px] border-[#2A1123] bg-[#FFF4EC] hover:bg-white text-[#2A1123] font-display text-sm font-bold flex items-center gap-2 comic-shadow-sm comic-press cursor-pointer"
            >
              <BookOpen className="w-4 h-4 stroke-[2.6]" />
              Carnet du corps humain
            </button>
          </div>
        </div>
      )}

      {/* --- CARTE DU MONDE : SILHOUETTE DU GARÇON EN TRANSPARENCE --- */}
      {hud.phase === 'body_map' && (
        <BodyWorldMap
          levelsMeta={hud.levelsMeta}
          dnaCount={hud.dnaCount}
          totalDna={hud.totalDna}
          giftsFoundCount={hud.allCollectedGifts.length}
          totalGiftsCount={34}
          onBackTitle={() => engineRef.current?.setPhase('title')}
          onOpenOrgan={(organId) =>
            engineRef.current?.setPhase(
              organId === 'stomach'
                ? 'stomach_map'
                : organId === 'esophagus'
                ? 'esophagus_map'
                : 'organ_map'
            )
          }
          onOpenCodex={() => setShowCodex(true)}
        />
      )}

      {/* --- CARTE INTÉRIEURE : MONDE 1 « LA BOUCHE » (4 NIVEAUX) --- */}
      {hud.phase === 'organ_map' && (
        <OrganMouthMap
          levelsMeta={hud.levelsMeta}
          allCollectedGifts={hud.allCollectedGifts}
          onBackBodyMap={() => engineRef.current?.setPhase('body_map')}
          onStartLevel={(levelId) => engineRef.current?.startLevel(levelId, true)}
          onOpenCodex={() => setShowCodex(true)}
        />
      )}

      {/* --- CARTE INTÉRIEURE : MONDE 2 « L'ŒSOPHAGE » (3 COURANTS + BOL ALIMENTAIRE) --- */}
      {hud.phase === 'esophagus_map' && (
        <OrganEsophagusMap
          levelsMeta={hud.levelsMeta}
          allCollectedGifts={hud.allCollectedGifts}
          onBackBodyMap={() => engineRef.current?.setPhase('body_map')}
          onStartLevel={(levelId) => engineRef.current?.startLevel(levelId, true)}
          onOpenCodex={() => setShowCodex(true)}
        />
      )}

      {/* --- CARTE INTÉRIEURE : MONDE 3 « L'ESTOMAC » (10 ÉTAPES UNIQUES) --- */}
      {hud.phase === 'stomach_map' && (
        <OrganStomachMap
          levelsMeta={hud.levelsMeta}
          allCollectedGifts={hud.allCollectedGifts}
          onBackBodyMap={() => engineRef.current?.setPhase('body_map')}
          onStartLevel={(levelId) => engineRef.current?.startLevel(levelId, true)}
          onOpenCodex={() => setShowCodex(true)}
        />
      )}

      {/* --- HUD EN JEU --- */}
      {inGameplay && (
        <header className="pointer-events-none fixed top-0 inset-x-0 z-30 flex items-start justify-between gap-2 px-3 pt-safe pl-safe pr-safe">
          <div className="pointer-events-auto flex flex-col gap-1.5">
            <div className="hud-panel flex items-center gap-2 rounded-2xl border-[3px] border-[#2A1123] px-2.5 py-1.5 comic-shadow-sm">
              {/* Vies restantes (mini icône Gloop + compteur) */}
              <div
                className="flex items-center gap-1 shrink-0"
                aria-label={`Vies restantes : ${hud.lives} sur ${hud.maxLives}`}
              >
                <span
                  aria-hidden="true"
                  className="relative w-[19px] h-[16px] rounded-[58%_52%_48%_46%] border-2 border-[#0C3B4D] bg-[#2AE4DA]/80 flex items-center justify-center gap-[2px] shadow-[inset_0_2px_2px_rgba(224,255,255,0.85)]"
                >
                  <span className="w-[3px] h-[3.5px] rounded-full bg-[#0B2B66]" />
                  <span className="w-[3px] h-[3.5px] rounded-full bg-[#0B2B66]" />
                </span>
                <span className="hud-pill rounded-lg bg-[#5CE67A]/35 px-1.5 py-0.5 font-display text-xs sm:text-sm font-bold text-[#2A1123] tabular-nums">
                  ×{hud.lives}
                </span>
              </div>

              <span className="text-[#2A1123]/25 font-bold" aria-hidden="true">·</span>

              {/* Cœurs de santé */}
              <div className="flex items-center gap-0.5 shrink-0" aria-label={`Cœurs : ${hud.hp} sur ${hud.maxHp}`}>
                {Array.from({length: hud.maxHp}).map((_, i) => (
                  <Heart
                    key={i}
                    className={`w-4 h-4 stroke-[2.5] drop-shadow-[0_1px_0_rgba(42,17,35,0.4)] ${
                      i < hud.hp
                        ? `fill-[#E8486B] text-[#2A1123] ${hud.hp === 1 ? 'hud-heart-low' : ''}`
                        : 'fill-[#E8CFC8] text-[#7C4B5E]'
                    }`}
                  />
                ))}
              </div>

              {/* Jauge d'air juste à côté de la santé */}
              <div
                aria-label={`Air : ${Math.round(hud.air * 100)} %`}
                style={{transform: `scale(${1 + hud.airRefillFlash * 0.08})`}}
                className="flex items-center gap-1 shrink-0 transition-transform duration-150"
              >
                <Wind
                  className={`w-3.5 h-3.5 stroke-[2.6] ${
                    hud.air < 0.25 ? 'text-[#E8486B] animate-pulse' : 'text-[#0E7490]'
                  }`}
                />
                <div className="w-[54px] sm:w-[68px] h-3 rounded-full border-2 border-[#2A1123] bg-[#D8F3FA] overflow-hidden">
                  <div
                    style={{width: `${Math.round(Math.max(0, Math.min(1, hud.air)) * 100)}%`}}
                    className={`h-full rounded-full transition-[width] duration-75 ${
                      hud.airRefillFlash > 0.2
                        ? 'bg-[#FFFFFF]'
                        : hud.air < 0.25
                        ? 'bg-[#FF5D73]'
                        : 'bg-gradient-to-r from-[#7DD3FC] to-[#0EA5E9]'
                    }`}
                  />
                </div>
              </div>

              <span className="text-[#2A1123]/25 font-bold" aria-hidden="true">·</span>
              <span className="hud-pill flex items-center gap-1 rounded-lg bg-[#FF9F43]/25 px-1.5 py-0.5 font-display text-xs sm:text-sm font-bold text-[#2A1123] tabular-nums">
                <Bug className="w-3.5 h-3.5 fill-[#FF9F43] text-[#2A1123]" />
                {hud.microbesCount}
              </span>
              <span className="hidden sm:inline text-[#2A1123]/25 font-bold" aria-hidden="true">·</span>
              <div className="hidden sm:flex items-center gap-0.5">
                {hud.levelGifts.map((g) => (
                  <BioGiftIcon key={g.id} kind={g.kind} collected={g.collected} size={17} />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#2A1123] bg-[#2A1123]/80 px-2 py-1 w-[198px] sm:w-[235px]">
              <span
                className="hud-pill rounded-md px-1.5 py-0.5 font-display text-[10px] font-bold text-[#2A1123] shrink-0"
                style={{
                  backgroundColor:
                    hud.organId === 'stomach'
                      ? '#A3E635'
                      : hud.organId === 'esophagus'
                        ? '#FF9F43'
                        : '#5CE67A',
                }}
              >
                {hud.worldLabel}
              </span>
              <div className="relative flex-1 h-2 rounded-full bg-white/25 overflow-hidden">
                <div
                  style={{width: `${Math.round(hud.progress * 100)}%`}}
                  className={`hud-progress-stripes h-full rounded-full transition-[width] duration-150 ${
                    hud.finishKind === 'dna'
                      ? 'bg-gradient-to-r from-[#C084FC] to-[#7C3AED]'
                      : hud.finishKind === 'bolus_trap' || hud.finishKind === 'bolus_exit'
                        ? 'bg-gradient-to-r from-[#FCD34D] to-[#D97706]'
                        : hud.finishKind === 'stomach_exit'
                          ? 'bg-gradient-to-r from-[#A3E635] to-[#15803D]'
                          : 'bg-gradient-to-r from-[#7DD3FC] to-[#0284C7]'
                  }`}
                />
              </div>
              {hud.finishKind === 'dna' ? (
                <Dna className="w-3.5 h-3.5 text-[#FFD147] shrink-0" />
              ) : hud.finishKind === 'bolus_trap' ? (
                <Flame className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
              ) : hud.finishKind === 'bolus_exit' || hud.finishKind === 'stomach_exit' ? (
                <Sparkles className="w-3.5 h-3.5 text-[#A3E635] shrink-0" />
              ) : (
                <Wind className="w-3.5 h-3.5 text-[#7DD3FC] shrink-0" />
              )}
            </div>

            {(hud.acidShieldTime > 0 ||
              hud.poisoned ||
              hud.paralyzedTimer > 0 ||
              hud.slowMalusTimer > 0 ||
              hud.reverseMalusTimer > 0) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {hud.acidShieldTime > 0 && (
                  <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#2A1123] bg-[#CCFBF1] px-2 py-1 comic-shadow-sm">
                    <Shield className="w-3.5 h-3.5 text-[#0F766E] fill-[#2DD4BF] shrink-0" />
                    <div className="w-16 h-2.5 rounded-full border-2 border-[#2A1123] bg-white overflow-hidden">
                      <div
                        style={{width: `${Math.round((hud.acidShieldTime / Math.max(0.1, hud.acidShieldMax)) * 100)}%`}}
                        className="h-full bg-[#14B8A6] transition-[width] duration-75"
                      />
                    </div>
                    <span className="font-display text-[11px] font-bold text-[#0F766E] tabular-nums">
                      {Math.ceil(hud.acidShieldTime)}s
                    </span>
                  </div>
                )}
                {hud.poisoned && (
                  <div className="flex items-center gap-1 rounded-xl border-2 border-[#2A1123] bg-[#A855F7] px-2 py-1 text-white comic-shadow-sm animate-pulse">
                    <Skull className="w-3.5 h-3.5 stroke-[2.6] shrink-0" />
                    <span className="font-display text-[11px] font-bold tabular-nums">
                      Poison {Math.ceil(Math.max(0, hud.poisonTimer))}s
                    </span>
                  </div>
                )}
                {hud.paralyzedTimer > 0 && (
                  <div className="flex items-center gap-1 rounded-xl border-2 border-[#2A1123] bg-[#FDE047] px-2 py-1 text-[#2A1123] comic-shadow-sm animate-pulse">
                    <Zap className="w-3.5 h-3.5 stroke-[2.8] shrink-0" />
                    <span className="font-display text-[11px] font-bold">
                      Paralysé
                    </span>
                  </div>
                )}
                {hud.slowMalusTimer > 0 && (
                  <div className="flex items-center gap-1 rounded-xl border-2 border-[#2A1123] bg-[#CBD5E1] px-2 py-1 text-[#1E293B] comic-shadow-sm">
                    <span className="font-display text-[11px] font-bold tabular-nums">
                      Ralenti {Math.ceil(hud.slowMalusTimer)}s
                    </span>
                  </div>
                )}
                {hud.reverseMalusTimer > 0 && (
                  <div className="flex items-center gap-1 rounded-xl border-2 border-[#2A1123] bg-[#E879F9] px-2 py-1 text-[#2A1123] comic-shadow-sm">
                    <span className="font-display text-[11px] font-bold tabular-nums">
                      Inversé {Math.ceil(hud.reverseMalusTimer)}s
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleOpenCodex}
              aria-label="Ouvrir le carnet"
              className="w-[44px] h-[44px] rounded-2xl border-[3px] border-[#2A1123] bg-[#FFF4EC] text-[#2A1123] flex items-center justify-center comic-shadow-sm comic-press cursor-pointer"
            >
              <BookOpen className="w-5 h-5 stroke-[2.4]" />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleTouchControls()}
              aria-label="Afficher ou masquer les boutons tactiles"
              className={`hidden md:flex w-[44px] h-[44px] rounded-2xl border-[3px] border-[#2A1123] items-center justify-center comic-shadow-sm comic-press cursor-pointer ${
                hud.showTouchControls ? 'bg-[#4DD0C4] text-[#2A1123]' : 'bg-[#FFF4EC] text-[#2A1123]'
              }`}
            >
              <Gamepad2 className="w-5 h-5 stroke-[2.4]" />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleMute()}
              aria-label={hud.muted ? 'Activer le son' : 'Couper le son'}
              className="w-[44px] h-[44px] rounded-2xl border-[3px] border-[#2A1123] bg-[#FFF4EC] text-[#2A1123] flex items-center justify-center comic-shadow-sm comic-press cursor-pointer"
            >
              {hud.muted ? <VolumeX className="w-5 h-5 stroke-[2.4]" /> : <Volume2 className="w-5 h-5 stroke-[2.4]" />}
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.setPhase('paused')}
              aria-label="Mettre en pause"
              className="w-[44px] h-[44px] rounded-2xl border-[3px] border-[#2A1123] bg-[#FFD8C9] text-[#2A1123] flex items-center justify-center comic-shadow-sm comic-press cursor-pointer"
            >
              <Pause className="w-5 h-5 stroke-[2.6]" />
            </button>
          </div>
        </header>
      )}

      {/* --- TOAST DE DÉCOUVERTE --- */}
      {hud.phase === 'playing' && hud.toast && (
        <div
          key={hud.toast.id}
          className="pointer-events-none fixed top-[82px] left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-sm rounded-2xl border-[3px] border-[#2A1123] bg-[#FFF4EC] px-4 py-2 text-center comic-shadow-sm animate-pop-in"
        >
          <p className="font-display text-sm font-bold text-[#2A1123] flex items-center justify-center gap-1.5">
            <span
              style={{backgroundColor: hud.toast.accent}}
              className="w-3 h-3 rounded-full border-2 border-[#2A1123] shrink-0"
            />
            {hud.toast.title}
          </p>
          {hud.toast.subtitle && (
            <p className="text-[11px] font-bold text-[#6E344D] mt-0.5 leading-tight">
              {hud.toast.subtitle}
            </p>
          )}
        </div>
      )}

      {/* --- PENSÉE DE GLOOP (BULLE BD BLANCHE AU-DESSUS DE LUI) --- */}
      {hud.phase === 'playing' && hud.thoughtBubble && !hud.dialogue && (
        <ComicThoughtBubble
          text={hud.thoughtBubble.text}
          anchor={hud.thoughtBubble.anchor}
        />
      )}

      {/* --- DIALOGUE & PLAQUES (BULLE BD BLANCHE ANCRÉE SUR L'ORATEUR) --- */}
      {hud.phase === 'playing' && hud.dialogue && (
        <ComicDialogueBubble
          dialogue={hud.dialogue}
          onAdvance={() => engineRef.current?.advanceDialogue()}
        />
      )}

      {/* --- CONTRÔLES TACTILES --- */}
      {hud.phase === 'playing' && !hud.dialogue && hud.showTouchControls && (
        <TouchControls
          mode={hud.levelMode}
          puddleActive={hud.puddleActive}
          puffing={hud.puffing}
          clinging={hud.clinging}
          interactHint={hud.interactHint}
          onMove={(x, y) => engineRef.current?.setJoystick(x, y)}
          onJump={(held, just) => engineRef.current?.setJump(held, just)}
          onPuddleHeld={(held) => engineRef.current?.setPuddleHeld(held)}
          onInteract={() => engineRef.current?.triggerInteract()}
        />
      )}

      {/* --- MENU PAUSE --- */}
      {hud.phase === 'paused' && !showCodex && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#2A1123]/65 backdrop-blur-xs p-4">
          <div className="w-full max-w-xs rounded-3xl border-4 border-[#2A1123] bg-[#FFF4EC] p-6 text-center comic-shadow-lg animate-pop-in">
            <p className="text-xs font-extrabold text-[#7C2641]">
              {currentOrganName} · {hud.worldLabel}
            </p>
            <h2 className="font-display text-3xl font-bold text-[#2A1123] leading-tight">
              Pause
            </h2>
            <p className="mt-0.5 text-xs font-extrabold text-[#7C4B5E] tabular-nums">
              {hud.levelTitle} · {formatTime(hud.elapsedSeconds)}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.setPhase('playing')}
                className="w-full min-h-[48px] rounded-2xl border-[3px] border-[#2A1123] bg-[#5CE67A] font-display text-lg font-bold text-[#2A1123] comic-shadow-sm comic-press cursor-pointer"
              >
                Reprendre
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.startLevel(hud.levelId)}
                className="w-full min-h-[44px] rounded-2xl border-[3px] border-[#2A1123] bg-[#FFD8C9] font-display text-sm font-bold text-[#2A1123] flex items-center justify-center gap-1.5 comic-shadow-sm comic-press cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 stroke-[2.6]" />
                Recommencer le niveau
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.setPhase(currentOrganMapPhase)}
                className="w-full min-h-[44px] rounded-2xl border-[3px] border-[#2A1123] bg-white font-display text-sm font-bold text-[#2A1123] flex items-center justify-center gap-1.5 comic-shadow-sm comic-press cursor-pointer"
              >
                <Map className="w-4 h-4 stroke-[2.6]" />
                Carte de {currentOrganName}
              </button>
              <button
                type="button"
                onClick={handleOpenCodex}
                className="w-full min-h-[44px] rounded-2xl border-[3px] border-[#2A1123] bg-white font-display text-sm font-bold text-[#2A1123] flex items-center justify-center gap-1.5 comic-shadow-sm comic-press cursor-pointer"
              >
                <BookOpen className="w-4 h-4 stroke-[2.6]" />
                Carnet du corps
              </button>

              <div className="flex items-center justify-center gap-4 pt-1 text-xs font-extrabold text-[#7C2641]">
                <button
                  type="button"
                  onClick={() => engineRef.current?.setPhase('body_map')}
                  className="underline underline-offset-2 cursor-pointer"
                >
                  Carte du corps
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.setPhase('title')}
                  className="underline underline-offset-2 cursor-pointer"
                >
                  Accueil
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- FIN DE NIVEAU : ADN / VALVE / PIÈGE DU BOL / ÉVASION --- */}
      {hud.phase === 'level_complete' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1123]/72 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl border-4 border-[#2A1123] bg-[#FFF4EC] p-6 text-center comic-shadow-lg animate-pop-in">
            <div
              className={`mx-auto mb-3 w-16 h-16 rounded-2xl border-4 border-[#2A1123] flex items-center justify-center comic-shadow-sm ${
                hud.finishKind === 'dna'
                  ? 'bg-gradient-to-br from-[#C084FC] to-[#6B21A8]'
                  : hud.finishKind === 'bolus_trap'
                  ? 'bg-gradient-to-br from-[#FBBF24] to-[#B45309]'
                  : hud.finishKind === 'bolus_exit' || hud.finishKind === 'stomach_exit'
                  ? 'bg-gradient-to-br from-[#A3E635] to-[#15803D]'
                  : 'bg-gradient-to-br from-[#38BDF8] to-[#0369A1]'
              }`}
            >
              {hud.finishKind === 'dna' ? (
                <Dna className="w-9 h-9 text-[#FFD147] stroke-[2.6]" />
              ) : hud.finishKind === 'bolus_trap' ? (
                <Flame className="w-9 h-9 text-white stroke-[2.6]" />
              ) : hud.finishKind === 'bolus_exit' || hud.finishKind === 'stomach_exit' ? (
                <Sparkles className="w-9 h-9 text-[#FEF08A] stroke-[2.6]" />
              ) : (
                <Wind className="w-9 h-9 text-white stroke-[2.6]" />
              )}
            </div>
            <p className="text-xs font-extrabold text-[#6B21A8]">
              {currentOrganName} · {hud.worldLabel}
            </p>
            <h2 className="font-display text-3xl font-bold text-[#2A1123] leading-tight">
              {hud.finishKind === 'dna'
                ? 'ADN capturé !'
                : hud.finishKind === 'bolus_trap'
                ? 'Piégé dans le bol !'
                : hud.finishKind === 'bolus_exit'
                ? 'Bol échappé !'
                : hud.finishKind === 'stomach_exit'
                ? hud.levelId === 'st_pylorus'
                  ? 'Estomac vaincu !'
                  : 'Étape réussie !'
                : 'Passage franchi !'}
            </h2>
            <p className="mt-1 text-sm font-bold text-[#6E344D]">
              {hud.finishKind === 'dna'
                ? nextLevelEntry
                  ? `+1 vie ! Noyau de ${hud.levelTitle} absorbé (${hud.dnaCount}/${hud.totalDna} ADN)`
                  : `+1 vie ! Monde 1 terminé ! Direction L'Œsophage !`
                : hud.finishKind === 'bolus_trap'
                ? "Tu es embarqué dans le bol alimentaire du garçon ! Trouve la sortie pour survivre."
                : hud.finishKind === 'bolus_exit'
                ? "Bravo ! Tu as échappé au bol alimentaire. Direction les acides de L'Estomac !"
                : hud.finishKind === 'stomach_exit'
                ? nextLevelEntry
                  ? `Bravo ! Cap sur ${nextLevelEntry.worldLabel} · ${nextLevelEntry.title}.`
                  : "Incroyable ! Tu as franchi le Pylore et survécu aux 10 épreuves de L'Estomac !"
                : `Bien esquivé ! Le courant va devenir encore plus rapide dans ${nextLevelEntry?.title ?? 'la suite'}.`}
            </p>

            <div className="mt-3 flex items-center justify-center gap-2.5">
              {hud.levelGifts.map((g) => (
                <div
                  key={g.id}
                  className="w-11 h-11 rounded-xl border-[3px] border-[#2A1123] bg-white flex items-center justify-center comic-shadow-sm"
                  title={g.label}
                >
                  <BioGiftIcon kind={g.kind} collected={g.collected} size={24} />
                </div>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border-[3px] border-[#2A1123] bg-white p-3 tabular-nums">
              <div>
                <p className="font-display text-lg font-bold text-[#2A1123]">
                  {hud.microbesCount}
                </p>
                <p className="text-[11px] font-bold text-[#7C4B5E]">Microbes</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold text-[#2A1123]">
                  {hud.stompedCount}
                </p>
                <p className="text-[11px] font-bold text-[#7C4B5E]">Rebonds</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold text-[#2A1123]">
                  {formatTime(hud.elapsedSeconds)}
                </p>
                <p className="text-[11px] font-bold text-[#7C4B5E]">Temps</p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              {nextLevelEntry ? (
                <button
                  type="button"
                  onClick={() => engineRef.current?.startNextLevel()}
                  className={`w-full min-h-[52px] rounded-2xl border-[3px] border-[#2A1123] font-display text-lg font-bold text-[#2A1123] comic-shadow-sm comic-press cursor-pointer ${
                    hud.finishKind === 'bolus_trap' ? 'bg-[#FBBF24]' : 'bg-[#5CE67A]'
                  }`}
                >
                  {hud.finishKind === 'bolus_trap'
                    ? 'Sortir du bol (2-4)'
                    : `Suivant : ${nextLevelEntry.worldLabel} ${nextLevelEntry.title}`}
                </button>
              ) : hud.organId === 'mouth' ? (
                <button
                  type="button"
                  onClick={() => engineRef.current?.setPhase('esophagus_map')}
                  className="w-full min-h-[52px] rounded-2xl border-[3px] border-[#2A1123] bg-[#FF9F43] font-display text-lg font-bold text-[#2A1123] comic-shadow-sm comic-press cursor-pointer"
                >
                  Entrer dans L'Œsophage
                </button>
              ) : hud.organId === 'esophagus' ? (
                <button
                  type="button"
                  onClick={() => engineRef.current?.setPhase('stomach_map')}
                  className="w-full min-h-[52px] rounded-2xl border-[3px] border-[#2A1123] bg-[#A3E635] font-display text-lg font-bold text-[#2A1123] comic-shadow-sm comic-press cursor-pointer"
                >
                  Entrer dans L'Estomac
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => engineRef.current?.setPhase('body_map')}
                  className="w-full min-h-[52px] rounded-2xl border-[3px] border-[#2A1123] bg-[#5CE67A] font-display text-lg font-bold text-[#2A1123] comic-shadow-sm comic-press cursor-pointer"
                >
                  Retour à la carte du corps
                </button>
              )}
              <button
                type="button"
                onClick={() => engineRef.current?.setPhase(currentOrganMapPhase)}
                className="w-full min-h-[44px] rounded-2xl border-[3px] border-[#2A1123] bg-[#FFD8C9] font-display text-sm font-bold text-[#2A1123] comic-shadow-sm comic-press cursor-pointer"
              >
                Carte de {currentOrganName}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.startLevel(hud.levelId)}
                className="mt-0.5 text-xs font-extrabold text-[#7C2641] underline underline-offset-2 cursor-pointer"
              >
                Rejouer ce niveau
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- ÉCRAN GAME OVER (3 VIES ÉPUISÉES) --- */}
      {hud.phase === 'game_over' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1123]/80 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl border-4 border-[#2A1123] bg-[#FFF4EC] p-6 text-center comic-shadow-lg animate-pop-in">
            <div className="mx-auto mb-3 w-16 h-16 rounded-2xl border-4 border-[#2A1123] bg-[#E8486B] flex items-center justify-center comic-shadow-sm">
              <Skull className="w-9 h-9 text-white stroke-[2.4]" />
            </div>
            <p className="text-xs font-extrabold text-[#9F1239]">
              {currentOrganName} · {hud.worldLabel}
            </p>
            <h2 className="font-display text-3xl font-bold text-[#2A1123] leading-tight">
              Plus de vies !
            </h2>
            <p className="mt-1 text-sm font-bold text-[#6E344D]">
              Tu as épuisé tes 3 vies. Tes trésors et tes fiches restent sauvegardés !
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border-[3px] border-[#2A1123] bg-white p-3 tabular-nums">
              <div>
                <p className="font-display text-lg font-bold text-[#2A1123]">
                  {hud.microbesCount}
                </p>
                <p className="text-[11px] font-bold text-[#7C4B5E]">Microbes</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold text-[#2A1123]">
                  {hud.stompedCount}
                </p>
                <p className="text-[11px] font-bold text-[#7C4B5E]">Rebonds</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold text-[#2A1123]">
                  {formatTime(hud.elapsedSeconds)}
                </p>
                <p className="text-[11px] font-bold text-[#7C4B5E]">Temps</p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.restartWorld()}
                className="w-full min-h-[54px] rounded-2xl border-[3.5px] border-[#2A1123] bg-[#5CE67A] hover:bg-[#72F08E] font-display text-lg font-bold text-[#2A1123] flex items-center justify-center gap-2 comic-shadow-sm comic-press cursor-pointer"
              >
                <RotateCcw className="w-5 h-5 stroke-[2.6]" />
                Recommencer {currentOrganName} ({currentOrganList[0]?.worldLabel ?? '1-1'})
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.setPhase(currentOrganMapPhase)}
                className="w-full min-h-[44px] rounded-2xl border-[3px] border-[#2A1123] bg-[#FFD8C9] font-display text-sm font-bold text-[#2A1123] comic-shadow-sm comic-press cursor-pointer"
              >
                Carte de {currentOrganName}
              </button>
              <div className="flex items-center justify-center gap-4 pt-1 text-xs font-extrabold text-[#7C2641]">
                <button
                  type="button"
                  onClick={() => engineRef.current?.setPhase('body_map')}
                  className="underline underline-offset-2 cursor-pointer"
                >
                  Carte du corps
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.setPhase('title')}
                  className="underline underline-offset-2 cursor-pointer"
                >
                  Accueil
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showCodex && (
        <AnatomyCodexModal
          readSigns={hud.readSigns}
          collectedGifts={hud.allCollectedGifts}
          onClose={handleCloseCodex}
        />
      )}
    </div>
  );
}
