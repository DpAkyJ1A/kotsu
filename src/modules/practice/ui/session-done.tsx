import { cn } from 'cn';
import { useTranslations } from 'next-intl';

import { Button } from '@/ui/button';

import type { Summary } from '../core/summary';

type SessionDoneProps = {
  summary: Summary;
  isFinishing: boolean;
  onFinish: () => void;
  onRepeat: () => void;
};

export function SessionDone({
  summary: { cards, minutes, counts, sets },
  isFinishing,
  onFinish,
  onRepeat,
}: SessionDoneProps) {
  const t = useTranslations('practice');

  return (
    <div className="flex flex-1 flex-col items-center px-4 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:justify-center md:px-6">
      <div className="flex w-full max-w-md flex-1 flex-col md:flex-none">
        <h2
          ref={focusOnMount}
          tabIndex={-1}
          className="text-2xl font-bold tracking-tight outline-none"
        >
          {t('sessionDone')}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('summary.took', { cards, minutes })}
        </p>
        <div role="group" aria-label={t('summary.results')} className="mt-5">
          <dl className="grid grid-cols-3 gap-2">
            <Count
              label={t('summary.gotIt')}
              value={counts.gotIt}
              className="bg-green text-green-foreground"
            />
            <Count
              label={t('summary.review')}
              value={counts.review}
              className="bg-amber text-amber-foreground"
            />
            <Count
              label={t('summary.skipped')}
              value={counts.skipped}
              className="bg-muted text-muted-foreground"
            />
          </dl>
        </div>
        {sets.length > 1 && (
          <ul aria-label={t('summary.sets')} className="mt-5 text-sm">
            {sets.map(({ itemId, shelf, doc, ...set }) => (
              <li
                key={itemId}
                className="flex justify-between gap-3 border-b py-2.5"
              >
                <span className="truncate">
                  {t('setLabel', { shelf, doc })}
                </span>
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {t('summary.setGotIt', set)}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex gap-3 pt-6 md:mt-8">
          {counts.review > 0 && (
            <Button
              size="lg"
              className="flex-1 bg-amber text-amber-foreground hover:bg-amber/70"
              disabled={isFinishing}
              onClick={onRepeat}
            >
              {t('summary.repeat', { review: counts.review })}
            </Button>
          )}
          <Button
            size="lg"
            className="flex-1"
            disabled={isFinishing}
            onClick={onFinish}
          >
            {t('finish')}
          </Button>
        </div>
      </div>
    </div>
  );
}

type CountProps = { label: string; value: number; className: string };

function Count({ label, value, className }: CountProps) {
  return (
    <div
      className={cn('flex flex-col-reverse gap-0.5 rounded-2xl p-3', className)}
    >
      <dt className="text-xs font-semibold">{label}</dt>
      <dd className="text-2xl font-bold tabular-nums">{value}</dd>
    </div>
  );
}

function focusOnMount(element: HTMLElement | null) {
  element?.focus({ preventScroll: true });
}
