import { describe, expect, test } from 'vitest';

import { withBlocksAppended } from './append-blocks';
import { docOf, paragraph } from './markdown/testing';

describe('withBlocksAppended', () => {
  test('puts the blocks after the ones the doc has', () => {
    expect(
      withBlocksAppended(docOf(paragraph('hablo')), [paragraph('hablas')]),
    ).toEqual(docOf(paragraph('hablo'), paragraph('hablas')));
  });

  test('a doc never saved gets just the blocks', () => {
    expect(withBlocksAppended(null, [paragraph('hablo')])).toEqual(
      docOf(paragraph('hablo')),
    );
  });

  test('drops the empty lines at the end of the doc, and keeps those between its blocks', () => {
    expect(
      withBlocksAppended(
        docOf(
          paragraph('hablo'),
          paragraph(),
          paragraph('hablas'),
          paragraph(),
          {
            type: 'paragraph',
          },
        ),
        [paragraph('habla')],
      ),
    ).toEqual(
      docOf(
        paragraph('hablo'),
        paragraph(),
        paragraph('hablas'),
        paragraph('habla'),
      ),
    );
  });

  test('a doc of one empty line is replaced by the blocks', () => {
    expect(
      withBlocksAppended(docOf(paragraph()), [paragraph('hablo')]),
    ).toEqual(docOf(paragraph('hablo')));
  });
});
