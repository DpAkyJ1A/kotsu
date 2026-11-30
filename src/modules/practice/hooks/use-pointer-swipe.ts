import { type RefObject, useEffect, useEffectEvent, useState } from 'react';

import type { ReviewResult } from '@/lib/review-results';

import {
  type Drag,
  hasMoved,
  type Offset,
  type Sample,
  type Size,
  swipeResultOf,
  velocityOf,
  withSample,
} from '../core/swipe';
import { hasItsOwnPress } from './its-own-press';
import { isInSidewaysScroller } from './sideways-scroller';

type Gesture = {
  stack: HTMLElement;
  pointerId: number;
  card: number;
  origin: Offset;
  size: Size;
  grabbedRight: boolean;
  samples: Sample[];
  isDragging: boolean;
};

type CardDrag = { card: number; drag: Drag };

const TOP_CARD = '[data-deck="top"]';

export function usePointerSwipe(
  areaRef: RefObject<HTMLElement | null>,
  stackRef: RefObject<HTMLElement | null>,
  card: number | undefined,
  onSwipe: (result: ReviewResult, drag: Drag) => void,
): Drag | null {
  const [dragged, setDragged] = useState<CardDrag | null>(null);
  const currentCard = useEffectEvent(() => card);
  const swipe = useEffectEvent(onSwipe);

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    let gesture: Gesture | null = null;

    const begin = (event: PointerEvent) => {
      const at = currentCard();
      const stack = stackRef.current;
      if (at === undefined || !stack || !isDragStart(event)) return;
      const box = stack.getBoundingClientRect();
      gesture = {
        stack,
        pointerId: event.pointerId,
        card: at,
        origin: { x: event.clientX, y: event.clientY },
        size: { width: box.width, height: box.height },
        grabbedRight: event.clientX > box.left + box.width / 2,
        samples: [],
        isDragging: false,
      };
    };

    const move = (event: PointerEvent) => {
      if (event.pointerId !== gesture?.pointerId) return;
      if (event.buttons === 0) {
        gesture = null;
        return;
      }
      const offset = offsetOf(gesture, event);
      if (!gesture.isDragging && !hasMoved(offset)) return;
      if (!gesture.isDragging) startDragging(gesture.stack, event.pointerId);
      gesture = {
        ...gesture,
        isDragging: true,
        samples: withSample(gesture.samples, sampleOf(offset, event)),
      };
      setDragged({ card: gesture.card, drag: dragOf(gesture, offset) });
    };

    const end = (event: PointerEvent) => {
      if (event.pointerId !== gesture?.pointerId) return;
      const ended = gesture;
      gesture = null;
      if (!ended.isDragging) return;
      setDragged(null);
      const offset = offsetOf(ended, event);
      const drag = dragOf(ended, offset);
      const samples = withSample(ended.samples, sampleOf(offset, event));
      const result = swipeResultOf(drag, velocityOf(samples));
      if (result && ended.card === currentCard()) swipe(result, drag);
    };

    const cancel = (event: PointerEvent) => {
      if (event.pointerId !== gesture?.pointerId) return;
      gesture = null;
      setDragged(null);
    };

    area.addEventListener('pointerdown', begin);
    area.addEventListener('pointermove', move);
    area.addEventListener('pointerup', end);
    area.addEventListener('pointercancel', cancel);
    return () => {
      area.removeEventListener('pointerdown', begin);
      area.removeEventListener('pointermove', move);
      area.removeEventListener('pointerup', end);
      area.removeEventListener('pointercancel', cancel);
    };
  }, [areaRef, stackRef]);

  return dragged && dragged.card === card ? dragged.drag : null;
}

function isDragStart(event: PointerEvent) {
  const { target } = event;
  return (
    event.isPrimary &&
    event.button === 0 &&
    target instanceof Element &&
    target.closest(TOP_CARD) !== null &&
    !hasItsOwnPress(target) &&
    !isInSidewaysScroller(target)
  );
}

function offsetOf({ origin }: Gesture, event: PointerEvent): Offset {
  return { x: event.clientX - origin.x, y: event.clientY - origin.y };
}

function sampleOf(offset: Offset, event: PointerEvent): Sample {
  return { ...offset, at: event.timeStamp };
}

function dragOf({ size, grabbedRight }: Gesture, offset: Offset): Drag {
  return { ...offset, size, grabbedRight };
}

function startDragging(stack: HTMLElement, pointerId: number) {
  stack.setPointerCapture(pointerId);
  document.getSelection()?.removeAllRanges();
}
