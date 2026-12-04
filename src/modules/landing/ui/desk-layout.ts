import type { FeatureId } from '../core/features';

type Place = { piece: string; label: string };

export const DESK_SCALE =
  '[--desk-scale:0.5] min-[380px]:[--desk-scale:0.62] min-[420px]:[--desk-scale:0.68] sm:[--desk-scale:0.9] md:[--desk-scale:1] lg:[--desk-scale:0.78] xl:[--desk-scale:0.92] 2xl:[--desk-scale:1.04] [@media(min-width:1700px)_and_(min-height:1000px)]:[--desk-scale:1.18]';

const BELOW = 'top-[calc(100%+10px)] left-1';

export const DESK_LAYOUT: Record<FeatureId, Place> = {
  docs: {
    piece: 'top-0 left-0 -rotate-3 lg:top-[3.5%] lg:left-[2.5%]',
    label: BELOW,
  },
  search: {
    piece:
      'top-[3.4%] left-[54.5%] rotate-[2.5deg] lg:top-[43%] lg:left-[2.2%]',
    label: BELOW,
  },
  practice: {
    piece: 'top-[32.4%] left-[4.5%] -rotate-5 lg:top-[64%] lg:left-[13.3%]',
    label:
      'top-[calc(100%+10px)] left-1 lg:top-[40%] lg:right-[calc(100%+12px)] lg:left-auto',
  },
  assistant: {
    piece: 'top-[26.7%] left-[48%] rotate-3 lg:top-[4.3%] lg:left-[73.3%]',
    label: BELOW,
  },
  calendar: {
    piece: 'top-[66.5%] left-[1%] -rotate-2 lg:top-[39%] lg:left-[75%]',
    label: BELOW,
  },
  clock: {
    piece: 'top-[76%] left-[62.7%] rotate-4 lg:top-[66.5%] lg:left-[85.3%]',
    label: BELOW,
  },
  sheets: {
    piece: 'top-[54.5%] left-[58%] -rotate-3 lg:top-[79%] lg:left-[64.2%]',
    label:
      'top-[calc(100%+10px)] left-1 lg:top-auto lg:bottom-[calc(100%+8px)]',
  },
};
