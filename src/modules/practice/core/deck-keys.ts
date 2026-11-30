import type { ReviewResult } from '@/lib/review-results';

export type DeckCommand =
  | { type: 'answer'; result: ReviewResult }
  | { type: 'toggleAnswer' }
  | { type: 'undo' };

type KeyPress = Pick<
  KeyboardEvent,
  | 'key'
  | 'code'
  | 'metaKey'
  | 'ctrlKey'
  | 'altKey'
  | 'shiftKey'
  | 'repeat'
  | 'defaultPrevented'
>;

const COMMANDS: Partial<Record<string, DeckCommand>> = {
  ArrowRight: { type: 'answer', result: 'got_it' },
  ArrowLeft: { type: 'answer', result: 'review' },
  ArrowUp: { type: 'answer', result: 'skip' },
  ' ': { type: 'toggleAnswer' },
};

const UNDO: DeckCommand = { type: 'undo' };

export function deckCommandOf(event: KeyPress): DeckCommand | null {
  if (event.repeat || event.defaultPrevented) return null;
  if (isUndo(event)) return UNDO;
  if (isModified(event)) return null;
  return COMMANDS[event.key] ?? null;
}

function isUndo(event: KeyPress) {
  return (
    (event.metaKey || event.ctrlKey) &&
    !event.altKey &&
    !event.shiftKey &&
    event.code === 'KeyZ'
  );
}

function isModified(event: KeyPress) {
  return event.metaKey || event.ctrlKey || event.altKey || event.shiftKey;
}
