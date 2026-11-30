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
`index.ts` gives them `PracticeSetup` (the Practice tab) and `SessionScreen` (a session). On the set-up screen `useSelection` keeps the chosen sets in the order they were added, with `core/selection.ts`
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

`SessionScreen` shows the first card without an answer (`currentCardOf` in `core/deck.ts`), so a session opened again
goes on where it stopped; a finished one shows the end. `getSession` gives each card with its shelf's colour and the
session's preset name, if it still has one. The page renders each card's question (`front_markdown`, with its colours) and
answer on the server with `MarkdownLine` and `MarkdownText` from `docs` and hands the elements to the screen, so `practice` doesn't depend on `docs` and Tiptap stays off the client.
`useDeck` shows each answer and undo at once (`useOptimistic`) and sends it; it keeps the decisions of this visit, with
the status each card had, so ⌘Z steps back one at a time (after a reload, the earlier ones are past undoing). An answer
the server refuses leaves the stack and takes its toast away. `useDeckKeys` maps → ← ↑ to Got it, Review and Skip, Space to the answer and
⌘Z / Ctrl+Z to undo (`core/deck-keys.ts`; no other modifier, no key held down), except while typing or in a dialog or
menu, and Space leaves a focused button to press itself. A new card takes the focus, so Space after a click opens its answer.
The card keeps one height (the space between the bars on a phone, a fixed one on a computer), so showing the answer
moves nothing. The question sits in its middle, sized by its length (`core/text-size.ts`). Show answer, Space or a tap on
the card (`useTapToFlip`: a single click that isn't on a link or a button and doesn't select text) turns it over in
3D; the side turned up takes the focus, the one turned away is `aria-hidden` and `inert`, and with reduced motion it
turns at once. The back shows the question small
and the answer: a short one big in the middle, a longer one as doc text that scrolls inside. Up to two cards peek from
behind (`CardStack`, `cardsBehind`), and the answers so far are counted (`tallyOf`): a row under the deck on a phone,
numbers in the buttons on a computer. Undo turns the card back to its question.
Each decision replaces one toast with Undo (`useDecisionToast`). After the last card, Done calls `finishSession` and
goes back to the Practice tab; the screen carries `data-hides-tab-bar`, which hides the phone's tab bar (`theme.css`).
