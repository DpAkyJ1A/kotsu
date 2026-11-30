import { type RefObject, useEffectEvent, useLayoutEffect } from 'react';

export function useSlideBack(
  ref: RefObject<HTMLElement | null>,
  isHeldAway: boolean,
  onRelease: () => void,
) {
  const release = useEffectEvent(onRelease);

  useLayoutEffect(() => {
    if (!isHeldAway) return;
    ref.current?.getBoundingClientRect();
    release();
  }, [ref, isHeldAway]);
}
