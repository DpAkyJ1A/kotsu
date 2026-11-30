export type QuestionSize = 'large' | 'medium' | 'small';

const LARGE_UP_TO = 24;
const MEDIUM_UP_TO = 90;
const SHORT_ANSWER_UP_TO = 40;
const BLOCK_START = /^([-*+>#|]\s|\d+[.)]\s|```|([-*_])\2{2,}$)/;

export function questionSizeOf(front: string): QuestionSize {
  const length = front.trim().length;
  if (length <= LARGE_UP_TO) return 'large';
  if (length <= MEDIUM_UP_TO) return 'medium';
  return 'small';
}

export function isShortAnswer(back: string) {
  const markdown = back.trim();
  return (
    !markdown.includes('\n') &&
    visibleLengthOf(markdown) <= SHORT_ANSWER_UP_TO &&
    !BLOCK_START.test(markdown)
  );
}

function visibleLengthOf(markdown: string) {
  const tags = markdown.match(/<[^>]*>/g) ?? [];
  return tags.reduce((length, tag) => length - tag.length, markdown.length);
}
