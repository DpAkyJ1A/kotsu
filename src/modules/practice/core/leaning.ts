import type { ReviewResult } from '@/lib/review-results';

import type { DeckSlot } from './deck-slots';
import type { Lean, Leaning } from './swipe';

const BUTTON_GROWTH = 0.15;

export function slotLeaningOf(
  slot: DeckSlot,
  lean: Lean | null,
): Leaning | null {
  if (slot.role === 'flying')
    return { result: slot.flight.result, strength: 1 };
  return slot.role === 'top' ? lean : null;
}

export function buttonScaleOf(leaning: Leaning | null, result: ReviewResult) {
  return leaning?.result === result ? 1 + leaning.strength * BUTTON_GROWTH : 1;
}
