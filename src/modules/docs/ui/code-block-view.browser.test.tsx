import type { JSONContent, TiptapEditorHTMLElement } from '@tiptap/core';
import { EditorContent } from '@tiptap/react';
import type { Locale } from 'next-intl';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { type Locator, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { IntlTestProvider } from '@/i18n/testing';

import type { Doc } from '../core/doc';
import { useDocEditor } from '../hooks/use-doc-editor';

const INSIDE_A_BLOCK_AFTER_BEFORE = 'Before'.length + 3;

const CODE = 'function hablar() {\n  return "hablo";\n}\n\n\tfin';

function text(value: string): JSONContent[] {
  return value ? [{ type: 'text', text: value }] : [];
}

function codeBlock(value: string, language?: string): JSONContent {
  return {
    type: 'codeBlock',
    ...(language ? { attrs: { language } } : {}),
    content: text(value),
  };
}

function paragraph(value: string): JSONContent {
  return { type: 'paragraph', content: text(value) };
}

function docOf(...content: JSONContent[]): JSONContent {
  return { type: 'doc', content };
}

function Body({ content }: { content: Doc['content'] }) {
  const editor = useDocEditor(content, { goTo: vi.fn(), copyLink: vi.fn() });
  return <EditorContent editor={editor} />;
}

async function renderDoc(content: Doc['content'], locale: Locale = 'en') {
  const screen = await render(
    <IntlTestProvider locale={locale}>
      <Body content={content} />
    </IntlTestProvider>,
  );
  const body = screen.getByRole('textbox', { name: /^(Doc text|Текст дока)$/ });
  await expect.element(body).toBeInTheDocument();
  return body;
}

function editorOf(body: Locator) {
  const { editor } = body.element() as TiptapEditorHTMLElement;
  if (!editor) throw new Error('The body has no editor');
  return editor;
}

async function caretAt(body: Locator, position: number) {
  editorOf(body).chain().focus().setTextSelection(position).run();
  await expect.element(body).toHaveFocus();
}

function clipboardWrites() {
  return vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
}

function copyCode() {
  return page.getByRole('button', { name: 'Copy', exact: true });
}

function languageMenu(name: string) {
  return page.getByRole('button', { name: `Code language: ${name}` });
}

function colouredIn(body: Locator, className: string) {
  return [...body.element().querySelectorAll(`.hljs-${className}`)].map(
    (span) => span.textContent,
  );
}

function languageOfTheBlock(body: Locator) {
  const language: unknown = editorOf(body).state.doc.child(0).attrs.language;
  return language;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the Copy button of a code block', () => {
  test('copies exactly the text of the block, with its line breaks, blank lines and indents', async () => {
    const written = clipboardWrites();
    await renderDoc(docOf(paragraph('Before'), codeBlock(CODE)));

    await userEvent.click(copyCode());

    expect(written).toHaveBeenCalledExactlyOnceWith(CODE);
    await expect
      .element(page.getByRole('button', { name: 'Copied' }))
      .toBeInTheDocument();
    await expect.element(page.getByRole('status')).toHaveTextContent('Copied.');
  });

  test('copies only its own block when the doc has several', async () => {
    const written = clipboardWrites();
    await renderDoc(docOf(codeBlock('ser'), codeBlock('estar')));

    await userEvent.click(copyCode().nth(1));

    expect(written).toHaveBeenCalledExactlyOnceWith('estar');
  });

  test('copies the code as it is after an edit', async () => {
    const written = clipboardWrites();
    const body = await renderDoc(docOf(codeBlock('hablo')));
    await caretAt(body, 6);
    await userEvent.keyboard('{Enter}hablas');

    await userEvent.click(copyCode());

    expect(written).toHaveBeenCalledExactlyOnceWith('hablo\nhablas');
  });

  test('leaves the focus where it was, so a tap on a phone opens no keyboard', async () => {
    clipboardWrites();
    const body = await renderDoc(docOf(codeBlock('hablo')));

    await userEvent.click(copyCode());
    await expect.element(body).not.toHaveFocus();

    await caretAt(body, 3);
    await userEvent.click(copyCode());
    await expect.element(body).toHaveFocus();
    expect(editorOf(body).state.selection.from).toBe(3);
  });

  test('is reached from the text with Tab after the language and copies with Enter', async () => {
    const written = clipboardWrites();
    const body = await renderDoc(docOf(codeBlock('hablo')));
    await caretAt(body, 1);

    await userEvent.tab();
    await expect.element(languageMenu('Plain text')).toHaveFocus();
    await userEvent.tab();
    await expect.element(copyCode()).toHaveFocus();
    await userEvent.keyboard('{Enter}');

    expect(written).toHaveBeenCalledExactlyOnceWith('hablo');
  });

  test('is not there while the block is empty and comes with the first character', async () => {
    const body = await renderDoc(docOf(paragraph('Before'), codeBlock('')));
    await expect.element(copyCode()).not.toBeInTheDocument();

    await caretAt(body, INSIDE_A_BLOCK_AFTER_BEFORE);
    await userEvent.keyboard('x');

    await expect.element(copyCode()).toBeInTheDocument();
  });

  test('says so when the clipboard refuses', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(
      new Error('denied'),
    );
    await renderDoc(docOf(codeBlock('hablo')));

    await userEvent.click(copyCode());

    await expect
      .element(page.getByRole('button', { name: "Couldn't copy" }))
      .toBeInTheDocument();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent(
        "Couldn't copy. Select the text and copy it yourself.",
      );
  });

  test('speaks Russian in the Russian doc', async () => {
    await renderDoc(docOf(codeBlock('hablo')), 'ru');

    await expect
      .element(page.getByRole('button', { name: 'Копировать' }))
      .toBeInTheDocument();
    await expect
      .element(page.getByRole('button', { name: 'Язык кода: Обычный текст' }))
      .toBeInTheDocument();
  });
});

