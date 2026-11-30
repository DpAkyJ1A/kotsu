import type { EditorView } from '@tiptap/pm/view';

import { docLinkIn, docPath } from '@/lib/doc-path';

export type GoTo = (path: ReturnType<typeof docPath>) => void;

export function followTheLinkClicked(
  view: EditorView,
  event: MouseEvent,
  goTo: GoTo,
) {
  const href = linkClickedIn(view, event);
  if (href === null) return false;
  const docLink = docLinkIn(href);
  if (docLink === null || event.metaKey || event.ctrlKey) {
    window.open(href, '_blank', 'noopener,noreferrer');
  } else {
    goTo(docPath(docLink.docId, docLink.anchor));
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
