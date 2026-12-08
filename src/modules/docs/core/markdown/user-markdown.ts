import type { JSONContent } from '@tiptap/core';

import { docIdIn } from '@/lib/doc-path';

import { LINK } from '../doc-link';
import { docToMarkdown } from './doc-to-markdown';

type Mark = NonNullable<JSONContent['marks']>[number];

export function userMarkdownOf(content: JSONContent, origin: string) {
  return docToMarkdown(withWholeDocAddresses(content, origin));
}

function withWholeDocAddresses(node: JSONContent, origin: string): JSONContent {
  return {
    ...node,
    ...(node.marks && {
      marks: node.marks.map((mark) => withWholeDocAddress(mark, origin)),
    }),
    ...(node.content && {
      content: node.content.map((child) =>
        withWholeDocAddresses(child, origin),
      ),
    }),
  };
}

function withWholeDocAddress(mark: Mark, origin: string): Mark {
  const href: unknown = mark.attrs?.href;
  if (mark.type !== LINK || typeof href !== 'string' || !docIdIn(href)) {
    return mark;
  }
  return {
    ...mark,
    attrs: { ...mark.attrs, href: new URL(href, origin).href },
  };
}
