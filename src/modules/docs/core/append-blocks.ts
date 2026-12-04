import type { JSONContent } from '@tiptap/core';

export function withBlocksAppended(
  doc: JSONContent | null,
  blocks: readonly JSONContent[],
): JSONContent {
  const before = withoutTrailingEmptyLines(doc?.content ?? []);
  return { type: 'doc', content: [...before, ...blocks] };
}

function withoutTrailingEmptyLines(blocks: readonly JSONContent[]) {
  const last = blocks.findLastIndex((block) => !isEmptyLine(block));
  return blocks.slice(0, last + 1);
}

function isEmptyLine(block: JSONContent) {
  return block.type === 'paragraph' && !block.content?.length;
}
