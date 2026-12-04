import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import {
  drawInPencil,
  type PencilDrawing,
  type PencilShape,
} from '../core/pencil';

const HEATMAP_ORIGIN = { x: 16, y: 42 };
const HEATMAP_COLUMNS = 7;
const HEATMAP_ROWS = 3;
const HEATMAP_STEP = 30;
const HEATMAP_CELL = 20;
const HATCHED_DAYS = [2, 3, 5, 9, 10, 11, 16, 17];

const heatmapCell = (day: number) =>
  [
    HEATMAP_ORIGIN.x + (day % HEATMAP_COLUMNS) * HEATMAP_STEP,
    HEATMAP_ORIGIN.y + Math.floor(day / HEATMAP_COLUMNS) * HEATMAP_STEP,
  ] as const;

const CALENDAR = drawInPencil(
  [
    { box: [4, 4, 228, 130] },
    { line: [4, 30, 232, 30] },
    ...Array.from(
      { length: HEATMAP_COLUMNS * HEATMAP_ROWS },
      (_, day): PencilShape => ({
        box: [...heatmapCell(day), HEATMAP_CELL, HEATMAP_CELL],
      }),
    ),
    ...HATCHED_DAYS.map((day): PencilShape => ({
      hatch: [...heatmapCell(day), HEATMAP_CELL],
    })),
  ],
  3,
);

const CLOCK = drawInPencil(
  [
    { circle: [75, 75, 62] },
    { line: [75, 75, 75, 34] },
    { line: [75, 75, 102, 92] },
    { line: [75, 17, 75, 25] },
    { line: [133, 75, 125, 75] },
    { line: [75, 133, 75, 125] },
    { line: [17, 75, 25, 75] },
  ],
  11,
);

const SHEETS = drawInPencil(
  [
    { box: [4, 4, 202, 120] },
    { line: [4, 34, 206, 34] },
    { line: [4, 64, 206, 64] },
    { line: [4, 94, 206, 94] },
    { line: [64, 4, 64, 124] },
    { line: [136, 4, 136, 124] },
  ],
  23,
);

type CalendarPieceProps = { month: string };

export function CalendarPiece({ month }: CalendarPieceProps) {
  return (
    <Sketch width={236} height={138} drawing={CALENDAR}>
      <text x="16" y="22" className="capitalize">
        {month}
      </text>
    </Sketch>
  );
}

export function ClockPiece() {
  return (
    <Sketch width={150} height={150} drawing={CLOCK}>
      <text x="75" y="118" textAnchor="middle">
        {'25:00'}
      </text>
    </Sketch>
  );
}

export function SheetsPiece() {
  const t = useTranslations('landing.samples');

  return (
    <Sketch width={210} height={128} drawing={SHEETS}>
      <text x="14" y="24">
        {t('sheetsColumn')}
      </text>
      <text x="72" y="112">
        {'=SUM(B2:B4)'}
      </text>
    </Sketch>
  );
}

type SketchProps = {
  width: number;
  height: number;
  drawing: PencilDrawing;
  children: ReactNode;
};

function Sketch({ width, height, drawing, children }: SketchProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox={[0, 0, width, height].join(' ')}
      className="overflow-visible text-muted-foreground [&_text]:fill-current [&_text]:text-[12px] [&_text]:font-semibold"
    >
      <g className="fill-none stroke-current stroke-[1.3] [stroke-linecap:round]">
        {drawing.strokes.map((stroke, index) => (
          <path key={index} d={stroke} />
        ))}
        {drawing.echoes.map((echo, index) => (
          <path key={index} d={echo} className="opacity-45" />
        ))}
      </g>
      {children}
    </svg>
  );
}
