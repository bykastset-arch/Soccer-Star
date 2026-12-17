import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { TRANSLATIONS } from '../i18n/translations';
import type { Lang } from '../types/game';

interface OfflineIndicatorProps {
  lang: Lang;
}

export function OfflineIndicator({ lang }: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();
  const t = TRANSLATIONS[lang];

  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-3 z-50 flex items-center gap-2 rounded-lg bg-amber-500/95 px-3 py-2 text-xs font-semibold text-slate-950 shadow-lg pointer-events-none">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{t.offlineNotice}</span>
    </div>
  );
}
