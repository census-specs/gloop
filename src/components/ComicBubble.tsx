import {ChevronRight} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {ActiveDialogue, BubbleAnchor} from '../game/types';

function useViewport() {
  const [size, setSize] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  }));

  useEffect(() => {
    const onResize = () => setSize({w: window.innerWidth, h: window.innerHeight});
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return size;
}

function computeBubblePosition(
  anchor: BubbleAnchor,
  bubbleW: number,
  vw: number,
  vh: number,
  extraOffset = 18
) {
  const margin = 12;
  const maxW = Math.min(bubbleW, Math.max(210, vw - margin * 2));
  const rawLeft = anchor.x - maxW / 2;
  const left = Math.max(margin, Math.min(vw - maxW - margin, rawLeft));
  const tailOffset = Math.max(24, Math.min(maxW - 24, anchor.x - left));
  // Placer la bulle au-dessus de l'orateur tout en évitant le HUD supérieur et le bas d'écran
  const rawBottom = vh - anchor.y + extraOffset;
  const maxBottom = vh - 110;
  const minBottom = 92;
  const bottom = Math.max(minBottom, Math.min(maxBottom, rawBottom));
  return {left, bottom, width: maxW, tailOffset};
}

interface ComicDialogueBubbleProps {
  dialogue: ActiveDialogue;
  onAdvance: () => void;
}

export function ComicDialogueBubble({dialogue, onAdvance}: ComicDialogueBubbleProps) {
  const {w: vw, h: vh} = useViewport();
  const isLast = dialogue.index + 1 >= dialogue.lines.length;
  const text = dialogue.lines[dialogue.index] ?? '';
  const pos = computeBubblePosition(dialogue.anchor, 286, vw, vh, 24);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={isLast ? 'Fermer la bulle de dialogue' : 'Afficher la suite du dialogue'}
      onClick={onAdvance}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onAdvance();
        }
      }}
      className="fixed inset-0 z-40 cursor-pointer touch-manipulation"
    >
      <div
        style={{
          left: `${pos.left}px`,
          bottom: `${pos.bottom}px`,
          width: `${pos.width}px`,
        }}
        className="fixed animate-pop-in"
      >
        <div className="relative rounded-[1.6rem] border-[3.5px] border-[#2A1123] bg-white px-4 py-3 text-[#2A1123] comic-shadow">
          {/* En-tête minimaliste style BD */}
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                style={{backgroundColor: dialogue.accent}}
                className="w-2.5 h-2.5 rounded-full border-2 border-[#2A1123] shrink-0"
              />
              <span className="font-display text-xs font-bold text-[#2A1123] truncate">
                {dialogue.speaker}
              </span>
            </div>
            {dialogue.lines.length > 1 && (
              <span className="text-[11px] font-extrabold text-[#7C4B5E] tabular-nums shrink-0">
                {dialogue.index + 1}/{dialogue.lines.length}
              </span>
            )}
          </div>

          {/* Texte principal dans la bulle blanche */}
          <p className="font-body text-[14px] sm:text-[15px] font-extrabold text-[#2A1123] leading-snug">
            {text}
          </p>

          {/* Indice discret pour toucher l'écran */}
          <div className="mt-1.5 flex items-center justify-end gap-0.5 text-[11px] font-display font-bold text-[#7C2641]">
            <span>{isLast ? 'Fermer' : 'Suite'}</span>
            <ChevronRight className="w-3.5 h-3.5 stroke-[3]" />
          </div>

          {/* Queue pointue orientée vers la tête du personnage */}
          <div
            style={{left: `${pos.tailOffset}px`}}
            aria-hidden="true"
            className="absolute -bottom-[15px] -translate-x-1/2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[15px] border-t-[#2A1123]"
          />
          <div
            style={{left: `${pos.tailOffset}px`}}
            aria-hidden="true"
            className="absolute -bottom-[10px] -translate-x-1/2 w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[11px] border-t-white"
          />
        </div>
      </div>
    </div>
  );
}

interface ComicThoughtBubbleProps {
  text: string;
  anchor: BubbleAnchor;
}

export function ComicThoughtBubble({text, anchor}: ComicThoughtBubbleProps) {
  const {w: vw, h: vh} = useViewport();
  const pos = computeBubblePosition(anchor, 250, vw, vh, 28);

  return (
    <div
      style={{
        left: `${pos.left}px`,
        bottom: `${pos.bottom}px`,
        width: `${pos.width}px`,
      }}
      className="pointer-events-none fixed z-20 animate-pop-in"
    >
      <div className="relative rounded-[1.8rem] border-[3px] border-[#2A1123] bg-white px-3.5 py-2 text-[#2A1123] comic-shadow-sm">
        <p className="font-body text-[12px] sm:text-[13px] font-extrabold text-[#2A1123] leading-snug text-center">
          {text}
        </p>

        {/* Petites bulles de pensée rondes pointant vers la tête de Gloop */}
        <span
          style={{left: `${pos.tailOffset}px`}}
          aria-hidden="true"
          className="absolute -bottom-[12px] -translate-x-1/2 w-3.5 h-3.5 rounded-full border-[2.5px] border-[#2A1123] bg-white"
        />
        <span
          style={{left: `${Math.max(20, Math.min(pos.width - 20, pos.tailOffset - 2))}px`}}
          aria-hidden="true"
          className="absolute -bottom-[21px] -translate-x-1/2 w-2 h-2 rounded-full border-[2px] border-[#2A1123] bg-white"
        />
      </div>
    </div>
  );
}
