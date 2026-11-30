import { useEffect, useEffectEvent, useRef } from 'react';

import { hasItsOwnPress } from './its-own-press';

export function useTapToFlip<Target extends HTMLElement>(onTap: () => void) {
  const ref = useRef<Target>(null);
  const handleClick = useEffectEvent((event: MouseEvent) => {
    if (isRepeatedClick(event) || hasItsOwnPress(event.target)) return;
    if (isSelectingText()) return;
    onTap();
  });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const listener = (event: MouseEvent) => {
      handleClick(event);
    };
    element.addEventListener('click', listener);
    return () => {
      element.removeEventListener('click', listener);
    };
  }, []);

  return ref;
}

function isRepeatedClick(event: MouseEvent) {
  return event.detail > 1;
}

function isSelectingText() {
  return document.getSelection()?.type === 'Range';
}
