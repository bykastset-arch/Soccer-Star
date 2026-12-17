import { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { TRANSLATIONS } from '../i18n/translations';
import type { Lang } from '../types/game';

interface PWAInstallButtonProps {
  lang: Lang;
}

export function PWAInstallButton({ lang }: PWAInstallButtonProps) {
  const t = TRANSLATIONS[lang];
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [guideType, setGuideType] = useState<'ios' | 'android' | null>(null);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className="flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{t.installAppBtn}</span>
      </button>
    );
  }

  if (isAndroid || isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setGuideType(isIOS ? 'ios' : 'android')}
          className="flex items-center justify-center gap-2 min-h-[44px] px-3.5 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>{isIOS ? t.installIosBtn : t.installAppBtn}</span>
        </button>

        {guideType && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 pointer-events-auto">
            <div className="w-full max-w-sm rounded-xl bg-[#101726] border border-white/15 p-6 shadow-xl text-left">
              <h3 className="font-display text-xl font-bold text-white">
                {guideType === 'ios' ? t.iosInstallTitle : t.androidInstallTitle}
              </h3>
              <ol className="mt-3 space-y-2 text-sm text-slate-300 leading-relaxed list-decimal list-inside">
                <li>{guideType === 'ios' ? t.iosInstallStep1 : t.androidInstallStep1}</li>
                <li>{guideType === 'ios' ? t.iosInstallStep2 : t.androidInstallStep2}</li>
              </ol>
              <button
                type="button"
                onClick={() => setGuideType(null)}
                className="mt-5 w-full min-h-[44px] rounded-lg bg-emerald-500 hover:bg-emerald-400 py-2.5 text-sm font-bold text-slate-950 cursor-pointer transition-colors"
              >
                {t.closeBtn}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
