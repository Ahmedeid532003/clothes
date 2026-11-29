import { useCallback, useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { cn } from '@/lib/utils';

type FullscreenToggleProps = {
  className?: string;
};

export function FullscreenToggle({ className }: FullscreenToggleProps) {
  const { t } = useLanguage();
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggle = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      /* المتصفح قد يمنع ملء الشاشة */
    }
  }, []);

  const label = isFullscreen ? t('fullscreen.exit') : t('fullscreen.enter');

  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(
        'app-topbar-icon-btn flex h-8 w-8 items-center justify-center rounded-[5px] border border-slate-200 bg-white text-slate-700 transition-all hover:border-[#FF6900] hover:text-[#FF6900]',
        className,
      )}
      aria-label={label}
      title={label}
    >
      {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
    </button>
  );
}
