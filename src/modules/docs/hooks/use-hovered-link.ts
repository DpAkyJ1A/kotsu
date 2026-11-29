import type { Editor } from '@tiptap/core';
import { useEffect, useState } from 'react';

const SHOW_AFTER_MS = 400;
const HIDE_AFTER_MS = 250;

type Link = HTMLAnchorElement | null;

export function useHoveredLink(editor: Editor | null) {
  const [link, setLink] = useState<Link>(null);
  const [timer] = useState(() => hoverTimer(setLink));

  useEffect(() => {
    if (!editor) return;
    const onOver = (event: PointerEvent) => {
      const hovered = linkUnder(editor, event);
      if (hovered === null) return;
      if (hovered === timer.shown()) timer.cancel();
      else timer.later(hovered, SHOW_AFTER_MS);
    };
    const onOut = (event: PointerEvent) => {
      if (linkUnder(editor, event) !== null) timer.later(null, HIDE_AFTER_MS);
    };
    document.addEventListener('pointerover', onOver);
    document.addEventListener('pointerout', onOut);
    return () => {
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerout', onOut);
      timer.cancel();
    };
  }, [editor, timer]);

  return {
    link: link?.isConnected ? link : null,
    stay: timer.cancel,
    leave: () => {
      timer.later(null, HIDE_AFTER_MS);
    },
    hide: () => {
      timer.now(null);
    },
  };
}

function hoverTimer(setLink: (link: Link) => void) {
  let shown: Link = null;
  let pending: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => {
    clearTimeout(pending);
  };
  const now = (link: Link) => {
    cancel();
    shown = link;
    setLink(link);
  };
  return {
    shown: () => shown,
    now,
    cancel,
    later: (link: Link, afterMs: number) => {
      cancel();
      pending = setTimeout(() => {
        now(link);
      }, afterMs);
    },
  };
}

function linkUnder(editor: Editor, { target, pointerType }: PointerEvent) {
  if (pointerType !== 'mouse' || !editor.isInitialized) return null;
  if (!(target instanceof Element)) return null;
  const link = target.closest('a[href]');
  return link instanceof HTMLAnchorElement && editor.view.dom.contains(link)
    ? link
    : null;
}
