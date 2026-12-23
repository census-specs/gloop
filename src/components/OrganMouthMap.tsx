import {ArrowLeft, BookOpen, Dna, Grid2X2, Lock, Play, Wind, Zap} from 'lucide-react';
import {useState} from 'react';
import {MOUTH_LEVEL_LIST as LEVEL_LIST} from '../game/levels';
import type {LevelId, LevelRecord} from '../game/types';
import {BioGiftIcon} from './BioGiftIcon';

interface Props {
  levelsMeta: Record<LevelId, LevelRecord>;
  allCollectedGifts: string[];
  onBackBodyMap: () => void;
  onStartLevel: (levelId: LevelId) => void;
  onOpenCodex: () => void;
}

const SECTORS = [
  {id: 'front', label: 'Avant-bouche', range: '1-5', start: 0, end: 5},
  {id: 'palate', label: 'Palais', range: '6-10', start: 5, end: 10},
  {id: 'molars', label: 'Molaires', range: '11-15', start: 10, end: 15},
  {id: 'citadel', label: 'Citadelle', range: '16-19', start: 15, end: 19},
] as const;

export function OrganMouthMap({
  levelsMeta,
  allCollectedGifts,
  onBackBodyMap,
  onStartLevel,
  onOpenCodex,
}: Props) {
  const isUnlocked = (index: number): boolean => {
    if (SECTORS.some((s) => s.start === index)) return true;
    const prev = LEVEL_LIST[index - 1];
    return Boolean(prev && levelsMeta[prev.id]?.completed);
  };

  const firstPendingIdx = Math.max(
    0,
    LEVEL_LIST.findIndex((lvl, idx) => isUnlocked(idx) && !levelsMeta[lvl.id]?.dnaCaptured)
  );
  const initialSector = Math.max(
    0,
    SECTORS.findIndex((s) => firstPendingIdx >= s.start && firstPendingIdx < s.end)
  );

  const [sectorIdx, setSectorIdx] = useState(initialSector);
  const [selectedId, setSelectedId] = useState<LevelId>(LEVEL_LIST[firstPendingIdx].id);

  const sector = SECTORS[sectorIdx];
  const sectorLevels = LEVEL_LIST.slice(sector.start, sector.end);

  const selectedIdxGlobal = Math.max(
    0,
    LEVEL_LIST.findIndex((l) => l.id === selectedId)
  );
  const selected = LEVEL_LIST[selectedIdxGlobal];
  const selectedUnlocked = isUnlocked(selectedIdxGlobal);
  const selectedRec = levelsMeta[selected.id];
  const dnaDone = LEVEL_LIST.filter((l) => levelsMeta[l.id]?.dnaCaptured).length;

  const curvePath = sectorLevels
    .map((lvl, i) => {
      if (i === 0) return `M${lvl.mapX} ${lvl.mapY}`;
      const prev = sectorLevels[i - 1];
      const cx = (prev.mapX + lvl.mapX) / 2;
      const cy = Math.min(prev.mapY, lvl.mapY) - 10;
      return `Q${cx} ${cy} ${lvl.mapX} ${lvl.mapY}`;
    })
    .join(' ');

  const handleSelectSector = (nextIdx: number) => {
    setSectorIdx(nextIdx);
    const s = SECTORS[nextIdx];
    const slice = LEVEL_LIST.slice(s.start, s.end);
    const pending =
      slice.find((l, localIdx) => isUnlocked(s.start + localIdx) && !levelsMeta[l.id]?.dnaCaptured) ??
      slice[0];
    setSelectedId(pending.id);
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[#5F1A3B] text-[#FFF4EC] overflow-hidden">
      {/* En-tête compact */}
      <header className="shrink-0 flex items-center justify-between gap-3 px-4 pt-safe pb-2">
        <button
          type="button"
          onClick={onBackBodyMap}
          aria-label="Retour à la carte du corps"
          className="min-w-[44px] min-h-[44px] px-3 rounded-2xl border-[3px] border-[#2A1123] bg-[#FFF4EC] text-[#2A1123] font-display text-sm font-bold flex items-center gap-1.5 comic-shadow-sm comic-press cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.8]" />
          <span className="hidden sm:inline">Corps</span>
        </button>

        <div className="text-center min-w-0">
          <h1 className="font-display text-xl sm:text-2xl font-bold leading-none text-[#5CE67A] text-stroke-ink truncate">
            Monde 1 · La Bouche
          </h1>
          <p className="text-[11px] font-bold text-[#FFD8C9] tabular-nums mt-0.5">
            {dnaDone}/{LEVEL_LIST.length} ADN capturés · {LEVEL_LIST.length} niveaux
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCodex}
          aria-label="Ouvrir le carnet"
          className="min-w-[44px] min-h-[44px] px-3 rounded-2xl border-[3px] border-[#2A1123] bg-[#FFF4EC] text-[#2A1123] font-display text-sm font-bold flex items-center gap-1.5 comic-shadow-sm comic-press cursor-pointer"
        >
          <BookOpen className="w-4 h-4 stroke-[2.6]" />
          <span className="hidden sm:inline">Carnet</span>
        </button>
      </header>

      {/* Sélecteur de secteur (4 zones claires de 4-5 niveaux) */}
      <div className="shrink-0 px-4 pb-2 max-w-5xl w-full mx-auto">
        <div className="grid grid-cols-4 gap-1.5 p-1 rounded-2xl border-[3px] border-[#2A1123] bg-[#3E1027]/90">
          {SECTORS.map((s, idx) => {
            const slice = LEVEL_LIST.slice(s.start, s.end);
            const done = slice.filter((l) => levelsMeta[l.id]?.dnaCaptured).length;
            const active = idx === sectorIdx;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectSector(idx)}
                className={`min-h-[40px] rounded-xl px-1 py-1 font-display leading-tight flex flex-col items-center justify-center transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#5CE67A] text-[#2A1123] border-2 border-[#2A1123] shadow-[0_2px_0_#2A1123]'
                    : 'text-[#FFD8C9] hover:bg-white/10'
                }`}
              >
                <span className="text-[11px] sm:text-xs font-bold truncate max-w-full">
                  {s.label}
                </span>
                <span className="text-[10px] font-bold opacity-80 tabular-nums">
                  {s.range} · {done}/{slice.length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Carte panoramique de l'intérieur de La Bouche */}
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3 px-4 pb-safe max-w-5xl w-full mx-auto">
        <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] max-h-[52dvh] rounded-[2rem] border-4 border-[#2A1123] overflow-hidden bg-[#7C2641] comic-shadow-lg">
          <img
            src="/src/assets/images/organ_mouth_map_1797937975146.jpg"
            alt="Carte intérieure illustrée de La Bouche"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#2A1123]/30 via-transparent to-[#2A1123]/15 pointer-events-none" />

          {/* Chemin courbe en pointillés entre les étapes du secteur */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <path
              d={curvePath}
              stroke="#2A1123"
              strokeWidth="2.8"
              strokeDasharray="3.2 2.4"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d={curvePath}
              stroke="#FFF4EC"
              strokeWidth="1.4"
              strokeDasharray="3.2 2.4"
              strokeLinecap="round"
              fill="none"
            />
          </svg>

          {/* Les étapes jouables du secteur */}
          {sectorLevels.map((lvl, localIdx) => {
            const globalIdx = sector.start + localIdx;
            const unlocked = isUnlocked(globalIdx);
            const rec = levelsMeta[lvl.id];
            const isSelected = lvl.id === selected.id;
            const isMaze = lvl.mode === 'maze';
            const isAuto = lvl.mode === 'autoscroll';
            const hasElec = /élec|nerf|haute tension/i.test(lvl.mechanicTag);
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => setSelectedId(lvl.id)}
                aria-label={`Niveau ${lvl.worldLabel} : ${lvl.title}`}
                style={{left: `${lvl.mapX}%`, top: `${lvl.mapY}%`}}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 cursor-pointer transition-transform duration-150 ${
                  isSelected ? 'scale-110 z-20' : 'z-10 hover:scale-105'
                }`}
              >
                <span
                  className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full border-4 border-[#2A1123] flex items-center justify-center comic-shadow ${
                    rec?.dnaCaptured
                      ? 'bg-[#C084FC] text-white'
                      : unlocked
                      ? isMaze
                        ? 'bg-[#F59E0B] text-[#2A1123]'
                        : isAuto
                        ? 'bg-[#38BDF8] text-[#2A1123]'
                        : hasElec
                        ? 'bg-[#FDE047] text-[#2A1123]'
                        : 'bg-[#5CE67A] text-[#2A1123]'
                      : 'bg-[#8E6D7E] text-[#FFF4EC]'
                  } ${isSelected ? 'ring-4 ring-[#FFD147]' : ''}`}
                >
                  {unlocked ? (
                    rec?.dnaCaptured ? (
                      <Dna className="w-6 h-6 stroke-[2.6]" />
                    ) : isMaze ? (
                      <Grid2X2 className="w-6 h-6 stroke-[2.5]" />
                    ) : isAuto ? (
                      <Wind className="w-6 h-6 stroke-[2.6]" />
                    ) : hasElec ? (
                      <Zap className="w-6 h-6 stroke-[2.6]" />
                    ) : (
                      <span className="font-display text-sm sm:text-base font-bold">
                        {lvl.worldLabel}
                      </span>
                    )
                  ) : (
                    <Lock className="w-5 h-5 stroke-[2.6]" />
                  )}
                </span>
                <span className="px-2 py-0.5 rounded-lg border-2 border-[#2A1123] bg-white text-[#2A1123] font-display text-[11px] sm:text-xs font-bold whitespace-nowrap shadow-[0_2px_0_#2A1123]">
                  {lvl.worldLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Bandeau de lancement du niveau sélectionné (accessible au pouce) */}
        <section className="w-full max-w-2xl rounded-3xl border-4 border-[#2A1123] bg-[#FFF4EC] text-[#2A1123] p-4 sm:p-5 comic-shadow-lg animate-pop-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-xs font-bold text-[#7C2641]">
                  Étape {selected.worldLabel} · {selected.mechanicTag}
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#2A1123] leading-tight">
                {selected.title}
              </h2>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="flex items-center gap-1">
                  {selected.giftKinds.map((gk) => (
                    <BioGiftIcon
                      key={gk}
                      kind={gk}
                      collected={allCollectedGifts.includes(gk)}
                      size={20}
                    />
                  ))}
                </div>
                <span className="text-[#2A1123]/25 font-bold" aria-hidden="true">·</span>
                <span
                  className={`inline-flex items-center gap-1 font-display text-xs font-bold ${
                    selectedRec?.dnaCaptured ? 'text-[#6B21A8]' : 'text-[#7C4B5E]'
                  }`}
                >
                  <Dna className="w-3.5 h-3.5" />
                  {selectedRec?.dnaCaptured ? 'ADN capturé' : 'ADN à absorber'}
                </span>
              </div>
            </div>

            {selectedUnlocked ? (
              <button
                type="button"
                onClick={() => onStartLevel(selected.id)}
                className="min-h-[52px] px-6 rounded-2xl border-[3.5px] border-[#2A1123] bg-[#5CE67A] hover:bg-[#72F08E] text-[#2A1123] font-display text-lg font-bold flex items-center justify-center gap-2 comic-shadow comic-press shrink-0 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                {selectedRec?.completed ? 'Rejouer' : 'Jouer'}
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="min-h-[50px] px-5 rounded-2xl border-[3px] border-[#2A1123]/40 bg-[#E8CFC8] text-[#7C4B5E] font-display text-sm font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-not-allowed"
              >
                <Lock className="w-4 h-4" />
                Termine {LEVEL_LIST[Math.max(0, selectedIdxGlobal - 1)].worldLabel}
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
