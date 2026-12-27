'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { type AnimationEvent, useState } from 'react';

import { KotsuBee } from '@/ui/kotsu-bee';

export function NappingBee() {
  const t = useTranslations('practice');
  const [isAwake, setIsAwake] = useState(false);

  function handleAnimationEnd(event: AnimationEvent) {
    if (event.target === event.currentTarget) setIsAwake(false);
  }

  return (
    <button
      type="button"
      aria-label={t('wakeBee')}
      className="w-full max-w-[min(17.5rem,max(13.5rem,42svh))] cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      onClick={() => {
        setIsAwake(true);
      }}
    >
      <svg
        viewBox="0 -20 280 192"
        aria-hidden
        className="h-auto w-full overflow-visible"
      >
        {CARD_PLACES.map((place) => (
          <CardOutline key={place} place={place} />
        ))}
        <g
          onAnimationEnd={handleAnimationEnd}
          className={cn(
            'origin-[50%_86%] transform-fill [&_[data-slot=bee-wings]]:origin-bottom [&_[data-slot=bee-wings]]:transform-fill',
            isAwake &&
              'motion-safe:animate-nap-wake motion-safe:[&_[data-slot=bee-wings]]:animate-nap-wake-wings',
          )}
        >
          <g
            className={cn(
              'origin-[50%_86%] transform-fill',
              !isAwake && 'motion-safe:animate-nap-breathe',
            )}
          >
            <g transform="translate(84 -18)">
              <KotsuBee size={112} />
            </g>
          </g>
        </g>
        {!isAwake && <Snores />}
      </svg>
    </button>
  );
}

const CARD_PLACES = [
  'translate(92 122) rotate(-13)',
  'translate(188 122) rotate(13)',
  'translate(140 114)',
];

function CardOutline({ place }: { place: string }) {
  return (
    <g transform={place} strokeLinecap="round">
      <rect
        x="-52"
        y="-36"
        width="104"
        height="72"
        rx="14"
        className="fill-background stroke-input stroke-[1.75] [stroke-dasharray:6_6]"
      />
      <path
        d="M-32 -10H18M-32 8H4"
        className="fill-none stroke-foreground/13 stroke-5"
      />
    </g>
  );
}

const SNORES = [
  {
    place: 'translate(203 28)',
    look: 'stroke-primary/55 motion-safe:animate-nap-snore-1',
  },
  {
    place: 'translate(216 13) scale(1.35)',
    look: 'stroke-primary/75 motion-safe:animate-nap-snore-2',
  },
  {
    place: 'translate(232 -5) scale(1.75)',
    look: 'stroke-primary motion-safe:animate-nap-snore-3',
  },
];

function Snores() {
  return SNORES.map(({ place, look }) => (
    <g key={place} data-slot="snore" transform={place}>
      <path
        d="M0 -8H7L0 0H7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn('fill-none stroke-[2.4]', look)}
      />
    </g>
  ));
}
