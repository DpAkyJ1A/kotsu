import type { MouseEvent } from 'react';

export function ignoreThePressOffTheText(event: MouseEvent) {
  if (isOffTheText(event.target)) event.preventDefault();
}

export function isOffTheText(target: EventTarget) {
  return (
    target instanceof Element &&
    target.closest('[contenteditable]')?.getAttribute('contenteditable') ===
      'false'
  );
}
