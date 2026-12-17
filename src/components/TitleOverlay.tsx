import { useEffect, useState } from 'react';
import { Maximize2, Minimize2, Volume2, VolumeX } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { CareerSave, Lang } from '../types/game';
import { calculateOvr, getClubById, getClubName, getEffectiveAttributes } from '../data/careerData';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleOverlayProps {
  lang: Lang;
  onChangeLang: (l: Lang) => void;
  muted: boolean;
  onToggleMute: () => void;
  hasCareer: boolean;
  career: CareerSave | null;
  onContinueCareer: () => void;
  onNewCareer: () => void;
  onQuickMatch: () => void;
  onTraining: () => void;
}

export function TitleOverlay({
  lang,
  onChangeLang,
  muted,
  onToggleMute,
  hasCareer,
  career,
  onContinueCareer,
  onNewCareer,
  onQuickMatch,
  onTraining,
}: TitleOverlayProps) {
  const t = TRANSLATIONS[lang];
  const club = career ? getClubById(career.clubId) : null;
  const ovr = career ? calculateOvr(getEffectiveAttributes(career)) : 0;
  const [isFs, setIsFs] = useState(false);
  const canFs = typeof document !== 'undefined' && Boolean(document.fullscreenEnabled || (document.documentElement as unknown as { webkitRequestFullscreen?: () => void }).webkitRequestFullscreen);

  useEffect(() => {
    const onFs = () => setIsFs(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial inside sandboxed iframes
    }
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between gap-4 overflow-y-auto pointer-events-auto sm:pointer-events-none select-none bg-gradient-to-b sm:bg-gradient-to-r from-[#070b12]/92 via-[#070b12]/70 to-[#070b12]/30 sm:to-transparent px-4 py-4 sm:p-6 md:p-10 pt-safe pb-safe">
      {/* Top Bar: Language, Install & Audio */}
      <div className="flex items-center justify-between gap-2 w-full pointer-events-auto shrink-0">
        <div className="flex items-center gap-1 bg-[#0e1522]/90 border border-white/10 rounded-lg p-1">
          <button
            type="button"
            onClick={() => onChangeLang('ru')}
            className={`min-h-[38px] min-w-[44px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              lang === 'ru' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            RU
          </button>
          <button
            type="button"
            onClick={() => onChangeLang('uk')}
            className={`min-h-[38px] min-w-[44px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              lang === 'uk' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            UA
          </button>
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton lang={lang} />
          {canFs && (
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={t.fullscreenBtn}
              title={t.fullscreenBtn}
              className="flex items-center justify-center w-11 h-11 rounded-lg bg-[#0e1522]/90 border border-white/10 text-slate-200 hover:text-white hover:border-emerald-400/50 transition-colors cursor-pointer shrink-0"
            >
              {isFs ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? t.unmuteAudio : t.muteAudio}
            className="flex items-center justify-center w-11 h-11 rounded-lg bg-[#0e1522]/90 border border-white/10 text-slate-200 hover:text-white hover:border-emerald-400/50 transition-colors cursor-pointer shrink-0"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Left-aligned Hero Lockup over calm negative space */}
      <div className="max-w-xl my-auto py-2 pointer-events-auto">
        <svg
          viewBox="0 0 460 110"
          className="w-full max-w-[300px] sm:max-w-[420px] h-auto mb-2.5 sm:mb-3"
          role="img"
          aria-label="Soccer Star 3D"
        >
          <defs>
            <linearGradient id="starGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#facc15" />
            </linearGradient>
          </defs>
          {/* Shield + Star emblem */}
          <path
            d="M36 12L64 20V46C64 68 51 84 36 92C21 84 8 68 8 46V20L36 12Z"
            fill="#0f172a"
            stroke="url(#starGrad)"
            strokeWidth="3.5"
          />
          <polygon
            points="36,29 41,43 56,43 44,52 48,66 36,57 24,66 28,52 16,43 31,43"
            fill="url(#starGrad)"
          />
          <text
            x="82"
            y="54"
            fill="#f8fafc"
            fontFamily="Oswald, sans-serif"
            fontWeight="700"
            fontSize="44"
            letterSpacing="1.5"
          >
            SOCCER STAR
          </text>
          <text
            x="84"
            y="84"
            fill="#34d399"
            fontFamily="Oswald, sans-serif"
            fontWeight="600"
            fontSize="24"
            letterSpacing="4"
          >
            PRO CAREER 3D
          </text>
        </svg>

        <p className="text-slate-300 text-sm sm:text-base md:text-lg mb-5 sm:mb-7 max-w-md leading-relaxed">
          {t.gameSubtitle}
        </p>

        {hasCareer && career && club && (
          <div className="mb-4 sm:mb-5 text-xs sm:text-sm text-slate-300 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-semibold text-white">{career.playerName}</span>
            <span aria-hidden="true">·</span>
            <span>{getClubName(club, lang)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-emerald-400 font-bold">OVR {ovr}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-amber-300">{career.stats.goals} {t.goalsScored.toLowerCase()}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 sm:gap-3">
          {hasCareer ? (
            <>
              <button
                type="button"
                onClick={onContinueCareer}
                className="min-h-[48px] px-7 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-bold text-base tracking-wide transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.continueCareer}
              </button>
              <button
                type="button"
                onClick={onNewCareer}
                className="min-h-[46px] px-5 py-3 rounded-lg bg-[#111927] hover:bg-[#192438] active:scale-[0.99] border border-white/15 text-slate-100 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.newCareer}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onNewCareer}
              className="min-h-[48px] px-8 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-bold text-base tracking-wide transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.newCareer}
            </button>
          )}

          <button
            type="button"
            onClick={onQuickMatch}
            className="min-h-[46px] px-5 py-3 rounded-lg bg-[#111927] hover:bg-[#192438] active:scale-[0.99] border border-white/15 text-slate-100 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.quickMatch}
          </button>

          <button
            type="button"
            onClick={onTraining}
            className="min-h-[46px] px-5 py-3 rounded-lg bg-[#111927] hover:bg-[#192438] active:scale-[0.99] border border-white/15 text-amber-300 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.freeKickTraining}
          </button>
        </div>
      </div>

      {/* Single flat control hint line (mobile touch hint vs desktop) */}
      <div className="text-xs text-slate-400 tracking-wide shrink-0">
        <span className="sm:hidden">{t.mobileControlHintTitle}</span>
        <span className="hidden sm:inline">{t.controlHintTitle}</span>
      </div>
    </div>
  );
}
