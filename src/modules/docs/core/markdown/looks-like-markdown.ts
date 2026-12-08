const HEADING = /^ {0,3}#{1,6}[ \t]+\S/m;
const BULLET = /^[ \t]*[-*+][ \t]+\S/m;
const NUMBERED = /^[ \t]*\d{1,9}[.)][ \t]+\S/m;
const QUOTE = /^ {0,3}>[ \t]+\S/m;
const FENCE = /^ {0,3}(?:```|~~~)/m;
const TABLE_DELIMITER =
  /^[ \t]*\|?(?:[ \t]*:?-+:?[ \t]*\|)+(?:[ \t]*:?-+:?)?[ \t]*$/m;
const CARD = /^[ \t]*<details[\s>]/im;

const BOLD = /(?<![\w*])\*\*\S(?:.*?\S)?\*\*/;
const STRIKE = /~~\S(?:.*?\S)?~~/;
const CODE = /`[^`\n]+`/;
const LINK = /\[[^\]\n]+\]\((?:[a-z][\w+.-]*:|\/|#)[^\s)]*\)/i;

const BLOCK_SIGNS = [
  HEADING,
  BULLET,
  NUMBERED,
  QUOTE,
  FENCE,
  TABLE_DELIMITER,
  CARD,
];
const INLINE_SIGNS = [BOLD, STRIKE, CODE, LINK];

export function looksLikeMarkdown(text: string) {
  return BLOCK_SIGNS.some((sign) => sign.test(text)) || hasInlineMarkdown(text);
}

export function hasInlineMarkdown(text: string) {
  return INLINE_SIGNS.some((sign) => sign.test(text));
}
