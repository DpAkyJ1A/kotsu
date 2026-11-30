import type { Editor } from '@tiptap/core';
import { type RefObject, useEffect, useState } from 'react';

export const HEADING_BUTTON_PX = 24;

const GAP_PX = 4;
const GUTTER_PX = HEADING_BUTTON_PX + 2 * GAP_PX;
const MOVES = ['pointerover', 'pointermove'] as const;

export type HoveredHeading = {
  heading: HTMLElement;
  top: number;
  left: number;
};

export function useHoveredHeading(
  editor: Editor | null,
  frameRef: RefObject<HTMLElement | null>,
) {
  const [hovered, setHovered] = useState<HoveredHeading | null>(null);

  useEffect(() => {
    if (!editor) return;
    let shown: HTMLElement | null = null;
    const onMove = (event: PointerEvent) => {
      const frame = frameRef.current;
      if (event.pointerType !== 'mouse' || !frame || !editor.isInitialized) {
        return;
      }
      const heading =
        headingUnder(editor, event.target) ??
        (shown && isStillAt(shown, event) ? shown : null);
      if (heading === shown) return;
      shown = heading;
      setHovered(heading && placed(heading, frame));
    };
    for (const type of MOVES) document.addEventListener(type, onMove);
    return () => {
      for (const type of MOVES) document.removeEventListener(type, onMove);
    };
  }, [editor, frameRef]);

  return hovered?.heading.isConnected ? hovered : null;
}

function headingUnder(editor: Editor, target: EventTarget | null) {
  if (!(target instanceof Element)) return null;
  const heading = target.closest('h1, h2, h3');
  return heading instanceof HTMLElement && editor.view.dom.contains(heading)
    ? heading
    : null;
}

function isStillAt(heading: HTMLElement, event: PointerEvent) {
  const { target } = event;
  const isOnTheButton =
    target instanceof Element && target.closest('[data-heading-link]') !== null;
  return isOnTheButton || isBeside(heading, event);
}

function isBeside(heading: HTMLElement, { clientX, clientY }: PointerEvent) {
  const { top, bottom, left, right } = heading.getBoundingClientRect();
  return (
    top <= clientY &&
    clientY <= bottom &&
    left - GUTTER_PX <= clientX &&
    clientX <= right
  );
}

function placed(heading: HTMLElement, frame: HTMLElement): HoveredHeading {
  const box = heading.getBoundingClientRect();
  const frameBox = frame.getBoundingClientRect();
  const lineHeight =
    Number.parseFloat(getComputedStyle(heading).lineHeight) || box.height;
  return {
    heading,
    top: box.top - frameBox.top + (lineHeight - HEADING_BUTTON_PX) / 2,
    left: box.left - frameBox.left - HEADING_BUTTON_PX - GAP_PX,
  };
}
