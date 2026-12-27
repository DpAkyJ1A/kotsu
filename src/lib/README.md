# lib

Small helpers with no product rules that run on both client and server, such as fractional indexing, the
Better Auth client with the browser's WebAuthn checks from `@simplewebauthn/browser` (`auth-client.ts`; Storybook
swaps in `__mocks__/auth-client.ts`), and the way to the sign-in page and back (`sign-in-path.ts`: the home page,
`/sign-in?next=`, and the header in which `src/proxy.ts` tells server code the path that was asked for). The address
of a doc, `/docs/<id>`, with a place in it if any (`#<blockId>`, or `#<blockId>~<words>` for a phrase), and the id and
place read back from one (`doc-path.ts`), for the shelves' links and the docs' links. Moving a row in a user-sorted list
(`order-key.ts`): `keyToMove` gives the fractional key between the row it goes after and the next one, skipping the row
itself and any that share the first key, and `movedAfter` moves it in a list on screen; shelves, items and practice
presets share them.

The palette's colours (`palette-colors.ts`), shared by the database enum and the shelves, and the kinds of item on a
shelf (`item-kinds.ts`: doc, sheet), shared by the database enum and the items' schemas. The card statuses (`card-statuses.ts`: new,
review, got it), shared by the database enum and the docs' chips and counts.

`run-action.ts` calls a Server Action from the browser and boils its answer down to `null` or a failure code: the
action's own, `OFFLINE` when the browser is offline (then nothing is sent), or `INTERNAL` when the call itself fails.

The MCP server's address on an origin (`mcp-server-url.ts`) and the OAuth scopes an assistant asks for, as the access they
mean and back (`oauth-scopes.ts`).

`turnstile.ts` runs Cloudflare's captcha in an element: `solveTurnstile` loads the script on first use, gives the token and
takes the widget away, or fails when the script is blocked, the visitor is refused or nothing answers for 15 seconds
(Storybook mocks it).

`time-zone.ts` is the Zod schema of an IANA time zone name, checked against the runtime's `Intl`.

Also the one list of each choice in user settings (`user-settings.ts`: themes, languages, week starts, time formats),
which the database schema, the settings schema and the language picking share, and the two cookies that keep the
theme and the language on a device for the pages without a user: `theme-cookie.ts` and `pick-locale.ts`, which also
picks a visitor's language from the cookie and the browser's `Accept-Language`.

Imports only from `src/lib`.
