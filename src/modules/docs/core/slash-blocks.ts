const SLASH_BLOCKS = [
  {
    name: 'card',
    keywords: ['card', 'flashcard', 'question', 'answer', 'toggle'],
  },
  { name: 'text', keywords: ['text', 'paragraph', 'plain'] },
  { name: 'heading1', keywords: ['h1', 'heading 1', 'title'] },
  { name: 'heading2', keywords: ['h2', 'heading 2', 'subheading'] },
  { name: 'heading3', keywords: ['h3', 'heading 3', 'subheading'] },
  { name: 'bulletList', keywords: ['ul', 'bulleted list'] },
  { name: 'orderedList', keywords: ['ol', 'numbered list', 'ordered list'] },
  {
    name: 'taskList',
    keywords: ['todo list', 'task list', 'checklist', 'checkbox'],
  },
  { name: 'blockquote', keywords: ['quote', 'blockquote', 'citation'] },
  { name: 'codeBlock', keywords: ['code block', 'pre', 'snippet'] },
  { name: 'table', keywords: ['table', 'grid', 'columns', 'rows'] },
  {
    name: 'horizontalRule',
    keywords: ['hr', 'divider', 'line', 'horizontal rule'],
  },
  { name: 'link', keywords: ['link', 'url', 'web page', 'doc'] },
] as const;

export type SlashBlock = (typeof SLASH_BLOCKS)[number]['name'];

export type LineBlock = Exclude<SlashBlock, 'link'>;

type LabelOf = (block: SlashBlock) => string;

type SlashQuery = {
  query: string;
  wasOpen: boolean;
  labelOf: LabelOf;
  available?: readonly SlashBlock[];
};

export const EVERY_SLASH_BLOCK: readonly SlashBlock[] = SLASH_BLOCKS.map(
  ({ name }) => name,
);

export function findSlashBlocks(
  query: string,
  labelOf: LabelOf,
  available = EVERY_SLASH_BLOCK,
): SlashBlock[] {
  const wanted = wordsOf(query);
  return SLASH_BLOCKS.filter(
    ({ name, keywords }) =>
      available.includes(name) &&
      [labelOf(name), ...keywords].some((term) =>
        matches(wordsOf(term), wanted),
      ),
  ).map(({ name }) => name);
}

export function isSlashMenuOpen({
  query,
  wasOpen,
  labelOf,
  available = EVERY_SLASH_BLOCK,
}: SlashQuery) {
  if (available.length === 0) return false;
  if (!/\s/.test(query)) return true;
  if (/^\s/.test(query)) return false;
  return wasOpen && findSlashBlocks(query, labelOf, available).length > 0;
}

function wordsOf(text: string) {
  return text.trim().toLocaleLowerCase().split(/\s+/);
}

function matches(term: string[], wanted: string[]) {
  const isOneWord = wanted.length === 1;
  return (
    (isOneWord && term.join('').startsWith(wanted.join(''))) ||
    startWordsInOrder(term, wanted)
  );
}

function startWordsInOrder(term: string[], wanted: string[]): boolean {
  const [word, ...rest] = wanted;
  if (word === undefined) return true;
  const at = term.findIndex((termWord) => termWord.startsWith(word));
  return at !== -1 && startWordsInOrder(term.slice(at + 1), rest);
}
