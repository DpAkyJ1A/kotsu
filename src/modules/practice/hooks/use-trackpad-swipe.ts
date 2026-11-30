import { type RefObject, useEffect, useEffectEvent, useState } from 'react';

import type { ReviewResult } from '@/lib/review-results';

import { distanceToDecide, type Drag, type Size } from '../core/swipe';
import { WHEEL_IDLE, type WheelGesture, wheelStep } from '../core/trackpad';
import { isInSidewaysScroller } from './sideways-scroller';

type CardDrag = { card: number; drag: Drag };

const QUIET_MS = 150;

export function useTrackpadSwipe(
  areaRef: RefObject<HTMLElement | null>,
  stackRef: RefObject<HTMLElement | null>,
  card: number | undefined,
  onSwipe: (result: ReviewResult, drag: Drag) => void,
): Drag | null {
  const [followed, setFollowed] = useState<CardDrag | null>(null);
  const currentCard = useEffectEvent(() => card);
  const swipe = useEffectEvent(onSwipe);

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    let gesture: WheelGesture = WHEEL_IDLE;
    let gestureCard: number | undefined;
    let quiet: ReturnType<typeof setTimeout> | undefined;

    const settle = () => {
      gesture = WHEEL_IDLE;
      setFollowed(null);
    };

    const onWheel = (event: WheelEvent) => {
      const at = currentCard();
      const stack = stackRef.current;
      if (at === undefined || !stack || !isTrackpadScroll(event)) return;
      if (gesture.phase === 'idle') {
        if (isInSidewaysScroller(event.target)) return;
        gestureCard = at;
      }
      clearTimeout(quiet);
      quiet = setTimeout(settle, QUIET_MS);
      const size = sizeOf(stack);
      const delta = { x: event.deltaX, y: event.deltaY };
      const step = wheelStep(gesture, delta, distanceToDecide(size).sideways);
      gesture = step.gesture;
      if (!step.isOurs) return;
      event.preventDefault();
      if (gestureCard !== at) return;
      if (step.swiped) {
        setFollowed(null);
        swipe(step.swiped.result, sidewaysDrag(step.swiped.x, size));
      } else if (gesture.phase === 'following') {
        setFollowed({ card: at, drag: sidewaysDrag(gesture.x, size) });
      }
    };

    area.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      area.removeEventListener('wheel', onWheel);
      clearTimeout(quiet);
    };
  }, [areaRef, stackRef]);

  return followed && followed.card === card ? followed.drag : null;
}

function isTrackpadScroll(event: WheelEvent) {
  return (
    !event.ctrlKey &&
    !event.shiftKey &&
    event.deltaMode === WheelEvent.DOM_DELTA_PIXEL
  );
}

function sizeOf(element: HTMLElement): Size {
  const { width, height } = element.getBoundingClientRect();
  return { width, height };
}

function sidewaysDrag(x: number, size: Size): Drag {
  return { x, y: 0, size, grabbedRight: x > 0 };
}
