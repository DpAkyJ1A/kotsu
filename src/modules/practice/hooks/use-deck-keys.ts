import { useEffect, useEffectEvent } from 'react';

import { type DeckCommand, deckCommandOf } from '../core/deck-keys';

const TYPING_OR_MENUS =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="dialog"], [role="menu"], [role="listbox"]';

const PRESSED_BY_SPACE = 'button, [role="button"]';

export function useDeckKeys(onCommand: (command: DeckCommand) => void) {
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const command = deckCommandOf(event);
    if (!command || !isForTheDeck(event.target, command)) return;
    event.preventDefault();
    onCommand(command);
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      handleKeyDown(event);
    };
    document.addEventListener('keydown', listener);
    return () => {
      document.removeEventListener('keydown', listener);
    };
  }, []);
}

function isForTheDeck(target: EventTarget | null, command: DeckCommand) {
  if (!(target instanceof Element)) return true;
  if (target.closest(TYPING_OR_MENUS)) return false;
  return command.type !== 'toggleAnswer' || !target.closest(PRESSED_BY_SPACE);
}
