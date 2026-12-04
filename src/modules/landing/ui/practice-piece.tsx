import { useTranslations } from 'next-intl';

import { CheckIcon, RotateCwIcon } from '@/ui/icons';

type PracticePieceProps = { taps: number };

export function PracticePiece({ taps }: PracticePieceProps) {
  const t = useTranslations('landing.samples');
  const isPlaying = taps > 0;
  const isAnswerShown = taps % 2 === 1;

  return (
    <div className="flex w-[168px] flex-col items-center rounded-xl bg-card p-3 shadow-md ring-1 ring-foreground/10">
      <div className="relative h-[150px] w-full">
        <div className="absolute inset-0 translate-y-1.5 scale-94 rounded-lg bg-card opacity-70 ring-1 ring-foreground/12" />
        <div
          key={taps}
          data-playing={isPlaying}
          className="absolute inset-0 flex flex-col rounded-lg bg-card p-[11px] ring-1 ring-foreground/12 motion-safe:data-[playing=true]:animate-desk-swipe"
        >
          <p className="text-[9.5px] font-bold text-muted-foreground">
            {t('practiceSet')}
          </p>
          <p className="mt-auto text-[20px] font-extrabold tracking-tight">
            {t('practiceWord')}
          </p>
          <hr className="my-2 w-full border-t-[1.5px] border-dashed border-foreground/12" />
          <p
            data-shown={isAnswerShown}
            className="mb-auto text-[13px] font-semibold text-muted-foreground blur-[5px] motion-safe:data-[playing=true]:animate-desk-reveal motion-reduce:data-[shown=true]:blur-none"
            data-playing={isPlaying}
          >
            {t('practiceAnswer')}
          </p>
        </div>
      </div>
      <div className="mt-3.5 flex gap-3">
        <span className="grid size-[34px] place-items-center rounded-full text-muted-foreground ring-1 ring-foreground/12">
          <RotateCwIcon className="size-4" />
        </span>
        <span
          key={taps}
          data-playing={isPlaying}
          className="grid size-[34px] place-items-center rounded-full bg-green text-green-foreground motion-safe:data-[playing=true]:animate-desk-press"
        >
          <CheckIcon className="size-4" />
        </span>
      </div>
    </div>
  );
}
