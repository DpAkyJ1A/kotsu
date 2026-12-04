import { useRef } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { cdp } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { useDeskDrag } from './use-desk-drag';

const START = { x: 100, y: 100 };
const MOUSE_POINTER_ID = 1;
const SECOND_FINGER_ID = 2;

function Piece({ onTap }: { onTap: () => void }) {
  const follower = useRef<HTMLDivElement>(null);
  const drag = useDeskDrag({ onTap, raise: () => 11, follower });
  return (
    <>
      <div data-testid="follower" ref={follower} />
      <div
        data-testid="piece"
        {...drag}
        style={{
          position: 'absolute',
          top: 48,
          left: 48,
          width: 160,
          height: 160,
          touchAction: 'none',
          translate: 'var(--dx, 0px) var(--dy, 0px)',
        }}
      />
    </>
  );
}

async function mouse(
  type: 'mousePressed' | 'mouseMoved' | 'mouseReleased',
  x: number,
  y: number,
) {
  await cdp().send('Input.dispatchMouseEvent', {
    type,
    x,
    y,
    button: 'left',
    buttons: type === 'mouseReleased' ? 0 : 1,
    clickCount: 1,
  });
}

async function drag(path: readonly (readonly [number, number])[]) {
  const [first, ...rest] = path;
  if (!first) return;
  await mouse('mousePressed', ...first);
  for (const point of rest) await mouse('mouseMoved', ...point);
  const last = rest.at(-1) ?? first;
  await mouse('mouseReleased', ...last);
}

function pointer(
  piece: HTMLElement,
  type: 'pointerdown' | 'pointermove' | 'pointercancel',
  pointerId: number,
  x: number,
  y: number,
) {
  piece.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      pointerId,
      clientX: x,
      clientY: y,
      button: 0,
    }),
  );
}

async function renderPiece() {
  const onTap = vi.fn();
  const screen = await render(<Piece onTap={onTap} />);
  const piece = screen.getByTestId('piece').element();
  const follower = screen.getByTestId('follower').element();
  if (!(piece instanceof HTMLElement) || !(follower instanceof HTMLElement)) {
    throw new Error('No piece');
  }
  return { onTap, piece, follower };
}

describe('useDeskDrag', () => {
  test('a press without moving is a tap and leaves the piece where it was', async () => {
    const { onTap, piece } = await renderPiece();
    const before = piece.getBoundingClientRect();

    await drag([[START.x, START.y]]);

    expect(onTap).toHaveBeenCalledOnce();
    expect(piece.getBoundingClientRect()).toEqual(before);
  });

  test('a hand that shakes a little still taps', async () => {
    const { onTap } = await renderPiece();

    await drag([
      [START.x, START.y],
      [START.x + 2, START.y + 3],
    ]);

    expect(onTap).toHaveBeenCalledOnce();
  });

  test('dragging moves the piece by as much as the pointer went, and is not a tap', async () => {
    const { onTap, piece } = await renderPiece();
    const before = piece.getBoundingClientRect();

    await drag([
      [START.x, START.y],
      [START.x + 40, START.y + 20],
      [START.x + 90, START.y + 60],
    ]);

    const after = piece.getBoundingClientRect();
    expect(after.left - before.left).toBe(90);
    expect(after.top - before.top).toBe(60);
    expect(onTap).not.toHaveBeenCalled();
  });

  test('a second drag goes on from where the first one put the piece', async () => {
    const { piece } = await renderPiece();
    const before = piece.getBoundingClientRect();

    await drag([
      [START.x, START.y],
      [START.x + 50, START.y],
    ]);
    await drag([
      [START.x + 50, START.y],
      [START.x + 50, START.y + 70],
    ]);

    const after = piece.getBoundingClientRect();
    expect(after.left - before.left).toBe(50);
    expect(after.top - before.top).toBe(70);
  });

  test('while held the piece rises over the others, and lets go on release', async () => {
    const { piece } = await renderPiece();

    await mouse('mousePressed', START.x, START.y);
    await mouse('mouseMoved', START.x + 30, START.y);
    expect(piece.dataset.held).toBe('true');
    expect(piece.style.zIndex).toBe('11');

    await mouse('mouseReleased', START.x + 30, START.y);
    expect(piece.dataset.held).toBeUndefined();
  });

  test('a pointer pulled off the screen keeps the grabbed spot on it, so the piece is never lost', async () => {
    const { piece } = await renderPiece();
    const before = piece.getBoundingClientRect();

    await drag([
      [START.x, START.y],
      [START.x - 50, START.y],
      [-300, -300],
    ]);

    const after = piece.getBoundingClientRect();
    expect(after.left - before.left).toBe(-START.x);
    expect(after.top - before.top).toBe(-START.y);
  });

  test('a cancelled press is neither a tap nor a drag', async () => {
    const { onTap, piece } = await renderPiece();

    await mouse('mousePressed', START.x, START.y);
    pointer(piece, 'pointercancel', MOUSE_POINTER_ID, START.x, START.y);
    await mouse('mouseReleased', START.x, START.y);

    expect(onTap).not.toHaveBeenCalled();
    expect(piece.dataset.held).toBeUndefined();
  });

  test('a second finger cannot take a piece that is already held', async () => {
    const { piece } = await renderPiece();
    const before = piece.getBoundingClientRect();

    await mouse('mousePressed', START.x, START.y);
    await mouse('mouseMoved', START.x + 20, START.y);
    pointer(piece, 'pointerdown', SECOND_FINGER_ID, START.x + 200, START.y);
    pointer(
      piece,
      'pointermove',
      SECOND_FINGER_ID,
      START.x + 300,
      START.y + 300,
    );
    await mouse('mouseMoved', START.x + 40, START.y + 10);
    await mouse('mouseReleased', START.x + 40, START.y + 10);

    const after = piece.getBoundingClientRect();
    expect(after.left - before.left).toBe(40);
    expect(after.top - before.top).toBe(10);
  });

  test('a follower goes where the piece goes and rises with it', async () => {
    const { follower } = await renderPiece();

    await drag([
      [START.x, START.y],
      [START.x + 60, START.y + 30],
    ]);

    expect(follower.style.getPropertyValue('--dx')).toBe('60px');
    expect(follower.style.getPropertyValue('--dy')).toBe('30px');
    expect(follower.style.zIndex).toBe('11');
  });

  test('a follower faces the way the piece goes, and lands when it is let go', async () => {
    const { follower } = await renderPiece();

    await mouse('mousePressed', START.x, START.y);
    await mouse('mouseMoved', START.x - 40, START.y);
    expect(follower.dataset.heading).toBe('left');
    expect(follower.dataset.moving).toBe('true');

    await mouse('mouseMoved', START.x + 20, START.y + 10);
    expect(follower.dataset.heading).toBe('right');

    await mouse('mouseReleased', START.x + 20, START.y + 10);
    expect(follower.dataset.moving).toBeUndefined();
  });
});
