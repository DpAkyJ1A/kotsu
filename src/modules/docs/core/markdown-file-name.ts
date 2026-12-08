import { byteLengthOf } from './byte-length';

const REFUSED_IN_FILE_NAMES = /[\p{Cc}/\\:*?"<>|]/gu;
const LONGEST_NAME_BYTES = 200;
const UNTITLED = 'Untitled';

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export function markdownFileNameOf(title: string) {
  const tidy = title
    .replaceAll(REFUSED_IN_FILE_NAMES, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim();
  const name = graphemesWithin(tidy, LONGEST_NAME_BYTES).trim();
  return `${name || UNTITLED}.md`;
}

function graphemesWithin(text: string, bytes: number) {
  let kept = '';
  for (const { segment } of graphemes.segment(text)) {
    if (byteLengthOf(kept + segment) > bytes) break;
    kept += segment;
  }
  return kept;
}
