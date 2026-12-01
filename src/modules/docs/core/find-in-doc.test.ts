import { getSchema, type JSONContent } from '@tiptap/core';
import { Node } from '@tiptap/pm/model';
import { EditorState, TextSelection } from '@tiptap/pm/state';
import { DecorationSet } from '@tiptap/pm/view';
import { describe, expect, test } from 'vitest';

import { DocKit } from './doc-kit';
import {
  findInDoc,
  findWords,
  foundIn,
  selectionToFind,
  stepToMatch,
  stopFinding,
} from './find-in-doc';

const schema = getSchema([DocKit]);

function stateWith(...lines: string[]) {
  const content: JSONContent[] = lines.map((words) => ({
    type: 'paragraph',
    content: [{ type: 'text', text: words }],
  }));
  return EditorState.create({
    doc: Node.fromJSON(schema, { type: 'doc', content }),
    plugins: [findInDoc()],
  });
}

function finding(state: EditorState, ...words: string[]) {
  return state.apply(findWords(state.tr, words));
}

function stepped(state: EditorState, by: 1 | -1) {
  return state.apply(stepToMatch(state.tr, by));
}

function withCaretAt(state: EditorState, position: number) {
  return state.apply(
    state.tr.setSelection(TextSelection.create(state.doc, position)),
  );
}

function markedIn(state: EditorState) {
  const [plugin] = state.plugins;
  const decorations = plugin?.props.decorations?.call(plugin, state);
  const all = decorations instanceof DecorationSet ? decorations.find() : [];
  return all.map(({ from, to }) => ({ from, to }));
}

function currentWord(state: EditorState) {
  const { match } = foundIn(state);
  return match && state.doc.textBetween(match.from, match.to);
}

describe('findInDoc', () => {
  test('counts the matches and starts at the first one after the caret', () => {
    const state = finding(
      withCaretAt(stateWith('test one', 'test two', 'test three'), 12),
      'test',
    );

    expect(foundIn(state)).toMatchObject({ count: 3, current: 1 });
  });

  test('steps to the next and the previous match, round from the last to the first', () => {
    let state = finding(stateWith('test one', 'testing'), 'test');

    state = stepped(state, 1);
    expect(foundIn(state).current).toBe(1);
    state = stepped(state, 1);
    expect(foundIn(state).current).toBe(0);
    state = stepped(state, -1);
    expect(foundIn(state).current).toBe(1);
  });

  test('stays at the current match while the query grows', () => {
    let state = stepped(finding(stateWith('tea', 'test', 'tent'), 't'), 1);

    state = finding(state, 'te');
    expect(currentWord(state)).toBe('test');
    state = finding(state, 'tes');
    expect(currentWord(state)).toBe('test');
  });

  test('finds again on an edit and keeps the current match where it was', () => {
    let state = stepped(finding(stateWith('test one', 'test two'), 'test'), 1);

    state = state.apply(state.tr.insertText('test ', 1));

    expect(foundIn(state)).toMatchObject({ count: 3, current: 2 });
  });

  test('moves to the next match when the current one is deleted', () => {
    let state = finding(stateWith('test one', 'test two'), 'test');

    state = state.apply(state.tr.delete(1, 6));

    expect(foundIn(state)).toMatchObject({ count: 1, current: 0 });
    expect(currentWord(state)).toBe('test');
  });

  test('marks every match, and nothing once finding stops', () => {
    let state = finding(stateWith('test test'), 'test');
    expect(markedIn(state)).toEqual([
      { from: 1, to: 5 },
      { from: 6, to: 10 },
    ]);

    state = state.apply(stopFinding(state, { selectsTheMatch: false }));

    expect(markedIn(state)).toEqual([]);
    expect(foundIn(state)).toEqual({ count: 0, current: -1, match: null });
  });

  test('selects the current match when finding stops, if asked', () => {
    const state = stepped(finding(stateWith('test test'), 'test'), 1);

    const stopped = state.apply(stopFinding(state, { selectsTheMatch: true }));

    expect(stopped.selection).toMatchObject({ from: 6, to: 10 });
  });
});

describe('selectionToFind', () => {
  test('gives the selected text on one line, or nothing for a caret', () => {
    const state = stateWith('past', 'tense');
    const selected = state.apply(
      state.tr.setSelection(TextSelection.create(state.doc, 1, 12)),
    );

    expect(selectionToFind(selected)).toBe('past tense');
    expect(selectionToFind(state)).toBe('');
  });
});
