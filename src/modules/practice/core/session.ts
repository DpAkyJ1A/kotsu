import { z } from 'zod';

import { CARD_STATUSES, type CardStatus } from '@/lib/card-statuses';
import type { PaletteColor } from '@/lib/palette-colors';
import { REVIEW_RESULTS, type ReviewResult } from '@/lib/review-results';

import { Source } from './source';

const SessionId = z.uuid();
const Position = z.int().min(0).max(32_767);

export const StartSessionInput = z.strictObject({
  id: z.uuidv7().optional(),
  sources: z.array(Source).min(1),
  mix: z.boolean(),
  favourWeak: z.boolean(),
  presetId: z.uuid().optional(),
});

export const GetSessionInput = z.strictObject({ id: SessionId });

export const AnswerCardInput = z.strictObject({
  sessionId: SessionId,
  position: Position,
  result: z.enum(REVIEW_RESULTS),
});

export const UndoAnswerInput = z.strictObject({
  sessionId: SessionId,
  position: Position,
  previousStatus: z.enum(CARD_STATUSES),
});

export const FinishSessionInput = z.strictObject({ id: SessionId });

export const RepeatSessionInput = z.strictObject({
  sessionId: SessionId,
  id: z.uuidv7().optional(),
});

export type SessionCard = {
  position: number;
  front: string;
  frontMarkdown: string;
  back: string;
  status: CardStatus;
  result: ReviewResult | null;
  answeredAt: Date | null;
  itemId: string;
  shelf: string;
  color: PaletteColor;
  doc: string;
};

export type Session = {
  id: string;
  presetName: string | null;
  finished: boolean;
  startedAt: Date;
  cards: SessionCard[];
};
