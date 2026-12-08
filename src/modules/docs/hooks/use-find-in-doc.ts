import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { TOUCH_SCREEN } from '@/ui/use-media-query';
import { useShortcut } from '@/ui/use-shortcut';

import { CARD } from '../core/card-parts';
import {
  currentMatchIn,
  findWords,
  type Found,
  foundIn,
  selectionToFind,
  stepToMatch,
  stopFinding,
} from '../core/find-in-doc';
import { queryWords } from '../core/find-matches';
import { closedCardsAround, toggleCard } from '../core/open-cards';
import { ROOM_UNDER_THE_DOC_BAR_PX } from './use-doc-editor';

const NOTHING_FOUND: Found = { count: 0, current: -1, match: null };

const ROOM_ABOVE_THE_TAB_BAR_PX = 96;

type UseFindInDocOptions = { takesTheShortcut: boolean };

export function useFindInDoc(
  editor: Editor | null,
  { takesTheShortcut }: UseFindInDocOptions,
) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [focusAsks, setFocusAsks] = useState(0);
  const field = useRef<HTMLInputElement>(null);
  const queryInTheUrl = useSearchParams().get('q');
  const found =
    useEditorState({
      editor,
      selector: ({ editor }) => (editor ? foundIn(editor.state) : null),
    }) ?? NOTHING_FOUND;

  function find(text: string) {
    setQuery(text);
    if (!editor) return;
    editor.view.dispatch(findWords(editor.state.tr, queryWords(text)));
    showTheCurrentMatch(editor);
  }

  function step(by: 1 | -1) {
    if (!editor) return;
    editor.view.dispatch(stepToMatch(editor.state.tr, by));
    showTheCurrentMatch(editor);
  }

  function open(text: string, { focus }: { focus: boolean }) {
    setIsOpen(true);
    find(text);
    if (focus) setFocusAsks((asks) => asks + 1);
  }

  function openWithTheSelection() {
    if (isOpen) {
      setFocusAsks((asks) => asks + 1);
      return;
    }
    const selected = editor ? selectionToFind(editor.state) : '';
    open(selected === '' ? query : selected, { focus: true });
  }

  function close() {
    setIsOpen(false);
    const isTouch = matchMedia(TOUCH_SCREEN).matches;
    if (editor) {
      editor.view.dispatch(
        stopFinding(editor.state, { selectsTheMatch: !isTouch }),
      );
      if (!isTouch) editor.view.focus();
    }
    if (new URLSearchParams(window.location.search).has('q')) {
      const { pathname, hash } = window.location;
      window.history.replaceState(null, '', pathname + hash);
    }
  }

  const openFromTheUrl = useEffectEvent((text: string) => {
    open(text, { focus: !matchMedia(TOUCH_SCREEN).matches });
  });

  useEffect(() => {
    if (!editor || queryInTheUrl === null) return;
    const onCreate = () => {
      openFromTheUrl(queryInTheUrl);
    };
    if (editor.isInitialized) onCreate();
    else editor.on('create', onCreate);
    return () => {
      editor.off('create', onCreate);
    };
  }, [editor, queryInTheUrl]);

  useEffect(() => {
    if (focusAsks === 0) return;
    field.current?.focus();
    field.current?.select();
  }, [focusAsks]);

  useShortcut('KeyF', (event) => {
    if (!editor || !takesTheShortcut || isInADialog(event.target)) return;
    event.preventDefault();
    openWithTheSelection();
  });

  return {
    isOpen,
    query,
    found,
    field,
    open: openWithTheSelection,
    find,
    step,
    close,
  };
}

function showTheCurrentMatch(editor: Editor) {
  const { match } = foundIn(editor.state);
  if (!match) return;
  for (const card of closedCardsAround(editor.state, CARD, match.from)) {
    editor.view.dispatch(toggleCard(editor.state.tr, card));
  }
  requestAnimationFrame(() => {
    const shown = currentMatchIn(editor.view.dom);
    if (shown && !isInView(shown)) shown.scrollIntoView({ block: 'center' });
  });
}

function isInView(element: Element) {
  const { top, bottom } = element.getBoundingClientRect();
  return (
    top >= ROOM_UNDER_THE_DOC_BAR_PX &&
    bottom <= window.innerHeight - ROOM_ABOVE_THE_TAB_BAR_PX
  );
}

function isInADialog(target: EventTarget | null) {
  return (
    target instanceof Element && target.closest('[role="dialog"]') !== null
  );
}
