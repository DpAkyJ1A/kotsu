import type { Editor } from '@tiptap/core';
import { type RefObject, useEffect, useState } from 'react';

export const BLOCK_LINK_BUTTON_PX = 24;

const GAP_PX = 4;
const GUTTER_PX = BLOCK_LINK_BUTTON_PX + 2 * GAP_PX;
const MOVES = ['pointerover', 'pointermove'] as const;
const CARD = '[data-card]';
const LINKABLE_BLOCKS = `h1, h2, h3, ${CARD}`;

export type HoveredBlock = {
  block: HTMLElement;
  kind: 'heading' | 'card';
  firstLine: HTMLElement;
  top: number;
  left: number;
};

export function useHoveredBlock(
  editor: Editor | null,
  frameRef: RefObject<HTMLElement | null>,
) {
  const [hovered, setHovered] = useState<HoveredBlock | null>(null);

  useEffect(() => {
    if (!editor) return;
    let shown: HTMLElement | null = null;
    const onMove = (event: PointerEvent) => {
      const frame = frameRef.current;
      if (event.pointerType !== 'mouse' || !frame || !editor.isInitialized) {
        return;
      }
      const block =
        blockUnder(editor, event.target) ??
        (shown && isStillAt(shown, event) ? shown : null);
      if (block === shown) return;
      shown = block;
      setHovered(block && placed(block, frame));
    };
    for (const type of MOVES) document.addEventListener(type, onMove);
    return () => {
      for (const type of MOVES) document.removeEventListener(type, onMove);
    };
  }, [editor, frameRef]);

  return hovered?.block.isConnected ? hovered : null;
}

function blockUnder(editor: Editor, target: EventTarget | null) {
  if (!(target instanceof Element)) return null;
  const block = target.closest(LINKABLE_BLOCKS);
  return block instanceof HTMLElement && editor.view.dom.contains(block)
    ? block
    : null;
}

function isStillAt(block: HTMLElement, event: PointerEvent) {
  const { target } = event;
  const isOnTheButton =
    target instanceof Element && target.closest('[data-block-link]') !== null;
  return isOnTheButton || isBeside(block, event);
}

function isBeside(block: HTMLElement, { clientX, clientY }: PointerEvent) {
  const { top, bottom, left, right } = block.getBoundingClientRect();
  return (
    top <= clientY &&
    clientY <= bottom &&
    left - GUTTER_PX <= clientX &&
    clientX <= right
  );
}

function placed(block: HTMLElement, frame: HTMLElement): HoveredBlock {
  const box = block.getBoundingClientRect();
  const firstLine = block.querySelector('summary') ?? block;
  const line = firstLine.getBoundingClientRect();
  const frameBox = frame.getBoundingClientRect();
  const lineHeight =
    Number.parseFloat(getComputedStyle(firstLine).lineHeight) || line.height;
  return {
    block,
    kind: block.matches(CARD) ? 'card' : 'heading',
    firstLine,
    top: line.top - frameBox.top + (lineHeight - BLOCK_LINK_BUTTON_PX) / 2,
    left: box.left - frameBox.left - BLOCK_LINK_BUTTON_PX - GAP_PX,
  };
}
