import {ArrowLeft, BookOpen, Check, Flame, Lock, Play, ShieldAlert} from 'lucide-react';
import {useState} from 'react';
import {STOMACH_LEVEL_LIST} from '../game/levels';
import type {LevelId, LevelRecord} from '../game/types';
import {BioGiftIcon} from './BioGiftIcon';

interface Props {
  levelsMeta: Record<LevelId, LevelRecord>;
  allCollectedGifts: string[];
  onBackBodyMap: () => void;
  onStartLevel: (levelId: LevelId) => void;
  onOpenCodex: () => void;
}

export function OrganStomachMap({
  levelsMeta,
  allCollectedGifts,
  onBackBodyMap,
  onStartLevel,
  onOpenCodex,
}: Props) {
  const isUnlocked = (index: number): boolean => {
    if (index === 0) return true;
    const prev = STOMACH_LEVEL_LIST[index - 1];
    return Boolean(levelsMeta[prev.id]?.completed);
  };

  const firstPending =
    STOMACH_LEVEL_LIST.find((lvl, idx) => isUnlocked(idx) && !levelsMeta[lvl.id]?.completed) ??
    STOMACH_LEVEL_LIST[0];

  const [selectedId, setSelectedId] = useState<LevelId>(firstPending.id);
  const selectedIdx = Math.max(
    0,
    STOMACH_LEVEL_LIST.findIndex((l) => l.id === selectedId)
  );
  const selected = STOMACH_LEVEL_LIST[selectedIdx];
  const selectedUnlocked = isUnlocked(selectedIdx);
  const selectedRec = levelsMeta[selected.id];
  const completedCount = STOMACH_LEVEL_LIST.filter((l) => levelsMeta[l.id]?.completed).length;

  const isBoss = selected.id === 'st_pylorus';
  const pathPoints = STOMACH_LEVEL_LIST.map((l) => `${l.mapX},${l.mapY}`).join(' ');

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[#222E1C] text-[#FFF4EC] overflow-hidden">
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
          <h1 className="font-display text-xl sm:text-2xl font-bold leading-none text-[#A3E635] text-stroke-ink truncate">
            Monde 3 · L'Estomac
          </h1>
          <p className="text-[11px] font-bold text-[#DCFCE7] tabular-nums mt-0.5">
            {completedCount}/{STOMACH_LEVEL_LIST.length} étapes franchies · Acide, Poison &amp; Broyeurs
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

      <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3 px-4 pb-safe max-w-5xl w-full mx-auto">
        <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] max-h-[58dvh] rounded-[2rem] border-4 border-[#2A1123] overflow-hidden bg-[#263A24] comic-shadow-lg">
          <img
            src="/src/assets/images/organ_stomach_map_1797940081113.jpg"
            alt="Carte intérieure panoramique de L'Estomac"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1A2416]/35 via-transparent to-[#2A1123]/20 pointer-events-none" />

          {/* Chemin pointillé reliant les 10 étapes uniques 3-1 → 3-10 */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <polyline
              points={pathPoints}
              stroke="#2A1123"
              strokeWidth="2.4"
              strokeDasharray="2.8 2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <polyline
              points={pathPoints}
              stroke="#ECFCCB"
              strokeWidth="1.2"
              strokeDasharray="2.8 2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>

          {STOMACH_LEVEL_LIST.map((lvl, idx) => {
            const unlocked = isUnlocked(idx);
            const rec = levelsMeta[lvl.id];
            const isSelected = lvl.id === selected.id;
            const nodeIsBoss = lvl.id === 'st_pylorus';
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => setSelectedId(lvl.id)}
                aria-label={`Étape ${lvl.worldLabel} : ${lvl.title}`}
                style={{left: `${lvl.mapX}%`, top: `${lvl.mapY}%`}}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 cursor-pointer transition-transform duration-150 ${
                  isSelected ? 'scale-115 z-20' : 'z-10 hover:scale-105'
                }`}
              >
                <span
                  className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full border-[3px] border-[#2A1123] flex items-center justify-center comic-shadow-sm ${
                    rec?.completed
                      ? 'bg-[#5CE67A] text-[#2A1123]'
                      : unlocked
                      ? nodeIsBoss
                        ? 'bg-[#FACC15] text-[#2A1123]'
                        : 'bg-[#A3E635] text-[#2A1123]'
                      : 'bg-[#5A4E55] text-[#FFF4EC]'
                  } ${isSelected ? 'ring-4 ring-[#FEF08A]' : ''}`}
                >
                  {unlocked ? (
                    rec?.completed ? (
                      <Check className="w-5 h-5 stroke-[3]" />
                    ) : nodeIsBoss ? (
                      <Flame className="w-5 h-5 stroke-[2.6]" />
                    ) : (
                      <span className="font-display text-xs sm:text-sm font-bold leading-none">
                        {lvl.worldLabel}
                      </span>
                    )
                  ) : (
                    <Lock className="w-4 h-4 stroke-[2.6]" />
                  )}
                </span>
                {isSelected && (
                  <span className="px-1.5 py-0.5 rounded-md border-2 border-[#2A1123] bg-white text-[#2A1123] font-display text-[10px] sm:text-[11px] font-bold whitespace-nowrap shadow-[0_2px_0_#2A1123]">
                    {lvl.worldLabel} · {lvl.title}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <section
          className={`w-full max-w-2xl rounded-3xl border-4 border-[#2A1123] p-4 sm:p-5 comic-shadow-lg animate-pop-in text-[#2A1123] ${
            isBoss ? 'bg-[#FEF9C3]' : 'bg-[#F7FEE7]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-bold text-[#3F6212]">
                <span>Étape {selected.worldLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{selected.mechanicTag}</span>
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
                <span className="inline-flex items-center gap-1 font-display text-xs font-bold text-[#4D7C0F]">
                  {isBoss ? (
                    <Flame className="w-3.5 h-3.5 text-[#CA8A04]" />
                  ) : (
                    <ShieldAlert className="w-3.5 h-3.5 text-[#0F766E]" />
                  )}
                  {selectedRec?.completed ? 'Étape franchie' : selected.subtitle}
                </span>
              </div>
            </div>

            {selectedUnlocked ? (
              <button
                type="button"
                onClick={() => onStartLevel(selected.id)}
                className={`min-h-[52px] px-6 rounded-2xl border-[3.5px] border-[#2A1123] text-[#2A1123] font-display text-lg font-bold flex items-center justify-center gap-2 comic-shadow comic-press shrink-0 cursor-pointer ${
                  isBoss
                    ? 'bg-[#FACC15] hover:bg-[#FDE047]'
                    : 'bg-[#A3E635] hover:bg-[#BEF264]'
                }`}
              >
                <Play className="w-5 h-5 fill-current" />
                {selectedRec?.completed ? 'Rejouer' : 'Jouer'}
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="min-h-[50px] px-5 rounded-2xl border-[3px] border-[#2A1123]/40 bg-[#E4E7D5] text-[#5B6350] font-display text-sm font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-not-allowed"
              >
                <Lock className="w-4 h-4" />
                Termine {STOMACH_LEVEL_LIST[Math.max(0, selectedIdx - 1)].worldLabel}
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
