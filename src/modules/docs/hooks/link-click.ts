import type { EditorView } from '@tiptap/pm/view';

import { docIdIn, docPath } from '@/lib/doc-path';

export type GoTo = (path: ReturnType<typeof docPath>) => void;

export function followTheLinkClicked(
  view: EditorView,
  event: MouseEvent,
  goTo: GoTo,
) {
  const href = linkClickedIn(view, event);
  if (href === null) return false;
  const docId = docIdIn(href);
  if (docId === null || event.metaKey || event.ctrlKey) {
    window.open(href, '_blank', 'noopener,noreferrer');
  } else {
    goTo(docPath(docId));
  }
  return true;
}

function linkClickedIn(view: EditorView, event: MouseEvent) {
  const { button, shiftKey, altKey, target } = event;
  if (button !== 0 || shiftKey || altKey || !(target instanceof Element)) {
    return null;
  }
  const link = target.closest('a[href]');
  return link && view.dom.contains(link) ? link.getAttribute('href') : null;
}
