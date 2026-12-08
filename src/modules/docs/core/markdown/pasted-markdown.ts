import { z } from 'zod';

import { byteLengthOf } from '../byte-length';
import { holdsOnlyLines, type PastePlace } from '../paste-place';
import { LARGEST_DOC_BYTES } from '../save-limits';
import { hasInlineMarkdown, looksLikeMarkdown } from './looks-like-markdown';

type Clipboard = Pick<DataTransfer, 'getData'>;

const VS_CODE_DATA = 'vscode-editor-data';
const VS_CODE_MARKDOWN = 'markdown';

const VsCodeData = z.object({ mode: z.string() });

export function pastedMarkdown(
  clipboard: Clipboard,
  place: PastePlace,
): string | null {
  const text = clipboard.getData('text/plain');
  if (text === '' || byteLengthOf(text) > LARGEST_DOC_BYTES) return null;
  const vsCodeMode = vsCodeModeOf(clipboard);
  if (vsCodeMode !== null) {
    return vsCodeMode === VS_CODE_MARKDOWN ? text : null;
  }
  if (clipboard.getData('text/html') !== '') return null;
  const isMarkdown = holdsOnlyLines(place)
    ? hasInlineMarkdown(text)
    : looksLikeMarkdown(text);
  return isMarkdown ? text : null;
}

function vsCodeModeOf(clipboard: Clipboard) {
  const data = clipboard.getData(VS_CODE_DATA);
  if (data === '') return null;
  return VsCodeData.safeParse(jsonOf(data)).data?.mode ?? '';
}

function jsonOf(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
