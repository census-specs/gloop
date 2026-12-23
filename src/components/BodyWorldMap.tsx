import {ArrowLeft, BookOpen, Check, ChevronRight, Dna, Lock} from 'lucide-react';
import {useState} from 'react';
import {ORGANS} from '../game/levels';
import type {LevelId, LevelRecord, OrganDef, OrganId} from '../game/types';

interface Props {
  levelsMeta: Record<LevelId, LevelRecord>;
  dnaCount: number;
  totalDna: number;
  giftsFoundCount: number;
  totalGiftsCount: number;
  onBackTitle: () => void;
  onOpenOrgan: (organId: OrganId) => void;
  onOpenCodex: () => void;
}

export function BodyWorldMap({
  levelsMeta,
  dnaCount,
  totalDna,
  giftsFoundCount,
  totalGiftsCount,
  onBackTitle,
  onOpenOrgan,
  onOpenCodex,
}: Props) {
  const [selectedId, setSelectedId] = useState<OrganId>('mouth');
  const selected: OrganDef = ORGANS.find((o) => o.id === selectedId) ?? ORGANS[0];

  const selectedDone =
    selected.id === 'mouth'
      ? selected.levelIds.filter((id) => levelsMeta[id]?.dnaCaptured).length
      : selected.levelIds.filter((id) => levelsMeta[id]?.completed).length;

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-gradient-to-b from-[#491B3A] via-[#6D2849] to-[#2B1024] text-[#FFF4EC] overflow-hidden">
      {/* En-tête compact */}
      <header className="shrink-0 flex items-center justify-between gap-3 px-4 pt-safe pb-2">
        <button
          type="button"
          onClick={onBackTitle}
          aria-label="Retour à l'accueil"
          className="min-w-[44px] min-h-[44px] px-3 rounded-2xl border-[3px] border-[#2A1123] bg-[#FFF4EC] text-[#2A1123] font-display text-sm font-bold flex items-center gap-1.5 comic-shadow-sm comic-press cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.8]" />
          <span className="hidden sm:inline">Accueil</span>
        </button>

        <div className="text-center min-w-0">
          <h1 className="font-display text-xl sm:text-2xl font-bold leading-none text-[#FFF4EC] text-stroke-ink truncate">
            Carte du corps
          </h1>
          <p className="text-[11px] font-bold text-[#FFD8C9] tabular-nums mt-0.5">
            {dnaCount}/{totalDna} ADN · {giftsFoundCount}/{totalGiftsCount} trésors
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

      {/* Contenu responsive : silhouette centrée mobile, 2 colonnes desktop */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row items-center justify-center gap-4 lg:gap-10 px-4 pb-safe max-w-6xl w-full mx-auto">
        {/* Silhouette anatomique interactive du garçon */}
        <div className="relative flex-1 min-h-0 w-full max-w-[340px] sm:max-w-[390px] lg:max-w-[440px] flex items-center justify-center">
          <div className="relative w-full aspect-[3/4] max-h-full rounded-[2rem] border-4 border-[#2A1123] overflow-hidden bg-[#4A1C3C] comic-shadow-lg">
            <img
              src="/src/assets/images/body_world_map_1797937976716.jpg"
              alt="Silhouette transparente du garçon montrant les organes"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />

            {/* Trajet discret reliant les organes */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full"
              aria-hidden="true"
            >
              <path
                d="M50 36 L50 50 L62 57 M50 50 L52 75"
                stroke="#FFF4EC"
                strokeWidth="1.2"
                strokeDasharray="2.5 2.5"
                strokeLinecap="round"
                fill="none"
                opacity="0.72"
              />
            </svg>

            {/* Points d'organes cliquables */}
            {ORGANS.map((organ) => {
              const isSelected = organ.id === selected.id;
              return (
                <button
                  key={organ.id}
                  type="button"
                  onClick={() => setSelectedId(organ.id)}
                  aria-label={`${organ.name}${organ.unlocked ? ' (ouvert)' : ' (verrouillé)'}`}
                  style={{
                    left: `${organ.mapX}%`,
                    top: `${organ.mapY}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 cursor-pointer transition-transform duration-150 ${
                    isSelected ? 'scale-110 z-20' : 'z-10 hover:scale-105'
                  }`}
                >
                  <span
                    style={{
                      backgroundColor: organ.unlocked ? organ.color : '#8E6D7E',
                    }}
                    className={`w-11 h-11 rounded-full border-[3.5px] border-[#2A1123] flex items-center justify-center comic-shadow-sm ${
                      organ.unlocked ? 'ring-4 ring-[#FFF4EC]/80' : ''
                    } ${isSelected ? 'ring-4 ring-[#FFD147]' : ''}`}
                  >
                    {organ.unlocked ? (
                      <span className="font-display text-base font-bold text-[#2A1123]">
                        {organ.index}
                      </span>
                    ) : (
                      <Lock className="w-4 h-4 text-[#FFF4EC] stroke-[2.6]" />
                    )}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg border-2 border-[#2A1123] bg-white text-[#2A1123] font-display text-[11px] font-bold whitespace-nowrap shadow-[0_2px_0_#2A1123]">
                    {organ.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Panneau d'action / fiche d'organe */}
        <aside className="shrink-0 w-full max-w-md rounded-3xl border-4 border-[#2A1123] bg-[#FFF4EC] text-[#2A1123] p-4 sm:p-5 comic-shadow-lg animate-pop-in">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#7C2641]">
                Monde {selected.index} · {selected.subtitle}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#2A1123] leading-tight">
                {selected.name}
              </h2>
            </div>

            {selected.unlocked ? (
              <div className="flex items-center gap-1 rounded-xl border-[2.5px] border-[#2A1123] bg-[#EDE9FE] px-2.5 py-1 shrink-0">
                {selected.id === 'mouth' ? (
                  <Dna className="w-4 h-4 text-[#6B21A8]" />
                ) : (
                  <Check className="w-4 h-4 text-[#15803D] stroke-[3]" />
                )}
                <span className="font-display text-xs font-bold text-[#581C87] tabular-nums">
                  {selectedDone}/{selected.levelIds.length}
                </span>
              </div>
            ) : (
              <span className="rounded-xl border-[2.5px] border-[#2A1123] bg-[#E8CFC8] px-2.5 py-1 font-display text-xs font-bold text-[#6E344D] shrink-0">
                Bientôt
              </span>
            )}
          </div>

          <p className="mt-2 text-xs sm:text-sm font-bold text-[#5A2D41] leading-relaxed">
            {selected.description}
          </p>

          <div className="mt-4">
            {selected.unlocked ? (
              <button
                type="button"
                onClick={() => onOpenOrgan(selected.id)}
                className="w-full min-h-[52px] rounded-2xl border-[3.5px] border-[#2A1123] bg-[#5CE67A] hover:bg-[#72F08E] text-[#2A1123] font-display text-lg font-bold flex items-center justify-center gap-2 comic-shadow comic-press cursor-pointer"
              >
                Entrer dans {selected.name}
                <ChevronRight className="w-5 h-5 stroke-[3]" />
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="w-full min-h-[48px] rounded-2xl border-[3px] border-[#2A1123]/40 bg-[#E8CFC8] text-[#7C4B5E] font-display text-base font-bold flex items-center justify-center gap-2 cursor-not-allowed"
              >
                <Lock className="w-4 h-4" />
                Organe verrouillé
              </button>
            )}
          </div>

          {/* Liste compacte de sélection rapide sur desktop */}
          <div className="hidden lg:grid grid-cols-2 gap-2 mt-4 pt-3 border-t-2 border-[#2A1123]/12">
            {ORGANS.map((organ) => (
              <button
                key={organ.id}
                type="button"
                onClick={() => setSelectedId(organ.id)}
                className={`min-h-[42px] px-3 rounded-xl border-2 border-[#2A1123] text-left flex items-center justify-between gap-1.5 text-xs font-display font-bold cursor-pointer ${
                  organ.id === selected.id
                    ? 'bg-[#FFD8C9] text-[#2A1123]'
                    : 'bg-white text-[#5A2D41] hover:bg-[#FFF8F4]'
                }`}
              >
                <span className="truncate">{organ.name}</span>
                {!organ.unlocked && <Lock className="w-3.5 h-3.5 shrink-0 opacity-70" />}
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
