import type { LanguageFn } from 'highlight.js';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import css from 'highlight.js/lib/languages/css';
import go from 'highlight.js/lib/languages/go';
import java from 'highlight.js/lib/languages/java';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import markdown from 'highlight.js/lib/languages/markdown';
import python from 'highlight.js/lib/languages/python';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';

export type CodeLanguage = { name: string; label: string; grammar: LanguageFn };

export const CODE_LANGUAGES: CodeLanguage[] = [
  { name: 'javascript', label: 'JavaScript', grammar: javascript },
  { name: 'typescript', label: 'TypeScript', grammar: typescript },
  { name: 'html', label: 'HTML', grammar: xml },
  { name: 'css', label: 'CSS', grammar: css },
  { name: 'json', label: 'JSON', grammar: json },
  { name: 'bash', label: 'Bash', grammar: bash },
  { name: 'python', label: 'Python', grammar: python },
  { name: 'sql', label: 'SQL', grammar: sql },
  { name: 'markdown', label: 'Markdown', grammar: markdown },
  { name: 'yaml', label: 'YAML', grammar: yaml },
  { name: 'java', label: 'Java', grammar: java },
  { name: 'go', label: 'Go', grammar: go },
];

const LANGUAGE_BY_NAME = new Map(
  CODE_LANGUAGES.flatMap((language) =>
    namesOf(language).map((name) => [name, language] as const),
  ),
);

export function codeLanguageOf(name: string | null) {
  return name === null ? undefined : LANGUAGE_BY_NAME.get(name.toLowerCase());
}

function namesOf({ name, grammar }: CodeLanguage) {
  return [name, ...(grammar(hljs).aliases ?? [])];
}
