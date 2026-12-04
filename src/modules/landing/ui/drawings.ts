import type { ComponentType } from 'react';

import type { Feature } from '../core/features';
import { AssistantBee } from './assistant-bee';
import { AssistantPiece } from './assistant-piece';
import { DocPiece } from './doc-piece';
import { PracticePiece } from './practice-piece';
import { SearchPiece } from './search-piece';
import { CalendarPiece, ClockPiece, SheetsPiece } from './sketch-pieces';

type PieceProps = { taps: number; month: string };

type DrawingOf<F extends Feature> = {
  drawnAs: F['status'];
  Drawing: ComponentType<PieceProps>;
  Companion?: ComponentType;
};

export const DRAWINGS: { [F in Feature as F['id']]: DrawingOf<F> } = {
  docs: { drawnAs: 'ready', Drawing: DocPiece },
  practice: { drawnAs: 'ready', Drawing: PracticePiece },
  search: { drawnAs: 'ready', Drawing: SearchPiece },
  assistant: {
    drawnAs: 'building',
    Drawing: AssistantPiece,
    Companion: AssistantBee,
  },
  calendar: { drawnAs: 'next', Drawing: CalendarPiece },
  clock: { drawnAs: 'next', Drawing: ClockPiece },
  sheets: { drawnAs: 'next', Drawing: SheetsPiece },
};
