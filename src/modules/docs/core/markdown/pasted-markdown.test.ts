import { describe, expect, test } from 'vitest';

import { LARGEST_DOC_BYTES } from '../save-limits';
import { pastedMarkdown } from './pasted-markdown';

const MARKDOWN = '# Verbs\n\n- **ser**\n- estar\n';
const HTML = '<h1>Verbs</h1><ul><li><b>ser</b></li><li>estar</li></ul>';
const VS_CODE_HTML =
  '<div style="color: #cccccc;"><div><span style="color: #569cd6;"># Verbs</span></div></div>';

function clipboardOf(data: Record<string, string>) {
  return { getData: (type: string) => data[type] ?? '' };
}

function fromVsCode(text: string, mode: string) {
  return clipboardOf({
    'text/plain': text,
    'text/html': VS_CODE_HTML,
    'vscode-editor-data': JSON.stringify({ version: 1, mode }),
  });
}

describe('pastedMarkdown', () => {
  test('Markdown with no rich copy beside it is Markdown', () => {
    expect(pastedMarkdown(clipboardOf({ 'text/plain': MARKDOWN }), 'doc')).toBe(
      MARKDOWN,
    );
  });

  test('a copy from a web page pastes as the page, though its text looks like Markdown', () => {
    expect(
      pastedMarkdown(
        clipboardOf({ 'text/plain': MARKDOWN, 'text/html': HTML }),
        'doc',
      ),
    ).toBeNull();
  });

  test('plain text is not Markdown', () => {
    expect(
      pastedMarkdown(clipboardOf({ 'text/plain': 'Hola, ¿qué tal?' }), 'doc'),
    ).toBeNull();
  });

  test('a copy from a Markdown file in VS Code is Markdown, even plain words', () => {
    expect(pastedMarkdown(fromVsCode(MARKDOWN, 'markdown'), 'doc')).toBe(
      MARKDOWN,
    );
    expect(pastedMarkdown(fromVsCode('Hola', 'markdown'), 'doc')).toBe('Hola');
  });

  test('a copy from a code file in VS Code is not, though its comments look like headings', () => {
    expect(
      pastedMarkdown(
        fromVsCode('# read the verbs\nimport csv', 'python'),
        'doc',
      ),
    ).toBeNull();
  });

  test('a copy from VS Code that names no language is not', () => {
    const broken = clipboardOf({
      'text/plain': MARKDOWN,
      'vscode-editor-data': 'not json',
    });

    expect(pastedMarkdown(broken, 'doc')).toBeNull();
  });

  test('in a table cell or a card question only inline Markdown counts', () => {
    const lines = clipboardOf({ 'text/plain': '# Verbs\n- ser' });
    const bold = clipboardOf({ 'text/plain': '**ser** or estar' });

    expect(pastedMarkdown(lines, 'cell')).toBeNull();
    expect(pastedMarkdown(lines, 'question')).toBeNull();
    expect(pastedMarkdown(lines, 'answer')).toBe('# Verbs\n- ser');
    expect(pastedMarkdown(bold, 'cell')).toBe('**ser** or estar');
  });

  test('a text longer than a doc can hold is not converted', () => {
    const long = `# Verbs\n${'a'.repeat(LARGEST_DOC_BYTES)}`;

    expect(
      pastedMarkdown(clipboardOf({ 'text/plain': long }), 'doc'),
    ).toBeNull();
  });
});
