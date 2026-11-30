import { useTranslations } from 'next-intl';

type DeckTallyProps = { review: number; gotIt: number };

export function DeckTally({ review, gotIt }: DeckTallyProps) {
  const t = useTranslations('practice');

  return (
    <p className="flex w-full items-center justify-between text-xs font-semibold text-muted-foreground tabular-nums md:hidden">
      <span className="flex items-center gap-1.5">
        <span className="grid h-5 min-w-6 place-items-center rounded-full bg-amber px-1.5 font-bold text-amber-foreground">
          {review}
        </span>
        {t('review')}
      </span>
      <span className="flex items-center gap-1.5">
        {t('gotIt')}
        <span className="grid h-5 min-w-6 place-items-center rounded-full bg-green px-1.5 font-bold text-green-foreground">
          {gotIt}
        </span>
      </span>
    </p>
  );
}
