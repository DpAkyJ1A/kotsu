import { Node } from '@tiptap/core';

import { TABLE_GROUP } from './table-parts';

export const Doc = Node.create({
  name: 'doc',
  topNode: true,
  content: `(block | ${TABLE_GROUP})+`,
});
