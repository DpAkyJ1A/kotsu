import { useTranslations } from 'next-intl';

import { Button } from '@/ui/button';

type SessionDoneProps = {
  cards: number;
  isFinishing: boolean;
  onFinish: () => void;
};

export function SessionDone({
  cards,
  isFinishing,
  onFinish,
}: SessionDoneProps) {
  const t = useTranslations('practice');

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-10 text-center">
      <h2
        ref={focusOnMount}
        tabIndex={-1}
        className="text-2xl font-bold tracking-tight outline-none"
      >
        {t('sessionDone')}
      </h2>
      <p className="text-muted-foreground">{t('total', { cards })}</p>
      <Button
        size="lg"
        className="mt-6 w-full max-w-xs"
        disabled={isFinishing}
        onClick={onFinish}
      >
        {t('finish')}
      </Button>
    </div>
  );
}

function focusOnMount(element: HTMLElement | null) {
  element?.focus({ preventScroll: true });
}
