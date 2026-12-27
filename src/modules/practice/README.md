# practice

Practice set-up, presets, the card draw, sessions and their summary.

- **Writes:** `practice_preset`, `practice_preset_source`, `practice_session`, `practice_session_card`.
- **Depends on:** `cards`, `calendar` (finishing a session ticks the linked event), `docs` (a doc's live card counts
  for its Practice button).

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
`finishSession` stores when it finished, once, and gives back the session's preset. `repeatSession` finishes a session and
starts a new one, under the same preset, on its live cards answered `review`, shuffled; with none it answers
`NOT_FOUND` and leaves the session open. `getSession` gives the deck with each card's place, doc, answer and its time,
and when the session started.

A preset is a saved set-up: its name, Mix, Favour weak and the sets in order. `savePreset` creates one at the end of
the chips, under the id the browser made if it sent one, or, given the id of an existing one, rewrites its name,
switches and sets whole and keeps its place; a set over `MAX_CARDS_PER_SET` answers `LIMIT`, a sheet or another
user's doc or shelf `NOT_FOUND`. It takes the user's write lock (`lockUserWrites` from `src/server`), so two presets
saved at once never share a place. `renamePreset` changes the name, `movePreset` puts it after another one or first (the key from
`keyToMove` in `src/lib/order-key.ts`), and `deletePreset` first clears it from the sessions started from it, so they
stay. Deleting a doc or a shelf takes it out of the presets by cascade; a preset that lost every set stays, empty.
`getSetup` gives the presets in order, each with its sets.

`startSession` keeps the id the browser made for the session if it sent one (a uuid v7), so the set-up screen opens
`/practice/<id>` once it answers.

The doors: `actions.ts` makes Server Actions of `startSession`, the session commands and the four preset commands, `loaders.ts` gives pages `loadSetup` and `loadSession`,
`index.ts` gives them `PracticeSetup` (the Practice tab), `SessionScreen` (a session), `PracticeDocButton` and
`PracticeShelfButton` (below), and `mcp.ts` gives `/api/mcp` `create_practice_preset` (task 2.5, `domain/mcp-tools.ts`):
`savePreset` without the `id`, so an assistant only ever adds a preset (up to `MOST_SETS_PER_PRESET`, 50 sets, for the
UI too), with Mix and Favour weak on unless it says
otherwise (`FIRST_OPTIONS`). On the set-up screen `useSelection` keeps the chosen sets in the order they were added, with `core/selection.ts`
for the rules: Add takes `FIRST_COUNT` cards or all of a smaller set, a count stops at the set's cards (and
`MAX_CARDS_PER_SET`), a count under one drops the set, and the total counts no card twice when a doc and its shelf are
both chosen. Mix and Favour weak live in `localStorage` (`usePracticeOptions`, both on until changed).

`PracticeDocButton` (under the doc's title, by its card counts; `PracticeDocMenuItem` does the same from the doc's ⋯
menu) and `PracticeShelfButton` (above a shelf's tiles) start a session on all the cards
of one doc or shelf, up to `MAX_CARDS_PER_SET`, with the Mix and Favour weak last picked on the set-up screen. The doc's
button counts its `review` and `new` cards live from the editor (`useDocCardCounts` from `docs`), so a card just typed
counts at once; the session itself takes the saved cards. With every card got it the button says just Practice, and a
doc or shelf without cards has none.

The set-up screen has its title in the page header, on the left like every page, and keeps the sets in a column as
wide as a doc's and centred on the same axis. From the doc page's breakpoint (`@6xl`, a 1152 px wide page) the margins
fill: the presets as a list on the left under the title (`PresetRail`), and the session on the right (`SessionPanel`:
a pile of the picked sets with edges in their shelf colours, each set with a × to drop it, the two switches and Start).
Past six sets the list scrolls inside the panel, so Start stays in sight. Below the breakpoint the presets are chips
above the sets (`PresetBar`) and the session is a bar floating at the bottom (`SessionDock`), its switches short chips
with the hint in a tooltip and Start always on their line. With no cards picked neither says how long it takes.
Mix needs two sets (`canMix`); with fewer it stays as it was and says why. Both preset views share `usePresetActions`.
⌘↵ (Ctrl Enter) starts the session from anywhere on the screen but a dialog.

With no cards at all the screen is `EmptySetup`: the bee naps on the outlines of an empty deck (`NappingBee`), then why
the screen is empty, `/card` as the way to make the first card, and one button: Go to Shelves, or New doc on the first
shelf when there are shelves but no docs. The bee breathes and snores for about 14 s and then rests; a tap wakes it for one hop, after which it dozes off
again. The scene is one SVG moved by CSS alone (`empty-setup.css`, imported from `globals.css`), every animation is
`motion-safe:`, and with reduced motion a tap only takes the snores away. On a low and wide screen (a phone on its
side) the picture stands beside the text.

A doc can be picked on top of its picked shelf: its cards come in addition to the shelf's, with no card twice (see
`cardsToDrawFrom`). The screen says so by structure, not signs: a line in the shelf's colour holds its docs while the
shelf is picked, a doc picked on top reads “on top of the shelf”, and `pickedSets` puts it right under its shelf in the
panel. A count is typed straight into the stepper (`countFromText` caps it at what the set gives); All takes them all.

