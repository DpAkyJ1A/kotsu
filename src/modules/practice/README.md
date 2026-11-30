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
