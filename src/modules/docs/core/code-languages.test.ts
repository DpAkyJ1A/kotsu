import { describe, expect, test } from 'vitest';

import { CODE_LANGUAGES, codeLanguageOf } from './code-languages';

describe('codeLanguageOf', () => {
  test.each([
    ['javascript', 'JavaScript'],
    ['js', 'JavaScript'],
    ['jsx', 'JavaScript'],
    ['ts', 'TypeScript'],
    ['tsx', 'TypeScript'],
    ['html', 'HTML'],
    ['svg', 'HTML'],
    ['sh', 'Bash'],
    ['zsh', 'Bash'],
    ['py', 'Python'],
    ['md', 'Markdown'],
    ['yml', 'YAML'],
    ['golang', 'Go'],
    ['JS', 'JavaScript'],
    ['Python', 'Python'],
  ])('knows %s as %s', (name, label) => {
    expect(codeLanguageOf(name)?.label).toBe(label);
  });

  test.each([['kotlin'], ['plaintext'], [''], ['`odd']])(
    'knows no language %j',
    (name) => {
      expect(codeLanguageOf(name)).toBeUndefined();
    },
  );

  test('knows no language without a name', () => {
    expect(codeLanguageOf(null)).toBeUndefined();
  });

  test('gives every language of the menu back by its own name', () => {
    for (const language of CODE_LANGUAGES) {
      expect(codeLanguageOf(language.name)).toBe(language);
    }
  });
});