describe('the language of a code block', () => {
  test('colours the code in the language of the block', async () => {
    const body = await renderDoc(
      docOf(codeBlock('const verb = "hablar"; // to speak', 'javascript')),
    );

    await expect.element(languageMenu('JavaScript')).toBeInTheDocument();
    expect(colouredIn(body, 'keyword')).toEqual(['const']);
    expect(colouredIn(body, 'string')).toEqual(['"hablar"']);
    expect(colouredIn(body, 'comment')).toEqual(['// to speak']);
  });

  test('knows a language by its short name too, whatever the case', async () => {
    const body = await renderDoc(docOf(codeBlock('let a = 1', 'JS')));

    await expect.element(languageMenu('JavaScript')).toBeInTheDocument();
    expect(colouredIn(body, 'keyword')).toEqual(['let']);
  });

  test('leaves the code plain without a language, with no guessing', async () => {
    const body = await renderDoc(docOf(codeBlock('const a = "b"; // c')));

    await expect.element(languageMenu('Plain text')).toBeInTheDocument();
    expect(body.element().querySelector('code [class*="hljs-"]')).toBeNull();
  });

  test('shows a language it does not know by its name and leaves the code plain', async () => {
    const body = await renderDoc(docOf(codeBlock('val a = "b"', 'kotlin')));

    await expect.element(languageMenu('kotlin')).toBeInTheDocument();
    expect(body.element().querySelector('code [class*="hljs-"]')).toBeNull();
  });

  test('is picked in the menu, kept in the block and colours the code at once', async () => {
    const body = await renderDoc(docOf(codeBlock('SELECT * FROM verbs')));

    await userEvent.click(languageMenu('Plain text'));
    await userEvent.click(page.getByRole('menuitemradio', { name: 'SQL' }));

    await expect.element(languageMenu('SQL')).toBeInTheDocument();
    expect(languageOfTheBlock(body)).toBe('sql');
    expect(colouredIn(body, 'keyword')).toEqual(['SELECT', 'FROM']);
  });

  test('goes back to plain text from the menu', async () => {
    const body = await renderDoc(docOf(codeBlock('let a = 1', 'js')));

    await userEvent.click(languageMenu('JavaScript'));
    await expect
      .element(page.getByRole('menuitemradio', { name: 'JavaScript' }))
      .toBeChecked();
    await userEvent.click(
      page.getByRole('menuitemradio', { name: 'Plain text' }),
    );

    await expect.element(languageMenu('Plain text')).toBeInTheDocument();
    expect(languageOfTheBlock(body)).toBeNull();
    expect(body.element().querySelector('code [class*="hljs-"]')).toBeNull();
  });

  test('changes nothing in the doc when the same language is picked again', async () => {
    const body = await renderDoc(docOf(codeBlock('let a = 1', 'js')));
    const before = editorOf(body).state.doc;

    await userEvent.click(languageMenu('JavaScript'));
    await userEvent.click(
      page.getByRole('menuitemradio', { name: 'JavaScript' }),
    );

    expect(editorOf(body).state.doc).toBe(before);
  });

  test('leaves the menu button unfocused after a pick with the pointer, so it shows no focus ring', async () => {
    await renderDoc(docOf(codeBlock('SELECT 1')));

    await userEvent.click(languageMenu('Plain text'));
    await userEvent.click(page.getByRole('menuitemradio', { name: 'SQL' }));

    await expect.element(languageMenu('SQL')).not.toHaveFocus();
  });

  test('gives the focus back to the menu button after a pick with the keyboard', async () => {
    const body = await renderDoc(docOf(codeBlock('SELECT 1')));
    await caretAt(body, 1);
    await userEvent.tab();

    await userEvent.keyboard('{Enter}');
    await expect
      .element(page.getByRole('menuitemradio', { name: 'Plain text' }))
      .toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect
      .element(page.getByRole('menuitemradio', { name: 'JavaScript' }))
      .toHaveFocus();
    await userEvent.keyboard('{Enter}');

    await expect.element(languageMenu('JavaScript')).toHaveFocus();
  });

  test('colours a block made by typing a fence with a language', async () => {
    const body = await renderDoc(docOf(paragraph('')));
    await caretAt(body, 1);

    await userEvent.keyboard('```python ');
    await userEvent.keyboard('def hablar(): pass');

    await expect.element(languageMenu('Python')).toBeInTheDocument();
    expect(colouredIn(body, 'keyword')).toEqual(['def', 'pass']);
  });
});
