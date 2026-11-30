import { describe, expect, test } from 'vitest';

import type { DeckSlot } from './deck-slots';
import { buttonScaleOf, slotLeaningOf } from './leaning';
import { AT_REST } from './swipe';
import { deckCard } from './testing';

describe('slotLeaningOf', () => {
  test('the top card shows the drag’s lean, a card in the air its answer in full, the others nothing', () => {
    const lean = { result: 'review', strength: 0.4, rotate: -3 } as const;
    const flying: DeckSlot = {
      role: 'flying',
      card: deckCard(0, 'skip'),
      flight: { position: 0, result: 'skip', from: AT_REST },
    };

    expect(slotLeaningOf({ role: 'top', card: deckCard(1) }, lean)).toBe(lean);
    expect(slotLeaningOf(flying, lean)).toEqual({
      result: 'skip',
      strength: 1,
    });
    expect(slotLeaningOf({ role: 'next', card: deckCard(2) }, lean)).toBeNull();
  });
});

describe('buttonScaleOf', () => {
  test('grows the button of the answer the card leans to, by up to 15%', () => {
    const leaning = { result: 'got_it', strength: 0.5 } as const;

    expect(buttonScaleOf(leaning, 'got_it')).toBe(1.075);
    expect(buttonScaleOf({ ...leaning, strength: 1 }, 'got_it')).toBe(1.15);
    expect(buttonScaleOf(leaning, 'review')).toBe(1);
    expect(buttonScaleOf(null, 'got_it')).toBe(1);
  });
});
