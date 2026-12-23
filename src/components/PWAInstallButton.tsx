import {Download, Share2, WifiOff, X} from 'lucide-react';
import {useState} from 'react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';

interface Props {
  compact?: boolean;
}

export function PWAInstallButton({compact = false}: Props) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`flex items-center justify-center gap-2 rounded-2xl border-[3px] border-[#2A1123] bg-[#4DD0C4] text-[#2A1123] font-display font-bold comic-shadow-sm comic-press cursor-pointer whitespace-nowrap shrink-0 ${
          compact ? 'min-h-[44px] px-3 text-sm' : 'min-h-[48px] px-5 text-base'
        }`}
      >
        <Download className="w-4 h-4 stroke-[2.6]" />
        Installer
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center justify-center gap-2 rounded-2xl border-[3px] border-[#2A1123] bg-[#FFF4EC] text-[#2A1123] font-display font-bold comic-shadow-sm comic-press cursor-pointer whitespace-nowrap shrink-0 ${
            compact ? 'min-h-[44px] px-3 text-sm' : 'min-h-[48px] px-5 text-base'
          }`}
        >
          <Share2 className="w-4 h-4 stroke-[2.6]" />
          Installer sur iOS
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1123]/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-3xl border-4 border-[#2A1123] bg-[#FFF4EC] p-6 comic-shadow-lg animate-pop-in">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-xl font-bold text-[#2A1123]">
                  Installer GLOOP sur iPhone
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fermer"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border-2 border-[#2A1123] bg-[#FFD8C9] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm font-bold text-[#4A2237]">
                <li>1. Appuie sur le bouton Partager en bas de Safari.</li>
                <li>2. Fais défiler et choisis « Sur l’écran d’accueil ».</li>
                <li>3. Valide avec Ajouter pour jouer en plein écran et hors-ligne.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[46px] rounded-2xl border-[3px] border-[#2A1123] bg-[#5CE67A] font-display font-bold text-[#2A1123] comic-shadow-sm comic-press cursor-pointer"
              >
                Compris !
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 rounded-2xl border-2 border-[#2A1123] bg-[#FFC93C] px-3.5 py-1.5 text-xs font-extrabold text-[#2A1123] comic-shadow-sm whitespace-nowrap pointer-events-none">
      <WifiOff className="w-3.5 h-3.5 stroke-[2.6]" />
      Mode hors-ligne actif
    </div>
  );
}
