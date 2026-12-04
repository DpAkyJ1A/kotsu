'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { type ReactNode, useRef } from 'react';

import { FEATURES } from '../core/features';
import { DESK_SCALE } from './desk-layout';
import { DeskPiece } from './desk-piece';
import { PencilArrow } from './pencil-arrow';

const FIRST_RAISED_LAYER = 10;

type DeskProps = {
  month: string;
  children: ReactNode;
  legend: ReactNode;
};

export function Desk({ month, children, legend }: DeskProps) {
  const t = useTranslations('landing');
  const topLayer = useRef(FIRST_RAISED_LAYER);
  const raise = () => {
    topLayer.current += 1;
    return topLayer.current;
  };

  return (
    <div
      className={cn(
        'relative isolate flex flex-1 flex-col lg:block lg:min-h-150',
        DESK_SCALE,
      )}
    >
      <div className="relative z-10 px-5 pt-6 text-center sm:px-10 lg:absolute lg:top-[43%] lg:left-1/2 lg:w-xl lg:-translate-1/2 lg:p-0 xl:w-2xl">
        {children}
      </div>
      <div className="relative mx-auto mt-18 h-[calc(880px*var(--desk-scale))] w-[min(100%-2.5rem,calc(550px*var(--desk-scale)))] lg:static lg:m-0 lg:h-auto lg:w-auto">
        {FEATURES.map((feature) => (
          <DeskPiece
            key={feature.id}
            feature={feature}
            month={month}
            raise={raise}
          />
        ))}
        <p
          aria-hidden
          className="absolute -top-14 right-2 flex items-start gap-1 font-hand text-2xl/none text-muted-foreground lg:top-[calc(3.5%+8px)] lg:right-auto lg:left-[calc(2.5%+340px*var(--desk-scale))] lg:text-[27px]/none"
        >
          <PencilArrow direction="down-left" className="mt-2.5" />
          <span className="lg:hidden">{t('tapToTry')}</span>
          <span className="hidden lg:inline">{t('tryMoving')}</span>
        </p>
      </div>
      <div className="relative z-10 flex justify-center px-5 pt-4 pb-10 lg:absolute lg:bottom-6 lg:left-1/2 lg:-translate-x-1/2 lg:p-0">
        {legend}
      </div>
    </div>
  );
}
