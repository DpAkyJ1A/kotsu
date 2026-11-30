# practice

Practice set-up, presets, the card draw, sessions and their summary.

- **Writes:** `practice_preset`, `practice_preset_source`, `practice_session`, `practice_session_card`.
- **Depends on:** `cards`, `calendar` (finishing a session ticks the linked event).

A set is a doc with live cards or a whole shelf. `getSetup` lists the docs with live cards under their shelves, with
counts of all, `review` and `new` cards.

`startSession` draws the deck in one transaction: the live cards of the chosen sets and the cards answered in the two
latest sessions, then `draw` (`core/draw.ts`), then the session and its deck. `draw` is pure and takes the random
number generator as a parameter:

- each set gives `count` cards without replacement, or all it has; a set chosen after another one (a shelf after its
  doc) draws only from the cards not taken yet, so no card is in the deck twice;
- with Favour weak on, a card weighs `review` 4, `new` 3, `got_it` 1, and a tenth of that when it was answered in the
  last two sessions; with it off, every card weighs the same. Weights pick the cards, a shuffle sets their order;
- Mix on shuffles the whole deck, Mix off keeps the sets in the order chosen.

`answerCard` stores the result and sets the card's status through `cards` (`got_it`, `review`; `skip` leaves it);
`undoAnswer` clears the result and puts back the status the client had. Both work only on cards of an open session.
`finishSession` stores when it finished, once. `getSession` gives the deck with each card's place, `getSummary` the
counts by result per doc and in all.

A preset is a saved set-up: its name, Mix, Favour weak and the sets in order. `savePreset` creates one at the end of
the chips, under the id the browser made if it sent one, or, given the id of an existing one, rewrites its name,
switches and sets whole and keeps its place; a set over `MAX_CARDS_PER_SET` answers `LIMIT`, another user's doc or
shelf `NOT_FOUND`. `renamePreset` changes the name, `movePreset` puts it after another one or first (the key from
`keyToMove` in `src/lib/order-key.ts`), and `deletePreset` first clears it from the sessions started from it, so they
stay. Deleting a doc or a shelf takes it out of the presets by cascade; a preset that lost every set stays, empty.
`getSetup` gives the presets in order, each with its sets.

`startSession` keeps the id the browser made for the session if it sent one (a uuid v7), so the set-up screen opens
`/practice/<id>` once it answers.

The doors: `actions.ts` makes Server Actions of `startSession` and the four preset commands, `loaders.ts` gives pages `loadSetup` and `loadSession`,
`index.ts` gives them `PracticeSetup` (the Practice tab) and `SessionScreen` (a session, for now its card count and
Exit). On the set-up screen `useSelection` keeps the chosen sets in the order they were added, with `core/selection.ts`
for the rules: Add takes `FIRST_COUNT` cards or all of a smaller set, a count stops at the set's cards (and
`MAX_CARDS_PER_SET`), a count under one drops the set, and the total counts no card twice when a doc and its shelf are
both chosen. Mix and Favour weak live in `localStorage` (`usePracticeOptions`, both on until changed).

The presets sit above the sets (`PresetBar`). `usePresetList` shows each change at once and sends it (`core/preset-change.ts`).
A chip loads its preset: `selectionOf` keeps the sets still in the set-up with counts cut to their cards, and its
switches hold for this visit without touching the stored ones. `useLoadedPreset` keeps which one was loaded; its chip
is lit while `matchesPreset` holds (the same sets in the same order, the same counts and switches), and only then does
Start send its id. Once changed, Update “name” saves the screen into it. Save as preset asks for a name in a popover.
A chip's menu renames it in place (`NameInput` from `shelves`), moves it left or right (`afterOnMove`), or deletes it
after a dialog.
