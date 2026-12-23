import React, { useEffect, useState } from 'react';
import { PlusSquare, Share, X } from 'lucide-react';

const DISMISSED_KEY = 'ios_install_hint_dismissed_v1';

interface IOSHomeScreenHintProps {
  compact?: boolean;
}

export const IOSHomeScreenHint: React.FC<IOSHomeScreenHintProps> = ({
  compact = false,
}) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    if (isStandalone) {
      setIsVisible(false);
      return;
    }

    let dismissed = false;
    try {
      dismissed = window.localStorage.getItem(DISMISSED_KEY) === '1';
    } catch {
      dismissed = false;
    }

    if (!dismissed) {
      setIsVisible(true);
    }
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    try {
      window.localStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      // Ignore storage failures
    }
  };

  if (!isVisible) return null;

  return (
    <aside
      className={`ios-card rounded-[20px] ${compact ? 'p-3.5' : 'p-4'} flex items-start gap-3`}
      aria-label="Как добавить на экран Домой в iOS"
    >
      <div className="w-9 h-9 rounded-xl bg-white/[0.08] flex items-center justify-center shrink-0 mt-0.5">
        <Share size={17} strokeWidth={1.9} className="text-sky-300" aria-hidden="true" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[13px] font-semibold text-white leading-snug">
            Добавить на экран «Домой»
          </h3>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Скрыть подсказку"
            className="-mt-2 -mr-2 min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-white/40 hover:text-white/80 active:bg-white/[0.08] transition-colors shrink-0"
          >
            <X size={15} strokeWidth={2} />
          </button>
        </div>

        <p className="text-[12px] text-white/55 leading-relaxed mt-1">
          В Safari нажмите{' '}
          <span className="text-white/90 font-medium inline-flex items-center gap-0.5">
            «Поделиться»
            <Share size={11} className="inline mx-0.5 text-sky-300" aria-hidden="true" />
          </span>{' '}
          →{' '}
          <span className="text-white/90 font-medium inline-flex items-center gap-0.5">
            «На экран Домой»
            <PlusSquare size={11} className="inline mx-0.5 text-white/75" aria-hidden="true" />
          </span>
          , чтобы открывать погоду на весь экран.
        </p>
      </div>
    </aside>
  );
};
