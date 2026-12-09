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

function codeBlock(value: string): JSONContent {
  return { type: 'codeBlock', content: text(value) };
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
  return page.getByRole('button', { name: 'Copy code' });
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
      .element(page.getByRole('button', { name: 'Code copied' }))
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

  test('is reached from the text with Tab and copies with Enter', async () => {
    const written = clipboardWrites();
    const body = await renderDoc(docOf(codeBlock('hablo')));
    await caretAt(body, 1);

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
      .element(page.getByRole('button', { name: "Couldn't copy the code" }))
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
      .element(page.getByRole('button', { name: 'Копировать код' }))
      .toBeInTheDocument();
  });
});
