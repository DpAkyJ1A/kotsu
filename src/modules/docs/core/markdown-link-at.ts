export const INLINE_LEAF = '￼';

const MARKDOWN_LINK = /\[([^[\]\n￼]*)\]\(((?:[^\s()￼]|\([^\s()￼]*\))+)\)/g;

export type MarkdownLink = {
  from: number;
  to: number;
  words: string;
  href: string;
};

export function markdownLinkWithAddressAt(
  text: string,
  from: number,
  to = from,
) {
  for (const match of text.matchAll(MARKDOWN_LINK)) {
    const link = linkOf(match);
    if (addressStartOf(link) <= from && to <= link.to) {
      return isUnmade(text, link.from) ? null : link;
    }
  }
  return null;
}

function linkOf(match: RegExpExecArray): MarkdownLink {
  const [syntax, words = '', href = ''] = match;
  return { from: match.index, to: match.index + syntax.length, words, href };
}

function addressStartOf(link: MarkdownLink) {
  return link.to - link.href.length - ')'.length;
}

function isUnmade(text: string, at: number) {
  return text[at - 1] === '!' || backslashesBefore(text, at) % 2 === 1;
}

function backslashesBefore(text: string, at: number) {
  const before = text.slice(0, at);
  return before.length - before.replace(/\\+$/, '').length;
}
