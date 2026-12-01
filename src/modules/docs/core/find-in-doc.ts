import { Extension } from '@tiptap/core';
import {
  type EditorState,
  Plugin,
  PluginKey,
  TextSelection,
  type Transaction,
} from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

import { firstMatchFrom, type Match, matchesIn } from './find-matches';

type Find = {
  words: readonly string[];
  matches: readonly Match[];
  current: number;
  decorations: DecorationSet;
};

type FindMeta = { words: readonly string[] } | { step: 1 | -1 };

export type Found = { count: number; current: number; match: Match | null };

const FIND_IN_DOC = new PluginKey<Find>('findInDoc');

const LONGEST_SELECTION_TO_FIND = 200;

const MATCH = { class: 'rounded-xs bg-marker-yellow' };

const CURRENT_MATCH = {
  class: 'rounded-xs bg-amber-foreground/35',
  'data-current-match': '',
};

const NOTHING_TO_FIND: Find = {
  words: [],
  matches: [],
  current: -1,
  decorations: DecorationSet.empty,
};

export const FindInDoc = Extension.create({
  name: 'findInDoc',

  addProseMirrorPlugins() {
    return [findInDoc()];
  },
});

export function findInDoc() {
  return new Plugin<Find>({
    key: FIND_IN_DOC,
    state: {
      init: () => NOTHING_TO_FIND,
      apply: (tr, find) => {
        const meta: unknown = tr.getMeta(FIND_IN_DOC);
        if (isMeta(meta, 'words')) return found(tr, meta.words, find);
        if (isMeta(meta, 'step')) return stepped(tr, find, meta.step);
        if (tr.docChanged && find.words.length > 0) {
          return found(tr, find.words, find);
        }
        return find;
      },
    },
    props: {
      decorations: (state) => FIND_IN_DOC.getState(state)?.decorations,
    },
  });
}

export function findWords(tr: Transaction, words: readonly string[]) {
  return tr.setMeta(FIND_IN_DOC, { words }).setMeta('addToHistory', false);
}

export function stepToMatch(tr: Transaction, step: 1 | -1) {
  return tr.setMeta(FIND_IN_DOC, { step }).setMeta('addToHistory', false);
}

export function foundIn(state: EditorState): Found {
  const find = FIND_IN_DOC.getState(state) ?? NOTHING_TO_FIND;
  return {
    count: find.matches.length,
    current: find.current,
    match: find.matches[find.current] ?? null,
  };
}

export function selectionToFind({ doc, selection }: EditorState) {
  if (selection.empty) return '';
  return doc
    .textBetween(selection.from, selection.to, ' ', ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
    .slice(0, LONGEST_SELECTION_TO_FIND);
}

export function stopFinding(
  state: EditorState,
  { selectsTheMatch }: { selectsTheMatch: boolean },
) {
  const { match } = foundIn(state);
  const tr = findWords(state.tr, []);
  if (!match || !selectsTheMatch) return tr;
  return tr.setSelection(TextSelection.create(tr.doc, match.from, match.to));
}

export function currentMatchIn(root: Element) {
  return root.querySelector('[data-current-match]');
}

function found(tr: Transaction, words: readonly string[], before: Find) {
  if (words.length === 0) return NOTHING_TO_FIND;
  const matches = matchesIn(tr.doc, words);
  const wasAt = before.matches[before.current];
  const from = wasAt ? tr.mapping.map(wasAt.from) : tr.selection.from;
  return withDecorations(tr, words, matches, firstMatchFrom(matches, from));
}

function stepped(tr: Transaction, find: Find, step: 1 | -1) {
  const count = find.matches.length;
  if (count === 0) return find;
  const current = (find.current + step + count) % count;
  return withDecorations(tr, find.words, find.matches, current);
}

function withDecorations(
  tr: Transaction,
  words: readonly string[],
  matches: readonly Match[],
  current: number,
): Find {
  const decorations = DecorationSet.create(
    tr.doc,
    matches.map(({ from, to }, index) =>
      Decoration.inline(from, to, index === current ? CURRENT_MATCH : MATCH),
    ),
  );
  return { words, matches, current, decorations };
}

function isMeta<Key extends 'words' | 'step'>(
  meta: unknown,
  key: Key,
): meta is Extract<FindMeta, Record<Key, unknown>> {
  return typeof meta === 'object' && meta !== null && key in meta;
}
