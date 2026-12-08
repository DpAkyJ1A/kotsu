import type { JSONContent } from '@tiptap/core';

import { docIdIn } from '@/lib/doc-path';

import { docToMarkdown } from './doc-to-markdown';
import { withLinkHrefs } from './link-hrefs';

export function userMarkdownOf(content: JSONContent, origin: string) {
  return docToMarkdown(
    withLinkHrefs(content, (href) => wholeDocAddress(href, origin)),
  );
}

function wholeDocAddress(href: string, origin: string) {
  return docIdIn(href) ? new URL(href, origin).href : href;
}
