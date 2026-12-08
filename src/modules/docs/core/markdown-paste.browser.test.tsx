import { Editor, findChildren, type JSONContent } from '@tiptap/core';
import { describe, expect, onTestFinished, test } from 'vitest';
import { userEvent } from 'vitest/browser';

import { toggleTheCard } from './card-commands';
import { DocKit } from './doc-kit';
import {
  BOLD,
  card,
  codeBlock,
  docOf,
  heading,
  listOf,
  paragraph,
  stored,
  tableOf,
  text,
} from './markdown/testing';
import { MarkdownPaste } from './markdown-paste';

const MARKDOWN = [
  '# Verbs',
  '',
  '- **ser**',
  '- estar',
  '',
  '| yo | soy |',
  '| --- | --- |',
  '| tú | eres |',
  '',
  '<details>',
  '<summary>¿Ser o estar?</summary>',
  '',
  'Estar.',
  '',
  '</details>',
  '',
].join('\n');

const AS_BLOCKS = [
  heading(1, 'Verbs'),
  listOf('bulletList', [paragraph(text('ser', BOLD))], [paragraph('estar')]),
  tableOf([['yo'], ['soy']], [['tú'], ['eres']]),
  card([text('¿Ser o estar?')], paragraph('Estar.')),
];

const AS_TEXT = MARKDOWN.split(/\n+/)
  .filter(Boolean)
  .map((line) => paragraph(line));

async function openedEditor(...content: JSONContent[]) {
  const created = Promise.withResolvers<Editor>();
  const editor = new Editor({
    element: document.body.appendChild(document.createElement('div')),
    extensions: [DocKit, MarkdownPaste],
    content: docOf(...(content.length ? content : [paragraph()])),
    onCreate: ({ editor: opened }) => {
      created.resolve(opened);
    },
  });
  onTestFinished(() => {
    editor.destroy();
  });
  const opened = await created.promise;
  await userEvent.click(opened.view.dom);
  opened.commands.focus('end');
  return opened;
}

function putTheCaretAfter(editor: Editor, words: string) {
  const [found] = findChildren(
    editor.state.doc,
    (node) => node.isText && node.text === words,
  );
  if (found) editor.commands.setTextSelection(found.pos + words.length);
}

function putTheCaretInTheFirstEmptyLine(editor: Editor) {
  const [found] = findChildren(
    editor.state.doc,
    (node) => node.type.name === 'paragraph' && !node.childCount,
  );
  if (found) editor.commands.setTextSelection(found.pos + 1);
}

function paste(editor: Editor, data: Record<string, string>) {
  const clipboardData = new DataTransfer();
  for (const [type, value] of Object.entries(data)) {
    clipboardData.setData(type, value);
  }
  editor.view.dom.dispatchEvent(
    new ClipboardEvent('paste', { clipboardData, bubbles: true }),
  );
}

function pasteAsText(editor: Editor, markdown: string) {
  const keys = { code: 'KeyV', shiftKey: true, metaKey: true, bubbles: true };
  editor.view.dom.dispatchEvent(new KeyboardEvent('keydown', keys));
  paste(editor, { 'text/plain': markdown });
  editor.view.dom.dispatchEvent(new KeyboardEvent('keyup', keys));
}

function fromVsCode(markdown: string, mode: string) {
  return {
    'text/plain': markdown,
    'text/html': `<div><div><span style="color: #569cd6;">${markdown}</span></div></div>`,
    'vscode-editor-data': JSON.stringify({ version: 1, mode }),
  };
}

function contentOf(editor: Editor) {
  return stored(editor.getJSON()).content;
}

function docWith(...content: JSONContent[]) {
  return stored(docOf(...content)).content;
}

