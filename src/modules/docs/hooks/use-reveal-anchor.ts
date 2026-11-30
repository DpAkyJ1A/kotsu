import type { Editor } from '@tiptap/core';
import { useTranslations } from 'next-intl';
import { useEffect, useEffectEvent } from 'react';

import { type Anchor, anchorIn } from '@/lib/doc-path';
import { toast } from '@/ui/toast';
import { REDUCED_MOTION } from '@/ui/use-media-query';

import { flashedIn, withFlash } from '../core/anchor-flash';
import { findAnchor } from '../core/find-anchor';

export function useRevealAnchor(editor: Editor | null) {
  const t = useTranslations('docs.link');

  const reveal = (anchor: Anchor) => {
    if (!editor || editor.isDestroyed) return;
    const found = findAnchor(editor.state.doc, anchor);
    if (found === null) {
      toast(t('placeGone'));
      return;
    }
    editor.view.dispatch(withFlash(editor.state.tr, found));
    flashedIn(editor.view.dom)?.scrollIntoView({
      behavior: matchMedia(REDUCED_MOTION).matches ? 'instant' : 'smooth',
      block: found.phrase ? 'center' : 'start',
    });
  };

  const revealTheHash = useEffectEvent(() => {
    const anchor = anchorIn(window.location.hash);
    if (anchor) reveal(anchor);
  });

  useEffect(() => {
    if (!editor) return;
    const onHashChange = () => {
      revealTheHash();
    };
    if (editor.isInitialized) revealTheHash();
    else editor.on('create', onHashChange);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      editor.off('create', onHashChange);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [editor]);

  return reveal;
}
