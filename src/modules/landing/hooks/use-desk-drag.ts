import { type PointerEvent, type RefObject, useRef } from 'react';

const TAP_SLOP_PX = 5;
const TURN_SLOP_PX = 1;

type Grip = { pointerId: number; x: number; y: number; hasMoved: boolean };

type DeskDragOptions = {
  onTap: () => void;
  raise: () => number;
  follower?: RefObject<HTMLElement | null>;
};

export function useDeskDrag({ onTap, raise, follower }: DeskDragOptions) {
  const offset = useRef({ x: 0, y: 0 });
  const grip = useRef<Grip | null>(null);

  function gripOf(event: PointerEvent<HTMLElement>) {
    const held = grip.current;
    return held?.pointerId === event.pointerId ? held : null;
  }

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0 || grip.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    grip.current = {
      pointerId: event.pointerId,
      x: event.clientX - offset.current.x,
      y: event.clientY - offset.current.y,
      hasMoved: false,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    const held = gripOf(event);
    if (!held) return;
    const pointer = onScreen(event.clientX, event.clientY);
    const next = { x: pointer.x - held.x, y: pointer.y - held.y };
    const travel = Math.hypot(
      next.x - offset.current.x,
      next.y - offset.current.y,
    );
    if (!held.hasMoved && travel < TAP_SLOP_PX) return;

    const piece = event.currentTarget;
    const moving = [piece, follower?.current].filter((element) => !!element);
    if (!held.hasMoved) {
      held.hasMoved = true;
      piece.dataset.held = 'true';
      for (const element of moving) element.style.zIndex = String(raise());
    }
    if (follower?.current) steer(follower.current, next.x - offset.current.x);
    offset.current = next;
    for (const element of moving) moveTo(element, next);
  }

  function handlePointerUp(event: PointerEvent<HTMLElement>) {
    const held = gripOf(event);
    if (!held) return;
    if (!held.hasMoved) onTap();
    letGo(event.currentTarget);
  }

  function handlePointerCancel(event: PointerEvent<HTMLElement>) {
    if (gripOf(event)) letGo(event.currentTarget);
  }

  function letGo(piece: HTMLElement) {
    grip.current = null;
    delete piece.dataset.held;
    if (follower?.current) land(follower.current);
  }

  return {
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerUp,
    onPointerCancel: handlePointerCancel,
    onLostPointerCapture: handlePointerCancel,
  };
}

function steer(element: HTMLElement, stepX: number) {
  element.dataset.moving = 'true';
  if (Math.abs(stepX) < TURN_SLOP_PX) return;
  element.dataset.heading = stepX < 0 ? 'left' : 'right';
}

function land(element: HTMLElement) {
  delete element.dataset.moving;
}

function moveTo(element: HTMLElement, offset: { x: number; y: number }) {
  element.style.setProperty('--dx', `${String(offset.x)}px`);
  element.style.setProperty('--dy', `${String(offset.y)}px`);
}

function onScreen(x: number, y: number) {
  return {
    x: Math.min(Math.max(x, 0), window.innerWidth),
    y: Math.min(Math.max(y, 0), window.innerHeight),
  };
}