describe('pasting Markdown', () => {
  test('pasted Markdown becomes blocks: a heading, a list, a table and a card', async () => {
    const editor = await openedEditor();

    paste(editor, { 'text/plain': MARKDOWN });

    expect(contentOf(editor)).toEqual(docWith(...AS_BLOCKS, paragraph()));
  });

  test('⌘Z right after the paste brings back the text as it was pasted, and ⌘Z again takes the paste away', async () => {
    const editor = await openedEditor();
    paste(editor, { 'text/plain': MARKDOWN });

    await userEvent.keyboard('{ControlOrMeta>}z{/ControlOrMeta}');

    expect(contentOf(editor)).toEqual(docWith(...AS_TEXT, paragraph()));

    await userEvent.keyboard('{ControlOrMeta>}z{/ControlOrMeta}');

    expect(contentOf(editor)).toEqual(docWith(paragraph()));
  });

  test('words typed just before the paste stay when ⌘Z takes the paste away', async () => {
    const editor = await openedEditor();
    await userEvent.keyboard('Hola ');

    paste(editor, { 'text/plain': '**ser**' });
    await userEvent.keyboard('{ControlOrMeta>}z{/ControlOrMeta}');
    await userEvent.keyboard('{ControlOrMeta>}z{/ControlOrMeta}');

    expect(contentOf(editor)).toEqual(docWith(paragraph('Hola ')));
  });

  test('with the whole doc selected, the paste replaces it', async () => {
    const editor = await openedEditor(heading(1, 'Old'), paragraph('notes'));
    editor.commands.selectAll();

    paste(editor, { 'text/plain': MARKDOWN });

    expect(contentOf(editor)).toEqual(docWith(...AS_BLOCKS, paragraph()));
  });

  test('Markdown pasted in the middle of a line lands as the same blocks pasted from a web page would', async () => {
    const fromMarkdown = await openedEditor(paragraph('Learn  today'));
    const fromAPage = await openedEditor(paragraph('Learn  today'));
    fromMarkdown.commands.setTextSelection(7);
    fromAPage.commands.setTextSelection(7);

    paste(fromMarkdown, { 'text/plain': '## Ser\n\n- yo soy' });
    paste(fromAPage, {
      'text/plain': 'Ser\nyo soy',
      'text/html': '<h2>Ser</h2><ul><li><p>yo soy</p></li></ul>',
    });

    expect(contentOf(fromMarkdown)).toEqual(contentOf(fromAPage));
  });

  test('in a code block the text stays as it is', async () => {
    const editor = await openedEditor(codeBlock('verbs'));
    putTheCaretAfter(editor, 'verbs');

    paste(editor, { 'text/plain': '\n# Ser\n- **yo**' });

    expect(contentOf(editor)).toEqual(
      docWith(codeBlock('verbs\n# Ser\n- **yo**'), paragraph()),
    );
  });

  test('⌘⇧V pastes the text as it is', async () => {
    const editor = await openedEditor();

    pasteAsText(editor, '# Verbs\n- ser');

    expect(contentOf(editor)).toEqual(
      docWith(paragraph('# Verbs'), paragraph('- ser')),
    );
  });

  test('a copy from a web page pastes as the page, not as the Markdown in its text', async () => {
    const editor = await openedEditor();

    paste(editor, {
      'text/plain': '# Verbs',
      'text/html': '<h2>Verbs</h2>',
    });

    expect(contentOf(editor)).toEqual(
      docWith(heading(2, 'Verbs'), paragraph()),
    );
  });

  test('a Markdown file copied from VS Code becomes blocks, a code file still a code block', async () => {
    const editor = await openedEditor();

    paste(editor, fromVsCode('# Verbs', 'markdown'));

    expect(contentOf(editor)).toEqual(
      docWith(heading(1, 'Verbs'), paragraph()),
    );

    editor.commands.setContent(docOf(paragraph()));
    paste(editor, fromVsCode('# read the verbs', 'python'));

    expect(contentOf(editor)).toEqual(
      docWith(codeBlock('# read the verbs', 'python'), paragraph()),
    );
  });

  test('in a table cell only inline Markdown turns, and lines become line breaks', async () => {
    const editor = await openedEditor(tableOf([['yo'], ['soy']]));
    putTheCaretAfter(editor, 'soy');

    paste(editor, { 'text/plain': ' **ser**\n- tú' });

    expect(contentOf(editor)).toEqual(
      docWith(
        tableOf([
          ['yo'],
          ['soy ', text('ser', BOLD), { type: 'hardBreak' }, '- tú'],
        ]),
        paragraph(),
      ),
    );
  });

  test('in a card answer Markdown keeps what an answer holds, as create_cards does', async () => {
    const editor = await openedEditor(
      card([text('¿Ser?')], paragraph('To be'), paragraph()),
    );
    toggleTheCard(editor, 0);
    putTheCaretInTheFirstEmptyLine(editor);

    paste(editor, { 'text/plain': '## Forms\n\n- soy' });

    expect(contentOf(editor)).toEqual(
      docWith(
        card(
          [text('¿Ser?')],
          paragraph('To be'),
          paragraph('Forms'),
          listOf('bulletList', [paragraph('soy')]),
        ),
        paragraph(),
      ),
    );
  });

  test('in a card question lines join with a space', async () => {
    const editor = await openedEditor(card([text('¿Ser')], paragraph('To be')));
    putTheCaretAfter(editor, '¿Ser');

    paste(editor, { 'text/plain': ' **o**\nestar?' });

    expect(contentOf(editor)).toEqual(
      docWith(
        card(
          [text('¿Ser '), text('o', BOLD), text(' estar?')],
          paragraph('To be'),
        ),
        paragraph(),
      ),
    );
  });

  test('over selected table cells Markdown pastes as text', async () => {
    const editor = await openedEditor(tableOf([['yo'], ['soy']]));
    editor.commands.setCellSelection({ anchorCell: 2, headCell: 8 });

    paste(editor, { 'text/plain': '# Verbs' });

    expect(JSON.stringify(contentOf(editor))).not.toContain('"heading"');
  });
});
