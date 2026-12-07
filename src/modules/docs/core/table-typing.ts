import type { EditorView } from '@tiptap/pm/view';

import { isTypingInATableCell } from './table-caret';

const A_LINE_RULE = /^(?:---|—-|___\s|\*\*\*\s)$/;

export function typeALineRuleAsText(
  view: EditorView,
  from: number,
  to: number,
  text: string,
) {
  if (!isTypingInATableCell(view.state)) return false;
  const $from = view.state.doc.resolve(from);
  const line = $from.parent.textBetween(0, $from.parentOffset) + text;
  if (!A_LINE_RULE.test(line)) return false;
  view.dispatch(view.state.tr.insertText(text, from, to));
  return true;
}
