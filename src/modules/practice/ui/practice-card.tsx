import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useId, useRef } from 'react';

import { Chip } from '@/ui/chip';

import type { SessionCard } from '../core/session';
import {
  isShortAnswer,
  type QuestionSize,
  questionSizeOf,
} from '../core/text-size';
import { useScrollsInside } from '../hooks/use-scrolls-inside';
import { useTapToFlip } from '../hooks/use-tap-to-flip';

type PracticeCardProps = {
  card: SessionCard;
  question: ReactNode;
  answer: ReactNode;
  isActive: boolean;
  isRevealed: boolean;
  onFlip: () => void;
};

const QUESTION_SIZE: Record<QuestionSize, string> = {
  large: 'text-4xl leading-tight md:text-5xl',
  medium: 'text-2xl leading-snug md:text-3xl',
  small: 'text-xl leading-snug md:text-2xl',
};

export function PracticeCard({
  card,
  question,
  answer,
  isActive,
  isRevealed,
  onFlip,
}: PracticeCardProps) {
  const t = useTranslations('practice');
  const questionId = useId();
  const tapRef = useTapToFlip<HTMLDivElement>(onFlip);
  const setLabel = t('setLabel', { shelf: card.shelf, doc: card.doc });

  return (
    <div
      ref={tapRef}
      className="absolute inset-0 cursor-pointer perspective-[1600px]"
    >
      <div
        className={cn(
          'absolute inset-0 transition-transform duration-400 ease-out transform-3d motion-reduce:transition-none',
          isRevealed && 'rotate-y-180',
        )}
      >
        <CardFace
          isShown={!isRevealed}
          isActive={isActive}
          labelledBy={questionId}
        >
          <Chip color={card.color}>{setLabel}</Chip>
          <div className="flex flex-1 items-center justify-center py-6 text-center">
            <h2
              id={questionId}
              className={cn(
                'font-extrabold tracking-tight text-balance wrap-break-word',
                QUESTION_SIZE[questionSizeOf(card.front)],
              )}
            >
              {question}
            </h2>
          </div>
          <FlipHint
            tap={t('flipHint.tapFront')}
            click={t('flipHint.clickFront')}
          />
        </CardFace>
        <CardFace isShown={isRevealed} isActive={isActive} isBack>
          <Chip color={card.color}>{setLabel}</Chip>
          <p className="mt-3 text-center text-sm font-semibold wrap-break-word text-muted-foreground">
            {question}
          </p>
          {isShortAnswer(card.back) ? (
            <div className="flex flex-1 items-center justify-center py-6 text-center *:text-2xl *:leading-snug *:font-bold md:*:text-3xl">
              {answer}
            </div>
          ) : (
            <div className="mt-4 flex-1 border-t border-dashed pt-4">
              {answer}
            </div>
          )}
          <FlipHint
            tap={t('flipHint.tapBack')}
            click={t('flipHint.clickBack')}
          />
        </CardFace>
      </div>
    </div>
  );
}

type CardFaceProps = {
  isShown: boolean;
  isActive: boolean;
  isBack?: boolean;
  labelledBy?: string;
  children: ReactNode;
};

function CardFace({
  isShown,
  isActive,
  isBack = false,
  labelledBy,
  children,
}: CardFaceProps) {
  const ref = useRef<HTMLElement>(null);
  const scrolls = useScrollsInside(ref);

  useEffect(() => {
    if (isShown && isActive) ref.current?.focus({ preventScroll: true });
  }, [isShown, isActive]);

  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-labelledby={labelledBy}
      aria-hidden={!isShown}
      inert={!isShown}
      data-side={isBack ? 'back' : 'front'}
      className={cn(
        'absolute inset-0 flex flex-col overflow-y-auto rounded-2xl border bg-card px-5 py-5 text-card-foreground shadow-md outline-none backface-hidden md:px-8 md:py-6',
        scrolls ? 'touch-pan-y' : 'touch-none',
        isBack && 'rotate-y-180',
        !isShown && 'motion-reduce:invisible',
      )}
    >
      {children}
    </section>
  );
}

function FlipHint({ tap, click }: { tap: string; click: string }) {
  return (
    <p aria-hidden className="text-center text-xs text-muted-foreground">
      <span className="pointer-fine:hidden">{tap}</span>
      <span className="pointer-coarse:hidden">{click}</span>
    </p>
  );
}
