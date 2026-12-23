import {ArrowUp, Droplets, MessageCircle, Sparkles, Wind} from 'lucide-react';
import React, {useRef, useState} from 'react';

interface Props {
  mode?: 'platformer' | 'autoscroll' | 'maze';
  puddleActive: boolean;
  puffing: boolean;
  clinging: boolean;
  interactHint: {kind: 'npc' | 'sign'; label: string} | null;
  onMove: (x: number, y: number) => void;
  onJump: (held: boolean, justPressed: boolean) => void;
  onPuddleHeld: (held: boolean) => void;
  onInteract: () => void;
}

export function TouchControls({
  mode = 'platformer',
  puddleActive,
  puffing,
  clinging,
  interactHint,
  onMove,
  onJump,
  onPuddleHeld,
  onInteract,
}: Props) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({x: 0, y: 0});
  const [jumpActive, setJumpActive] = useState(false);

  const maxDist = 38;

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxDist) {
      dx = (dx / dist) * maxDist;
      dy = (dy / dist) * maxDist;
    }
    setKnob({x: dx, y: dy});
    onMove(dx / maxDist, dy / maxDist);
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateStick(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    setKnob({x: 0, y: 0});
    onMove(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between px-4 pb-safe pl-safe pr-safe">
      {/* Joystick gauche (bouger, grimper aux murs, Bas = flaque) */}
      <div
        ref={baseRef}
        onPointerDown={handleStickDown}
        onPointerMove={handleStickMove}
        onPointerUp={handleStickUp}
        onPointerCancel={handleStickUp}
        style={{touchAction: 'none'}}
        className="pointer-events-auto relative mb-2 w-[114px] h-[114px] rounded-full border-4 border-[#2A1123] bg-[#FFF4EC]/65 backdrop-blur-xs flex items-center justify-center comic-shadow"
      >
        <div className="w-[72px] h-[72px] rounded-full border-2 border-dashed border-[#2A1123]/30" />
        <div
          style={{transform: `translate(${knob.x}px, ${knob.y}px)`}}
          className="absolute w-[52px] h-[52px] rounded-full border-[3.5px] border-[#2A1123] bg-[#FFF4EC] flex items-center justify-center comic-shadow-sm transition-transform duration-75"
        >
          <span
            className={`w-4 h-4 rounded-full border-2 border-[#2A1123] ${
              clinging ? 'bg-[#4DD0C4]' : puffing ? 'bg-[#8EF5C8]' : 'bg-[#5CE67A]'
            }`}
          />
        </div>
      </div>

      {/* Boutons droits : Action, Flaque et Saut/Flotter (masqués en labyrinthe glissant) */}
      {mode === 'maze' ? (
        <div className="pointer-events-none mb-4 px-3 py-1.5 rounded-2xl border-[3px] border-[#2A1123] bg-[#FFF4EC]/90 text-[#2A1123] font-display text-xs font-bold comic-shadow-sm">
          Glisse 4 directions
        </div>
      ) : (
        <div className="pointer-events-auto mb-2 flex items-end gap-3">
          <div className="flex flex-col items-end gap-2.5">
            {interactHint && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onInteract();
                }}
                style={{touchAction: 'none'}}
                className="min-h-[46px] px-4 rounded-2xl border-[3px] border-[#2A1123] bg-[#FFC93C] text-[#2A1123] font-display font-bold text-sm flex items-center gap-1.5 comic-shadow-sm comic-press cursor-pointer animate-pop-in"
              >
                {interactHint.kind === 'npc' ? (
                  <MessageCircle className="w-4 h-4 stroke-[2.6]" />
                ) : (
                  <Sparkles className="w-4 h-4 stroke-[2.6]" />
                )}
                {interactHint.kind === 'npc' ? 'Parler' : 'Lire'}
              </button>
            )}

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onPuddleHeld(true);
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                onPuddleHeld(false);
              }}
              onPointerCancel={() => onPuddleHeld(false)}
              style={{
                touchAction: 'none',
                backgroundColor: puddleActive ? '#4DD0C4' : '#5CE67A',
              }}
              aria-label="Maintenir pour fondre en flaque"
              className="w-[64px] h-[64px] rounded-full border-4 border-[#2A1123] text-[#2A1123] flex flex-col items-center justify-center comic-shadow comic-press cursor-pointer"
            >
              <Droplets className="w-6 h-6 stroke-[2.6]" />
              <span className="font-display text-[10px] font-bold leading-none mt-0.5">
                {mode === 'autoscroll' ? 'Glisser' : 'Flaque'}
              </span>
            </button>
          </div>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              setJumpActive(true);
              onJump(true, true);
            }}
            onPointerUp={(e) => {
              e.preventDefault();
              setJumpActive(false);
              onJump(false, false);
            }}
            onPointerCancel={() => {
              setJumpActive(false);
              onJump(false, false);
            }}
            style={{touchAction: 'none'}}
            aria-label={mode === 'autoscroll' ? "Lancer un jet d'air" : "Sauter ou flotter en l'air"}
            className={`w-[88px] h-[88px] rounded-full border-4 border-[#2A1123] flex flex-col items-center justify-center text-[#2A1123] comic-shadow cursor-pointer transition-transform ${
              jumpActive
                ? 'bg-[#FFD966] translate-y-1'
                : puffing
                ? 'bg-[#CCF6FF]'
                : 'bg-[#FFF4EC]'
            }`}
          >
            {mode === 'autoscroll' || puffing ? (
              <Wind className="w-8 h-8 stroke-[2.8]" />
            ) : (
              <ArrowUp className="w-9 h-9 stroke-[3]" />
            )}
            <span className="font-display text-[11px] font-bold -mt-0.5">
              {mode === 'autoscroll' ? "Jet d'air" : puffing ? 'Flotter' : 'Saut'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
