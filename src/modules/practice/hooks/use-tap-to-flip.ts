import { useEffect, useEffectEvent, useRef } from 'react';

const ITS_OWN_CLICK = 'a, button, input, textarea, select, summary';

export function useTapToFlip<Target extends HTMLElement>(onTap: () => void) {
  const ref = useRef<Target>(null);
  const handleClick = useEffectEvent((event: MouseEvent) => {
    if (isRepeatedClick(event) || hasItsOwnClick(event.target)) return;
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

function hasItsOwnClick(target: EventTarget | null) {
  return target instanceof Element && target.closest(ITS_OWN_CLICK) !== null;
}

function isSelectingText() {
  return document.getSelection()?.type === 'Range';
}
