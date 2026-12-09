import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight';
import { createLowlight } from 'lowlight';

import { CODE_LANGUAGES } from './code-languages';

const lowlight = createLowlight(
  Object.fromEntries(
    CODE_LANGUAGES.map(({ name, grammar }) => [name, grammar]),
  ),
);

const NOTHING_TO_COLOUR: ReturnType<typeof lowlight.highlight> = {
  type: 'root',
  children: [],
};

export const HighlightedCodeBlock = CodeBlockLowlight.configure({
  lowlight: { ...lowlight, highlightAuto: () => NOTHING_TO_COLOUR },
});
