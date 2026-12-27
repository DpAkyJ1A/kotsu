# Kotsu

[![CI](https://github.com/DpAkyJ1A/kotsu/actions/workflows/ci.yml/badge.svg)](https://github.com/DpAkyJ1A/kotsu/actions/workflows/ci.yml)

Open-source workspace for any goal you practise daily: a calendar with streaks and a year
heatmap, docs with flashcards, spreadsheets with formulas, a focus clock, and an MCP server so Claude or ChatGPT can plan with you.

## Status

Early days. The repository holds the project skeleton, the design tokens (light and dark), the icon set and
the basic UI kit (buttons, fields, select, switch, checkbox, segmented control, radio cards, chips, tooltips) with its
overlays (dialog, drawer, popover, dropdown menu, toasts with Undo) and the ⌘K command palette, shown in
Storybook (`pnpm storybook`). The interface speaks English and Russian: the browser's language picks one until
the user does, from the sign-in page on. A guest at `/` sees a one-screen landing: the headline, Sign in, the code on
GitHub and a desk of pieces drawn by status, from one list in code: what works is a small live UI, what is being built
is a blueprint, what comes next is a pencil sketch; a piece can be dragged around and a tap plays it. Someone signed in
goes from `/` straight to the calendar. Signing in works: enter your email, type the 6-digit code from the email
(the first code creates the account), and private pages open; sessions live in Postgres. Continue with Google does the same in one step, and
lands in the account of the same email if it was made with a code. On a device with Touch ID, Face ID or a screen
lock, Kotsu then offers that device a passkey once, and the next sign-in picks it from the email field's
autofill. A new account first picks a starting point: Learn a language, Study a course, Job search & growth (each
shows the shelves it makes) or Start blank, with a language menu in the corner, since a template is written in the
account's language (Learn a language translates its Spanish into it); the pick also saves the browser's time zone. Signed in, a desktop shell
opens on the calendar: a sidebar with the menu under your name and the
Calendar, Practice and Clock sections; Calendar and Clock are still empty pages. The menu switches the theme (light, dark, or Auto to follow
the system) and the language at once, and saves both to the account, so they follow you to another device; it also
signs you out and opens Settings. Settings (⌘, or Ctrl+, from anywhere) open over the current page: Account changes
your name, Appearance picks the theme from three previews, the language, the hour your day ends, the first day of
the week and 12- or 24-hour time, and Sign-in & passkeys lists your passkeys, each named after its password manager
or the browser and system it was added on: rename one, remove one (the browser then drops it from its password manager
where it can), or add another from any authenticator; a sign-in older than a day asks for an emailed code first. Where Google
sign-in is on, the same section connects the Google account of your email or disconnects it (email codes keep working).
⌘\ or Ctrl+\ hides the sidebar, the choice survives a reload, and a hidden sidebar slides in while the pointer rests
on the left edge of the window. On a phone or a
narrow window the sidebar gives way to a tab bar at the bottom (Calendar, Shelves, Practice, Clock, Search), and
your avatar at the top right of Calendar and Shelves leads to the Settings screen, where each section is a page of
its own. ⌘K or Ctrl+K, or the search field at the top of the sidebar, opens the command palette: type to filter,
then jump to a section, open Settings or switch between the light and dark theme. The same typing searches your
shelves, docs and cards: a shelf or a doc by its name, even with a typo in it; a doc by its text, with the words found
marked in a short piece of it; a card by its question or answer, which opens the doc at the card. Every word you type
counts as the start of a word (`irreg pas` finds "irregular verbs in the past"), and other forms of a word are not
found (`card` finds "cards", `cards` doesn't find "card"). The matching sections and actions come first, the found
shelves, docs and cards below them. On a phone the Search tab does the same on a page of its own, and the address
keeps the search, so Back from a doc you opened brings the same results. A doc found by a word in its text opens
at that word with the find panel open. Typing a shelf's name in the palette also
offers "New doc in Spanish…": pick it, type the title and press Enter, and the new doc opens with the cursor in it;
Esc goes back to the list. Shelves work too: under the sections the sidebar lists your shelves, and on a phone the
Shelves tab does. The + makes one (type a name, Enter), each shelf gets its own colour, and its ⋯ menu renames it,
recolours it or deletes it, with Undo for five seconds. Drag a shelf to reorder (on a phone, press and hold it first; from the keyboard, Tab to its move handle, then Space and the arrows). A
shelf opens its own page with its docs as tiles, each showing the start of its doc as a small page (headings,
lists, colours, cards as chips) and counting its doc's cards and those to review ("24 cards · 8 to review"). The dashed + tile first in line makes a doc: type its title, Enter, and the doc opens with the caret in its
text (on a phone, tap the page: the keyboard opens only for a tap). A doc is a
column of text with its title on top, and a click or tap anywhere under the text goes on at its end: type and use
Markdown as you go (`#`, `##` and `###` for headings, `-` or `*` for a list, `1.` for a numbered one, `[]` for a
checklist, `>` for a quote, three backticks for code, `---` for a line, `??` for a card, and `**bold**`, `*italic*`, `~~strike~~`,
`` `code` ``), or type `/` at the start of a line or after a space to pick a block from a menu (a new doc says so, and
so does the empty line you are on: "Type / for blocks"): what follows narrows it (`/h2`, `/todo`, `/heading 2`; a space
that leaves nothing to find closes it), the arrows and Enter pick, Escape leaves the text as it is. A block picked on an
empty line takes that line; on a line with text it goes below it. A card is a question with its answer folded away
under it: `??` and a space, the Card button or ⌘⇧Enter turn the line you are on into its question, and with several
blocks selected the first becomes the question and the rest the answer (`/card` makes an empty one). Enter in the question goes into the answer, Enter on its empty last line leaves the card, and the
arrow beside the question (or ⌘⇧Enter) shows and hides the answer; a doc opens with its cards folded. Each card shows its
status (every card is New until practice arrives), and a line under the title counts the doc's cards by status as you
type («3 cards · 1 got it · 1 to review · 1 new»), with Practice beside it to practise the doc's cards (also in the
doc's ⋯ menu). Every save keeps a row per card in the card index, with the answer as
Markdown; a card cut and pasted back within seven days keeps its status, while a copy in another doc is a new card. A
table (`/table` or its button) is a plain grid: a bold header row and two rows of three cells, the text wrapping in
its cell (Enter breaks a line), Tab to the next cell and from the last one a new row. Select lines such as
`# | What | Why` (or cells split by tabs, as a spreadsheet copies them) and the table button makes them a table, a row
a line and the first line the header. Point at a cell and the table shows what you can do: a + along its right edge adds a column and one under it a row, ⋮ at the row's left and ⋯ over
the column outline that row or column, and a click selects it and opens its menu (add one above or below, left or right, move it, delete it, or
delete the table); on a phone they stand by the cell with the caret. A table only scrolls sideways when its columns
can't fit, with the cut edge fading out, a table pasted from a web page or a spreadsheet comes in as one (merged cells
split), and a Markdown table an assistant writes becomes one too. A code block has a header: the language on the left, picked from a short menu (JavaScript, TypeScript, HTML, CSS, JSON, Bash, Python, SQL, Markdown, YAML, Java, Go, or plain text) or set by a ` ```js ` fence, which colours the code in both themes, and Copy on the right, which copies the text, line breaks and indents as they are. On a wider screen a row of buttons above the title does the same with a click: three headings, bold,
italic, strike, code and link, the three lists, a quote, a code block, a table and a line, the card (last, in violet), and colour: «A» opens a row of nine text colours and a row of nine backgrounds (gray to red, as in Notion, each
readable in the light and the dark theme), each with Default to take it off, and the button beside it paints the
selection with the last colour picked (red text until the first pick; ⌘⇧H does the same). It lights up what the caret
is in, and each button's tooltip shows its shortcut and its Markdown ("Bold ⌘B **text**"). It shares one bar with where the doc is ("Spanish › Verbs") and whether it is saved, and the bar stays at
the top of the window as you scroll: one row when the page is wide, with the buttons right over the text, two rows when
it is narrower or the sidebar takes the room. Under it, in the right margin, the doc's headings make an outline that
marks the one you are reading; a click scrolls to a heading. ⌘F or Ctrl+F in a doc (or Find in doc in its ⋯ menu
and in ⌘K) opens the doc's own find in place of the toolbar: every word that begins with what you type is marked,
"2/5" counts them, Enter and Shift+Enter or the arrows go from one to the next, a folded card with a match opens, and
Esc closes it. The M↓ button beside the save check shows the doc as its Markdown, read-only, with the marks greyed and
the text left as it is; in place of the toolbar it offers Copy and Download .md (named after the doc), and the ⋯ menu
and ⌘K do the same from the text too. The copy has no practice statuses, and a link to a doc carries its whole
address, so it works outside Kotsu. Markdown pasted into a doc (copied from another doc, from a Markdown file in VS
Code or from an assistant's answer) turns into headings, lists, tables and cards; ⌘Z right after brings back the text
as it was pasted, ⌘⇧V pastes it as text, and a table cell or a card's question takes only its bold, links and code.
Words become a link with the Link button, ⌘K with them
selected, a web address pasted over them, or typed as `[words](https://…)`; `/link` puts a doc's title as a link where
you type. One field takes a web address or searches your docs by title, this shelf's first. A link to a doc opens it,
any other link (or one clicked with ⌘) opens in a new tab; hovering a link shows the doc and its shelf, or the address,
with Edit, Copy and Remove, and a link to a deleted doc is struck through. A link can also lead to a place in a doc: in
that field, → on a doc lists its headings and cards, and Copy link (in the toolbar, ⌘⇧L, the palette, or the link button
by a heading or on a card) copies a link to the block you are in, or to the words selected. Following one scrolls there
and marks the heading, block or words for a moment; words since rewritten lead to their block, and a place deleted says
so. On a wide page the outline is a list, on a narrower one a column of dashes that opens the list on a hover. The text saves itself once you pause (a grey dot pulses in that bar,
then a quiet check; a red "!" with "Offline", "Doc full", "Storage full" or "Not saved" when it can't), and once more
as you close the tab, which asks before it closes only when the text can't be saved. A doc holds up to 500 KB of text
and blocks, about 100–350 thousand characters; from 80 % a thin bar beside the check shows how full it is, and from
90 % it says "Doc almost full". A click, a tap or a hover on the status shows the doc's size, words and characters and
when it was last saved. Each account has room for so much (the server sets it); Settings → Storage shows how much is
taken on a half-circle meter, amber when it runs low and red when it is almost full, with the largest shelves and docs
under it and what one doc holds. Once it is full, a doc that grows says so
in a banner, keeps your text on screen and saves it as soon as there is room again, and a new doc isn't created.
The Practice tab lists every doc that holds cards under its shelf, and the shelf itself, each with its count of cards, those to review and the new ones. Add takes ten cards from a doc or a shelf (all of them when it has fewer), − and + change how many, and − on the last one takes the set off again; a footer counts the cards and the minutes they take, with Mix sets together and Favour weak cards (this device remembers both), and Start draws the deck and opens the session. A set-up can be saved as a preset: its chip on top loads the sets and both switches back, and stays lit until you change something; then Update puts the change into the preset. Each chip's menu renames it in place, moves it left or right, or deletes it after asking. A session shows one card at a time, from a deck, with its shelf and doc and the question big in the middle: Show answer, Space or a tap turns the card over to the answer, both drawn as in their doc with their colours, and Got it, Review and Skip, or →, ← and ↑, or a swipe right, left or up with a finger, the mouse or two fingers on a trackpad, answer it and fly the card off; each answer shows a toast with Undo, and ⌘Z steps back one answer at a time. A bar on top counts the cards, and on a phone the tab bar gives way to the card. After the last card, a summary counts Got it, Review and Skipped, how long the session took and how many got it in each doc; Repeat the N starts a new session on the cards to review, and Done closes the session. A tab you come back to shows what another tab saved meanwhile; if both were edited, it asks which text to keep. The title saves itself once you pause or leave it, Enter goes on to the text, and
the sidebar and the line above it ("Spanish › Verbs") follow at once. On a shelf's page a double-click on a doc's title
renames it, and its ⋯ menu renames it, moves it to the end of another shelf or deletes it, with Undo for five seconds. A
shelf that holds docs asks first: its delete window lists the docs that go with it, and deletes only once you type the
shelf's name. In the
sidebar each shelf lists its docs under it: the arrow beside a shelf folds it away (this device remembers), the + in its
row makes a doc there, and a doc dragged onto another doc or another shelf moves there. Tiles on a shelf's page drag
into a new order too, by mouse, by a long press on a phone, or from the keyboard. Kotsu also installs as an app: Chrome
offers it in the address bar, an iPhone adds it with Share → Add to Home Screen, and it opens in a window of its own,
without the browser's bars, its title bar in the colours of the theme you picked. And it runs on your own server: one
Docker Compose command starts the app with its database (see [Self-hosting](#self-hosting)). The privacy policy at
`/privacy` opens without an account, in English and Russian, and the sign-in page links to it. Settings → AI assistants (MCP)
makes personal tokens and shows how to connect Claude Code, Codex, Cursor, VS Code, Gemini CLI and Devin. Claude (on the
web, on the desktop and on a phone) and ChatGPT connect without a token: give them the server's address, sign in to Kotsu
and pick what they may do, read only or read and write. The same page lists the apps connected this way, with their
access and when they were last used. You can switch an app between read only and read and write there, and Disconnect
takes the access back at once. A connected assistant can search your
shelves, docs and cards, list your shelves and cards (with each card's status and when you last practised it) and read a
doc as Markdown. Read and write access also lets it build for you: make a shelf, a doc from Markdown (its `<details>`
blocks become cards), add text or cards at the end of a doc, and save a practice preset. It can't delete or change what
is already there. What it makes shows up in an open Kotsu tab as soon as you come back to it.

## Tech stack

Next.js 16 (App Router, React Compiler) · React 19 · TypeScript 6 · Tailwind CSS 4 · shadcn/ui on Radix ·
Sonner · cmdk · dnd-kit · Tiptap · next-intl · Lucide icons · Lobe Icons · Storybook 10 · Postgres 18 (Neon) · Drizzle ORM · Better Auth ·
Resend · pnpm · Docker

## Architecture

A modular monolith: each product area is a module in [`src/modules`](src/modules), reached only through its
door files. Shared code lives in `src/ui`, `src/lib`, `src/server` and `src/i18n`, and `src/app` only maps
routes to modules. Every row carries its owner's id and every reference includes it, so the database itself
refuses a link between two users' data ([ADR 0003](docs/adr/0003-ownership-through-composite-keys.md)).
Decisions are recorded in [`docs/adr`](docs/adr).

## Getting started

Requirements: Node.js 26 (see `.nvmrc`), pnpm 12 and Docker.

```sh
pnpm install
sed "s|^BETTER_AUTH_SECRET=.*|BETTER_AUTH_SECRET=$(openssl rand -base64 32)|" .env.example > .env
docker compose up -d db   # Postgres 18 on localhost:5433
pnpm db:migrate
pnpm dev
```

The second line copies `.env.example` to `.env` and fills in `BETTER_AUTH_SECRET` with a random key: it signs
sessions and encrypts sign-in codes.

Then open http://localhost:5687. Without `RESEND_API_KEY` in `.env`, sign-in codes are printed in the terminal
of `pnpm dev` instead of being emailed; a production build without the key can't send them. Continue with Google
shows only with both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` set: an OAuth client of type Web application from
the Google Cloud Console whose redirect URI is `http://localhost:5687/api/auth/callback/google` (and the same path on
your own domain). `docker compose down`
stops the database and keeps its data; `docker compose down -v` deletes it.

## Scripts

| Script               | Does                                                                             |
| -------------------- | -------------------------------------------------------------------------------- |
| `pnpm dev`           | starts the development server on port 5687                                       |
| `pnpm build`         | builds for production                                                            |
| `pnpm start`         | serves the production build on port 5687                                         |
| `pnpm typecheck`     | generates route types and checks types                                           |
| `pnpm lint`          | runs ESLint, including the module import rules                                   |
| `pnpm format`        | formats everything with Prettier                                                 |
| `pnpm format:check`  | checks formatting without changing files                                         |
| `pnpm knip`          | finds unused files, exports and dependencies                                     |
| `pnpm test`          | runs the unit tests                                                              |
| `pnpm test:db`       | runs the database tests against the Postgres in `DATABASE_URL`                   |
| `pnpm test:browser`  | runs the component tests and the stories in a real browser                       |
| `pnpm test:coverage` | runs the unit, database, component and story tests, with a report in `coverage/` |
| `pnpm test:e2e`      | runs the end-to-end tests against a production build                             |
| `pnpm test:smoke`    | runs the `@smoke` end-to-end tests against `PLAYWRIGHT_BASE_URL`                 |
| `pnpm storybook`     | opens Storybook on port 6006: the UI kit, every story, light and dark            |
| `pnpm db:generate`   | writes a migration into `drizzle/` from the schema in `src/server/db/schema`     |
| `pnpm db:migrate`    | applies the pending migrations to the database in `DATABASE_URL`                 |
| `pnpm db:studio`     | opens Drizzle Studio, a browser UI for the database                              |
| `pnpm check`         | runs typecheck, lint, format check, knip and the unit tests in one go            |

Git hooks (Lefthook) format and lint staged files before a commit, check the commit message
(Conventional Commits) and run the typecheck and unit tests before a push.

## Testing

| Kind       | Files                                  | Runs in                                                     |
| ---------- | -------------------------------------- | ----------------------------------------------------------- |
| Unit       | `*.test.ts`, next to the code          | Node                                                        |
| Database   | `*.db.test.ts`, next to the code       | Node, against Postgres 18                                   |
| Component  | `*.browser.test.tsx`, next to the code | Chromium, through Vitest Browser Mode                       |
| Story      | `*.stories.tsx`, next to the code      | Chromium, through Vitest Browser Mode, once per theme       |
| End-to-end | `e2e/*.spec.ts`                        | Chromium at desktop size (1440×900), WebKit as an iPhone 17 |

Every story is also a test: it has to render, pass its `play` function, if it has one, and show no
accessibility violations (axe), in the light theme and again in the dark one. Storybook's "Run tests" button
runs the same checks from its sidebar, in the light theme.

The component, story and end-to-end tests run in Playwright's browsers, installed once:

```sh
pnpm exec playwright install chromium webkit
```

`pnpm test:db` needs the database from `docker compose up -d db`. Each run creates a database of its own on
that server, applies the migrations and drops it at the end; each test runs in a transaction that is rolled
back, so tests never see each other's rows.

`pnpm test:e2e` builds the app and serves it on port 5687. Outside CI, a server already running on that
port (such as `pnpm dev`) is tested instead. The app needs its database here too.

On GitHub, every pull request runs lint and the format check, typecheck, Knip, every kind of test (the
database and end-to-end ones with a Postgres 18 service), a production build, and the self-hosting setup (it builds the
Docker image, starts it with `self-host/compose.yaml` and runs the `@smoke` tests against it) in parallel, and checks that
its title follows Conventional Commits, because the squash merge makes the title the commit message. `main`
takes changes only through a pull request with every check green.

Vercel deploys a preview of every pull request and production from `main`. Each preview gets its own Neon
database branch, and every deployment applies the pending migrations before it builds (`vercel.json`). Once
a deployment is live, the end-to-end tests tagged `@smoke` (read-only, desktop Chromium) run against its URL,
including a request to `/api/health`, which answers only when the app reaches its database. To run them
against any deployment yourself:

```sh
PLAYWRIGHT_BASE_URL=https://… VERCEL_AUTOMATION_BYPASS_SECRET=… pnpm test:smoke
```

The secret is needed only for previews, which sit behind Vercel's Deployment Protection.

## Self-hosting

Kotsu runs on any machine with Docker. The [`Dockerfile`](Dockerfile) builds the production server, and
[`self-host/compose.yaml`](self-host/compose.yaml) runs it with Postgres 18:

```sh
git clone https://github.com/DpAkyJ1A/kotsu.git
cd kotsu/self-host
cp .env.example .env   # fill in BETTER_AUTH_SECRET and POSTGRES_PASSWORD: openssl rand -hex 32
docker compose up -d
```

`docker compose up` builds the image, waits for the database, applies the migrations (the `migrate` service runs
once and exits) and starts the app on http://localhost:3000. `docker compose logs -f app` follows its log;
`git pull && docker compose up -d --build` updates it; `docker compose down` stops it and keeps the data, which
`docker compose down -v` deletes.

The settings live in `self-host/.env`:

| Variable                                     | Does                                                                                                                                                                                                                                                                        |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `APP_URL`                                    | the address people open Kotsu at, such as `https://kotsu.example.com`. Sign-in takes requests only from it and ties passkeys to its host, so passkeys made under one host don't work under another. Claude and ChatGPT connect to `<APP_URL>/api/mcp`                       |
| `BETTER_AUTH_SECRET`                         | signs sessions and encrypts sign-in codes, at least 32 characters                                                                                                                                                                                                           |
| `POSTGRES_PASSWORD`                          | the database's password; letters and digits only, since it goes into the database URL                                                                                                                                                                                       |
| `RESEND_API_KEY`, `EMAIL_FROM`               | email sign-in codes through [Resend](https://resend.com), from an address on a domain verified there                                                                                                                                                                        |
| `SIGN_IN_CODES_IN_LOG`                       | `true` prints sign-in codes in `docker compose logs app` instead of emailing them: enough when the server is yours alone, since after the first sign-in a passkey can take over. With neither this nor Resend, a code has nowhere to go and sign-in fails                   |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`   | turn on Continue with Google: an OAuth client of type Web application from the Google Cloud Console, with the redirect URI `<APP_URL>/api/auth/callback/google`                                                                                                             |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | turn on the bot check before a code is sent: a [Turnstile](https://developers.cloudflare.com/turnstile/) widget (free) for your host. Worth it when strangers can reach the page and codes go out by email. Set both or neither                                             |
| `STORAGE_QUOTA_MB`                           | the room each account gets, in megabytes of a million bytes (Settings → Storage shows it). Unset, there is no limit                                                                                                                                                         |
| `TRUSTED_PROXIES`                            | proxies (addresses or CIDR ranges, comma-separated) whose entries in `X-Forwarded-For` count. Sign-in limits code requests per visitor's address and reads it from that header; set this only if your proxy appends to the header (nginx with `$proxy_add_x_forwarded_for`) |

The app listens on 127.0.0.1:3000 only, so the internet reaches it through an HTTPS proxy on the same machine:
passkeys and secure cookies need HTTPS everywhere but `localhost`. [Caddy](https://caddyserver.com) gets the
certificate itself and replaces `X-Forwarded-For` with the visitor's address, so this is its whole Caddyfile:

```
kotsu.example.com {
	reverse_proxy localhost:3000
}
```

To run the image without Compose, start `node migrate.ts` in it once per update before the server, with the same
`DATABASE_URL`; the server itself is the image's default command.

The privacy policy at `/privacy` is the one of kotsu.devazx.com: it names who runs that copy and the services it runs
on (Vercel, Neon, Resend, Cloudflare). A copy of your own needs its own: the text is under `privacy` in `messages/en.json` and
`messages/ru.json`, the address, the operator, the contact and the date at the top of
[`privacy-policy.tsx`](src/modules/account/ui/privacy-policy.tsx).

## License

[AGPL-3.0-only](LICENSE). Why AGPL: [ADR 0002](docs/adr/0002-agpl-license.md).
