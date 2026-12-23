import {BookOpen, Check, Sparkles, X} from 'lucide-react';
import {useState} from 'react';
import {CELL_SIGNS} from '../game/content';
import {GIFT_META} from '../game/types';
import type {BioGiftKind} from '../game/types';
import {BioGiftIcon} from './BioGiftIcon';

interface Props {
  readSigns: string[];
  collectedGifts: string[];
  onClose: () => void;
}

const ALL_GIFTS: BioGiftKind[] = [
  'calcium',
  'fluoride',
  'atp',
  'amylase',
  'glucose',
  'water',
  'antibody',
  'vitamin_c',
  'oxygen',
  'lysozyme',
  'lingual_lipase',
  'proline',
  'mucin',
  'saliva_drop',
  'glycogen',
  'collagen',
  'potassium',
  'bicarbonate',
  'myosin',
  'magnesium',
  'enzyme_lipase',
  'starch',
  'fiber',
  'protein',
  'hydrochloric',
  'pepsin',
  'mucus_coat',
  'zinc',
  'vitamin_b12',
  'gastrin',
  'probiotic',
  'iron_ion',
  'folate',
  'electrolyte',
];

type CodexTab = 'powers' | 'gifts' | 'signs';

export function AnatomyCodexModal({readSigns, collectedGifts, onClose}: Props) {
  const [tab, setTab] = useState<CodexTab>('gifts');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1123]/70 backdrop-blur-xs p-3 sm:p-6">
      <div className="w-full max-w-2xl max-h-[86dvh] flex flex-col rounded-3xl border-4 border-[#2A1123] bg-[#FFF4EC] comic-shadow-lg animate-pop-in overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b-[3px] border-[#2A1123] bg-[#FFD8C9]">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-6 h-6 stroke-[2.5] text-[#2A1123] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2A1123] leading-none truncate">
                Carnet du corps humain
              </h2>
              <p className="text-xs font-extrabold text-[#6E344D] tabular-nums mt-0.5">
                {collectedGifts.length}/{ALL_GIFTS.length} trésors · {readSigns.length}/{CELL_SIGNS.length} fiches
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le carnet"
            className="min-w-[44px] min-h-[44px] rounded-2xl border-[3px] border-[#2A1123] bg-[#FFF4EC] flex items-center justify-center comic-shadow-sm comic-press cursor-pointer shrink-0"
          >
            <X className="w-5 h-5 stroke-[2.6]" />
          </button>
        </div>

        {/* Onglets de navigation clairs */}
        <div className="px-4 pt-3 pb-2 bg-[#FFF4EC] border-b-2 border-[#2A1123]/10">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#F0DDD5] border-2 border-[#2A1123]">
            {(
              [
                ['gifts', `Trésors (${collectedGifts.length})`],
                ['signs', `Fiches (${readSigns.length})`],
                ['powers', 'Pouvoirs'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`min-h-[38px] rounded-xl font-display text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === id
                    ? 'bg-white text-[#2A1123] border-2 border-[#2A1123] shadow-[0_2px_0_#2A1123]'
                    : 'text-[#6E344D] hover:text-[#2A1123]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-y-auto p-4 sm:p-5 space-y-3">
          {tab === 'powers' && (
            <div className="space-y-2.5 text-sm font-bold text-[#2A1123]">
              <div className="rounded-2xl border-[3px] border-[#2A1123] bg-[#FCE7F3] p-3.5">
                <p className="font-display text-base font-bold">
                  Vies (3 × 3 cœurs) &amp; ADN bonus
                </p>
                <p className="mt-1 text-xs font-bold text-[#831843]">
                  Tu disposes de 3 vies de 3 cœurs chacune (max 5). Absorber un noyau d’ADN ou un mini-brin caché redonne +1 vie et tous tes cœurs ! Sans vie restante, le monde repart depuis sa première étape.
                </p>
              </div>
              <div className="rounded-2xl border-[3px] border-[#2A1123] bg-[#CCFBF1] p-3.5">
                <p className="font-display text-base font-bold">
                  Salive glissante &amp; dents mobiles
                </p>
                <p className="mt-1 text-xs font-bold text-[#115E59]">
                  Les coulées turquoise accélèrent Gloop — encore plus en mode Flaque ! Les dents mobiles tremblent avant de se refermer : observe le rythme pour éviter de perdre 1 cœur.
                </p>
              </div>
              <div className="rounded-2xl border-[3px] border-[#2A1123] bg-[#FEF9C3] p-3.5">
                <p className="font-display text-base font-bold">
                  Courant électrique, malus &amp; labyrinthes
                </p>
                <p className="mt-1 text-xs font-bold text-[#854D0E]">
                  Les arcs et dalles électriques paralysent Gloop un instant et retirent 1 cœur. Évite les orbes malus (tartre ralentissant, nerf amer inversant les commandes, bulle vidant l’air). Dans les labyrinthes glissants, pousse une direction jusqu’au mur ou aux plaques ambre STOP !
                </p>
              </div>
              <div className="rounded-2xl border-[3px] border-[#2A1123] bg-[#E8FFE8] p-3.5">
                <p className="font-display text-base font-bold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#1F7A3E]" />
                  Gelée liquide &amp; fentes étroites
                </p>
                <p className="mt-1 text-xs font-bold text-[#355E42]">
                  Ton corps s’aplatit et s’étire automatiquement dans les conduits étroits. Maintiens Flaque (Bas) pour passer sous les bulles d’anticorps.
                </p>
              </div>
              <div className="rounded-2xl border-[3px] border-[#2A1123] bg-[#E0F7FF] p-3.5">
                <p className="font-display text-base font-bold">
                  Flottaison & jauge d’air
                </p>
                <p className="mt-1 text-xs font-bold text-[#1E586B]">
                  Appuie plusieurs fois sur Saut en l’air pour gonfler et flotter. La jauge d’air à côté des cœurs se vide en planant et se recharge à chaque saut.
                </p>
              </div>
              <div className="rounded-2xl border-[3px] border-[#2A1123] bg-[#F3E8FF] p-3.5">
                <p className="font-display text-base font-bold">
                  Adhérence murale & Super Rebond
                </p>
                <p className="mt-1 text-xs font-bold text-[#532B75]">
                  Colle-toi contre n’importe quel mur pour grimper ou sauter d’une paroi à l’autre. Appuie sur Saut juste avant de toucher le sol pour un Super Rebond !
                </p>
              </div>
              <div className="rounded-2xl border-[3px] border-[#2A1123] bg-[#FFF2E0] p-3.5">
                <p className="font-display text-base font-bold">
                  Courant de l’œsophage &amp; Jet d’air
                </p>
                <p className="mt-1 text-xs font-bold text-[#7C3A16]">
                  Dans L’Œsophage, nage dans les 4 directions ! Maintiens Glisser pour rétrécir entre les valves et appuie sur Jet d’air pour foncer avec ta jauge d’air.
                </p>
              </div>
              <div className="rounded-2xl border-[3px] border-[#2A1123] bg-[#ECFCCB] p-3.5">
                <p className="font-display text-base font-bold">
                  Estomac : Bouclier anti-acide, Poison &amp; Broyeurs
                </p>
                <p className="mt-1 text-xs font-bold text-[#3F6212]">
                  Attrape un bouclier turquoise pour traverser les flaques d’acide sans dégâts pendant 7 secondes. Si une spore ou une bulle toxique t’empoisonne, consomme vite un antidote vert pour stopper la perte de cœurs !
                </p>
              </div>
            </div>
          )}

          {tab === 'gifts' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ALL_GIFTS.map((kind) => {
                const found = collectedGifts.includes(kind);
                const meta = GIFT_META[kind];
                return (
                  <div
                    key={kind}
                    className={`rounded-2xl border-[3px] border-[#2A1123] p-3 flex items-start gap-2.5 ${
                      found ? 'bg-white' : 'bg-[#F0DDD5]'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl border-2 border-[#2A1123] bg-[#FFF4EC] flex items-center justify-center shrink-0">
                      <BioGiftIcon kind={kind} collected={found} size={24} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-[#2A1123] leading-tight">
                        {found ? meta.label : 'Trésor caché'}
                      </p>
                      <p className="mt-0.5 text-[11px] font-bold text-[#5A2D41] leading-snug">
                        {found
                          ? meta.fact
                          : `Explore ${
                              meta.organ === 'stomach'
                                ? "L'Estomac"
                                : meta.organ === 'esophagus'
                                ? "L'Œsophage et le Bol alimentaire"
                                : 'La Bouche'
                            } pour le découvrir.`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'signs' && (
            <div className="space-y-2.5">
              {CELL_SIGNS.map((sign) => {
                const found = readSigns.includes(sign.id);
                return (
                  <article
                    key={sign.id}
                    className={`rounded-2xl border-[3px] border-[#2A1123] p-3.5 ${
                      found ? 'bg-white' : 'bg-[#F0DDD5]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          style={{backgroundColor: found ? sign.color : '#CBB2A8'}}
                          className="w-4 h-4 rounded-full border-2 border-[#2A1123] shrink-0"
                        />
                        <h4 className="font-display text-base font-bold text-[#2A1123]">
                          {found ? sign.title : 'Panneau inconnu'}
                        </h4>
                      </div>
                      {found && (
                        <span className="text-xs font-extrabold text-[#1F7A3E] flex items-center gap-1 whitespace-nowrap">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          Lu
                        </span>
                      )}
                    </div>
                    {found ? (
                      <div className="mt-1.5 space-y-1 text-xs font-bold text-[#4A2237] leading-relaxed">
                        <p>{sign.summary}</p>
                        <p className="text-[#7C2641]">Astuce : {sign.funFact}</p>
                      </div>
                    ) : (
                      <p className="mt-1 text-xs font-bold text-[#7C5A68]">
                        Lis ce panneau en jeu pour le débloquer dans ton carnet.
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
