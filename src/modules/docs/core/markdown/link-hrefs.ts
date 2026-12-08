import type { JSONContent } from '@tiptap/core';

import { LINK } from '../doc-link';

type Mark = NonNullable<JSONContent['marks']>[number];

type HrefChange = (href: string) => string;

export function withLinkHrefs(
  node: JSONContent,
  change: HrefChange,
): JSONContent {
  return {
    ...node,
    ...(node.marks && {
      marks: node.marks.map((mark) => withLinkHref(mark, change)),
    }),
    ...(node.content && {
      content: node.content.map((child) => withLinkHrefs(child, change)),
    }),
  };
}

function withLinkHref(mark: Mark, change: HrefChange): Mark {
  const href: unknown = mark.attrs?.href;
  if (mark.type !== LINK || typeof href !== 'string') return mark;
  return { ...mark, attrs: { ...mark.attrs, href: change(href) } };
}