`usePresetList` shows each change at once and sends it (`core/preset-change.ts`).
A chip loads its preset: `selectionOf` keeps the sets still in the set-up with counts cut to their cards, and its
switches hold for this visit without touching the stored ones. `useLoadedPreset` keeps which one was loaded; its chip
is lit while `matchesPreset` holds (the same sets in the same order, the same counts and switches), and only then does
Start send its id. Once changed, Update “name” saves the screen into it. Save as preset asks for a name in a popover.
A chip's menu renames it in place (`NameInput` from `shelves`), moves it left or right, up or down in the list (`afterOnMove`), or deletes it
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
and the answer: a short one big in the middle, a longer one as doc text that scrolls inside. The real next card and a
blank sheet lie behind, muted (`CardStack`, `deckSlotsOf`), and the answers so far are counted (`tallyOf`): a row under
the deck on a phone, numbers in the buttons on a computer. Undo turns the card back to its question.

A finger or the mouse drags the top card (`usePointerSwipe`: pointer events on the whole screen, so a stack that comes
back after the last card still listens; a drag after 8 px, then pointer capture on the stack, so the click that ends a
drag lands on the stack and never turns the card). Two fingers on a trackpad slide it sideways (`useTrackpadSwipe`:
wheel events on the whole screen, read by `core/trackpad.ts`: the first event picks the axis, a sideways gesture is
ours and kept from scrolling, and the swing left after a decision is swallowed). `core/swipe.ts` turns a drag into a
direction, a strength and a tilt, and decides on release: past 30% of the card's width (at most 140 px) sideways or
20% of its height (at most 120 px) up, or a quick flick after 24 px; anything else springs back. While a card is
dragged it shows an outline and a stamp (`SwipeMark`), the button of that answer grows (`core/leaning.ts`), the next
card rises into place and the stack leans a quarter as much. On a side whose text scrolls, up and down stay a scroll
(`useScrollsInside` sets `touch-action`), and Skip is the button or ↑.

Every answer, swiped or not, sends the card off (`useFlights`, whose updates read the state they change, so the
toast's Undo, made with an older render, still finds the card in the air): `deckSlotsOf` keeps it in the stack as a
flying slot until it lands 300 ms later (`useLanding`, whose `FLIGHT_MS` is also the transition's duration), and keeps
the slots in deck order, keyed by position, so one DOM node goes next → top → flying and React never moves it (a moved
node loses its transition). `core/pose.ts` gives each slot its pose (translate, rotate, scale, opacity, shade) and CSS
transitions move it; there is no WAAPI, because Chrome starts no transition on a property while an animation runs on
it. Undo of a card still in the air flies it back from where it is; one that landed is drawn where it flew to, its
style is read once, and it slides back (`useSlideBack`). With reduced motion nothing tilts or rises, and a flight is a
fade. The screen carries `data-no-swipe-back`, which turns off the browser's back swipe (`theme.css`:
`overscroll-behavior-x: none`).

Each decision replaces one toast with Undo (`useDecisionToast`): it closes the previous toast and opens a new one with
its own id. Sonner removes a closing toast by id 0.2 s later, so reusing one id lost the toast of an answer given just
after an Undo or an auto-close. After the last card the screen shows the summary
(`SessionDone`), counted from the deck itself (`core/summary.ts`), so Undo still works on it: Got it, Review and Skipped,
the minutes from the start to the last answer, and each doc's got-it share when the deck came from more than one.
Done calls `finishSession` and goes back to the Practice tab; Repeat the N (only with cards to review) calls
`repeatSession` and opens the new session; the screen carries `data-hides-tab-bar`, which hides the phone's tab bar (`theme.css`).
