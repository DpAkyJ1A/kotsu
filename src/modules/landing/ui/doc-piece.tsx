import { cn } from 'cn';
import { useTranslations } from 'next-intl';

import { ChevronDownIcon, ChevronRightIcon } from '@/ui/icons';

import { Caret } from './caret';

const TOOLBAR = ['H1', 'H2', null, 'B', 'I', '•', null] as const;

type DocPieceProps = { taps: number };

export function DocPiece({ taps }: DocPieceProps) {
  const t = useTranslations('landing.samples');
  const isFirstCardOpen = taps % 2 === 0;

  return (
    <div className="w-[300px] rounded-xl bg-card p-3.5 shadow-md ring-1 ring-foreground/10">
      <div className="mb-3 flex gap-1">
        {TOOLBAR.map((button, index) =>
          button ? (
            <span
              key={button}
              className="grid h-[22px] min-w-[22px] place-items-center rounded-[6px] bg-muted px-1 text-[10.5px] font-extrabold text-foreground/65"
            >
              {button}
            </span>
          ) : (
            <span key={index} className="mx-0.5 my-1 w-px bg-foreground/12" />
          ),
        )}
        <span className="grid h-[22px] min-w-[22px] place-items-center rounded-[6px] bg-violet px-1 text-[10.5px] font-extrabold text-violet-foreground">
          {'??'}
        </span>
      </div>
      <p className="text-[19px] font-extrabold tracking-tight">
        {t('docTitle')}
        <Caret />
      </p>
      <p className="mt-0.5 mb-2.5 text-[11.5px] font-semibold text-muted-foreground">
        {t('docCounts')}
      </p>
      <div className="grid gap-1.5">
        <SampleCard
          question={t('firstQuestion')}
          status={t('reviewStatus')}
          statusClassName="bg-amber text-amber-foreground"
          answer={isFirstCardOpen ? t('firstAnswer') : null}
        />
        <SampleCard
          question={t('secondQuestion')}
          status={t('newStatus')}
          statusClassName="bg-background text-violet-foreground"
          answer={null}
        />
      </div>
    </div>
  );
}

type SampleCardProps = {
  question: string;
  status: string;
  statusClassName: string;
  answer: string | null;
};

function SampleCard({
  question,
  status,
  statusClassName,
  answer,
}: SampleCardProps) {
  const Chevron = answer ? ChevronDownIcon : ChevronRightIcon;

  return (
    <div className="rounded-[10px] bg-violet px-2.5 py-2 text-[12.5px]">
      <p className="flex items-center gap-1.5 font-bold">
        <Chevron className="size-[13px] shrink-0 text-violet-foreground" />
        {question}
        <span
          className={cn(
            'ml-auto rounded-full px-[7px] py-0.5 text-[10px] font-extrabold whitespace-nowrap',
            statusClassName,
          )}
        >
          {status}
        </span>
      </p>
      {answer && (
        <p className="mt-1 ml-[19px] text-[12px] text-foreground/75">
          {answer}
        </p>
      )}
    </div>
  );
}
