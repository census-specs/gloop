import {ArrowLeft, BookOpen, Check, Flame, Lock, Play, Wind} from 'lucide-react';
import {useState} from 'react';
import {ESOPHAGUS_LEVEL_LIST} from '../game/levels';
import type {LevelId, LevelRecord} from '../game/types';
import {BioGiftIcon} from './BioGiftIcon';

interface Props {
  levelsMeta: Record<LevelId, LevelRecord>;
  allCollectedGifts: string[];
  onBackBodyMap: () => void;
  onStartLevel: (levelId: LevelId) => void;
  onOpenCodex: () => void;
}

export function OrganEsophagusMap({
  levelsMeta,
  allCollectedGifts,
  onBackBodyMap,
  onStartLevel,
  onOpenCodex,
}: Props) {
  const isUnlocked = (index: number): boolean => {
    if (index === 0) return true;
    const prev = ESOPHAGUS_LEVEL_LIST[index - 1];
    return Boolean(levelsMeta[prev.id]?.completed);
  };

  const firstPending =
    ESOPHAGUS_LEVEL_LIST.find((lvl, idx) => isUnlocked(idx) && !levelsMeta[lvl.id]?.completed) ??
    ESOPHAGUS_LEVEL_LIST[0];

  const [selectedId, setSelectedId] = useState<LevelId>(firstPending.id);
  const selectedIdx = Math.max(
    0,
    ESOPHAGUS_LEVEL_LIST.findIndex((l) => l.id === selectedId)
  );
  const selected = ESOPHAGUS_LEVEL_LIST[selectedIdx];
  const selectedUnlocked = isUnlocked(selectedIdx);
  const selectedRec = levelsMeta[selected.id];
  const completedCount = ESOPHAGUS_LEVEL_LIST.filter((l) => levelsMeta[l.id]?.completed).length;

  const isBolus = selected.id === 'eso_bolus';

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[#4D1A32] text-[#FFF4EC] overflow-hidden">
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
          <h1 className="font-display text-xl sm:text-2xl font-bold leading-none text-[#FF9F43] text-stroke-ink truncate">
            Monde 2 · L'Œsophage
          </h1>
          <p className="text-[11px] font-bold text-[#FFD8C9] tabular-nums mt-0.5">
            {completedCount}/{ESOPHAGUS_LEVEL_LIST.length} étapes franchies · Courant &amp; Bol alimentaire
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
        <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] max-h-[58dvh] rounded-[2rem] border-4 border-[#2A1123] overflow-hidden bg-[#7A244A] comic-shadow-lg">
          <img
            src="/src/assets/images/organ_esophagus_map_1797939248267.jpg"
            alt="Carte intérieure illustrée de L'Œsophage et du bol alimentaire"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#2A1123]/30 via-transparent to-[#2A1123]/15 pointer-events-none" />

          {/* Chemin courbe en pointillés entre 2-1 → 2-2 → 2-3 → 2-4 */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <path
              d="M18 28 Q26 48 38 57 T60 63 Q72 62 82 52"
              stroke="#2A1123"
              strokeWidth="2.8"
              strokeDasharray="3.2 2.4"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M18 28 Q26 48 38 57 T60 63 Q72 62 82 52"
              stroke="#FFF4EC"
              strokeWidth="1.4"
              strokeDasharray="3.2 2.4"
              strokeLinecap="round"
              fill="none"
            />
          </svg>

          {ESOPHAGUS_LEVEL_LIST.map((lvl, idx) => {
            const unlocked = isUnlocked(idx);
            const rec = levelsMeta[lvl.id];
            const isSelected = lvl.id === selected.id;
            const nodeIsBolus = lvl.id === 'eso_bolus';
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
                    rec?.completed
                      ? 'bg-[#5CE67A] text-[#2A1123]'
                      : unlocked
                      ? nodeIsBolus
                        ? 'bg-[#F59E0B] text-[#2A1123]'
                        : 'bg-[#38BDF8] text-[#2A1123]'
                      : 'bg-[#8E6D7E] text-[#FFF4EC]'
                  } ${isSelected ? 'ring-4 ring-[#FFD147]' : ''}`}
                >
                  {unlocked ? (
                    rec?.completed ? (
                      <Check className="w-6 h-6 stroke-[3]" />
                    ) : nodeIsBolus ? (
                      <Flame className="w-6 h-6 stroke-[2.6]" />
                    ) : (
                      <span className="font-display text-base sm:text-lg font-bold">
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

        <section
          className={`w-full max-w-2xl rounded-3xl border-4 border-[#2A1123] p-4 sm:p-5 comic-shadow-lg animate-pop-in text-[#2A1123] ${
            isBolus ? 'bg-[#FEF3C7]' : 'bg-[#FFF4EC]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-bold text-[#9A3412]">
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
                <span className="inline-flex items-center gap-1 font-display text-xs font-bold text-[#7C4B5E]">
                  {isBolus ? (
                    <Flame className="w-3.5 h-3.5 text-[#D97706]" />
                  ) : (
                    <Wind className="w-3.5 h-3.5 text-[#0284C7]" />
                  )}
                  {selectedRec?.completed
                    ? 'Étape franchie'
                    : isBolus
                    ? 'Évasion difficile'
                    : selected.subtitle}
                </span>
              </div>
            </div>

            {selectedUnlocked ? (
              <button
                type="button"
                onClick={() => onStartLevel(selected.id)}
                className={`min-h-[52px] px-6 rounded-2xl border-[3.5px] border-[#2A1123] text-[#2A1123] font-display text-lg font-bold flex items-center justify-center gap-2 comic-shadow comic-press shrink-0 cursor-pointer ${
                  isBolus
                    ? 'bg-[#FBBF24] hover:bg-[#FCD34D]'
                    : 'bg-[#FF9F43] hover:bg-[#FFB266]'
                }`}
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
                Termine {ESOPHAGUS_LEVEL_LIST[Math.max(0, selectedIdx - 1)].worldLabel}
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
