# landing

The page a visitor sees at `/` before signing in: what Kotsu is, what works today, what is being built and what
comes next, laid out as a desk of pieces of the product.

- `core/features.ts` is the one list of features and their status (`ready`, `building`, `next`). The legend, the
  labels and the list a screen reader hears all read it. Each feature's piece on the desk is drawn for one status
  (`ui/drawings.ts`): ready ones as a small working copy of the screen, the one being built as a blueprint, the
  next ones in pencil. Changing a status in the list fails the type check until its piece is drawn again.
- `core/pencil.ts` turns lines, boxes and circles into slightly wobbly strokes, gone over twice, from a seed, so
  the server and the browser draw the same picture.
- The pieces can be dragged (a mouse anywhere; a finger anywhere on a wide screen, while on a phone an
  up-and-down swipe scrolls the page and a sideways one picks the piece up; the pointer never leaves the screen, so a
  piece can't be lost); a tap without moving plays the piece: the card shows its answer and goes, the doc folds its card, the
  search moves to the next result, five cards drop into the blueprint's result; the bee is a separate piece that flies after the blueprint and turns the way it goes (`hooks/use-desk-drag.ts`).
- The pieces are pictures (`aria-hidden`); a screen reader gets the same features and statuses as a list.

- **Writes:** nothing.
- **Depends on:** no other module. The page passes the language menu in.
