# account

Sign-in screens, the privacy policy, passkeys, settings, personal MCP tokens and the page that connects an assistant;
authenticates MCP requests.

Sign-in: the email code (`EmailForm`, `CodeForm`) and, when the server has Google keys, `GoogleSignIn` above it. Both
go on to the passkey offer on a device that can hold one (`hooks/page-after-sign-in.ts`), else to `next`. Google sends
failures back to `/sign-in?error=…`: a cancel (`SIGN_IN_CANCELLED`) just reloads the page clean, anything else shows
one message under the button.

Sending a code: the three forms that ask for one (`EmailForm`, `CodeForm`, `ConfirmWithCode` in Settings) go through
`useSendCode`. When the server has Turnstile keys, it solves the captcha first; its site key comes from
`CaptchaProvider` in the root layout. Cloudflare is contacted only then, so signing in with Google or a passkey never
touches it, and `CaptchaSlot` takes no room until Turnstile wants a click. Without an answer the code isn't asked for.

Privacy: `PrivacyPolicy` is the text of the public `/privacy` page, linked under the sign-in form. Who runs Kotsu, the
contact address and the date it was last updated are constants at the top of the file, the text is in the messages.

Settings: `updateSettings` changes the theme, language, end of day, start of the week and time format of the signed-in
user, and its action also keeps the theme and the language in cookies for the pages without a user. On those pages
`VisitorLanguageMenu` (sign-in and the code page) writes only the language cookie through `pickVisitorLocaleAction`,
which a new account then starts with; `AccountLanguageMenu` is the same menu for a signed-in page outside the app shell
(the passkey offer, onboarding). Both sit in the top corner of `CenteredScreen`. The menu under the name picks the
theme and the language; the ⌘K palette's `ToggleThemeCommand` flips the theme. The theme shows at once and stays even
when saving fails: offline it is saved once the browser is back online, and a refusal from the
server shows a toast. The language can't change offline, as its messages come from the server, so its pick stays as it
was and a toast says why. Storybook swaps the actions for `__mocks__/actions.ts`.

The Settings window has sections (`SETTINGS_SECTIONS` in `core/settings-sections.ts`): Account (the name, saved through
Better Auth's `updateUser`), Appearance (the five settings above), Sign-in & passkeys, AI assistants (MCP) and Storage. Storage shows what
the shelves module counts, so the window and the section page take it ready-made from the app (`storage`, a React
node: `StorageUsage` from `shelves`) and account stays free of other modules; `settingsDialogLink` gives a link that
opens a section over a page, as the doc's «Storage full» banner does. On a wide screen `SettingsDialog`, mounted by the
shell, opens over the current page from `?settings=<section>`: ⌘, / Ctrl+, , the menu's Settings item and the palette's
`OpenSettingsCommand` add it with `history.pushState` (no server request), switching sections replaces it, and closing
steps back, or drops the parameter when the page was loaded with it. `/settings` (`SettingsList`, behind the avatar on a
phone) and `/settings/[section]` (`SettingsSectionPage`) are plain pages.

Onboarding: `api.ts` gives other modules `markOnboarded`, which saves the time zone and the time of onboarding once
and answers whether this call did it.

MCP tokens: `createToken` gives the raw token once (`kotsu_` and 43 base62 characters, 256 random bits) and keeps
only its SHA-256 hash, so a leaked database lets no one in, and its first 12 characters to tell tokens apart. A token
can read, or read and write; a person holds up to 20 (`LIMIT` after that), and they don't expire. `listTokens` lists
the newest first, `renameToken` changes the name, `regenerateToken` swaps the secret for a new one shown once (same
name and access; the old one stops working at once, and «last used» starts over), `revokeToken` deletes one. Access
can't change on a live token. `recordTokenUse` takes what a client sends and, in one statement, finds the token by its
hash, marks it as used now and counts the request in its owner's minute (`mcp_rate_limit`, one counter per person
whatever the token); it answers with the owner, the scope and the requests this minute, or `null` for anything else: a
revoked token, a typo, a string that isn't a token at all (refused without a query).

Connecting an assistant (OAuth, [ADR 0006](../../../docs/adr/0006-oauth-for-assistants-with-tokens-in-the-database.md)):
`/connect` shows `ConnectAssistant`: who asks, what it can and can't do (`AccessSummary`) and the host the answer goes back
to. The quiet link under the buttons only switches between reading and adding, Allow sends the pick; an app that asked
only to read gets no link. `ConnectScene` draws the pick: the bee carries a card from the assistant, or flies the other
way with nothing. The logo comes from the app's `client_id`, never from the name it gives itself. An app on this computer
(`localhost`, as Claude Code) gets an amber warning, since any program can listen there.
The page comes up every time, and connecting again also changes the access.
`loadConnectRequest` reads the signed link, `answerConnectRequestAction` answers it and goes back to the assistant; a link
that was changed or is older than ten minutes shows «This link doesn't work any more». `recordConnectionUse` is
`recordTokenUse` for the tokens given out there (`kotsu_at_…`): alive, not taken back and meant for this server's address.
Both count the request through `countRequest`.

Connected apps: one row per app (`oauth_consent`, the person's latest answer), however many computers it runs on.
`recordConnectionUse` gives a call the access of that answer, whatever its token was given out with, and marks the app as
used now; without the answer the token opens nothing. `listConnectedApps` lists the apps that still have a live token,
`changeAppAccess` changes the answer, which counts from the next call, `disconnectApp` deletes the answer and the app's
tokens. Connecting an app that has no live connection starts clean
(`src/server/auth/forget-ended-connection.ts`): a token given out in the moment of Disconnect doesn't come back to life.

MCP access: the `mcp.ts` door gives the `/api/mcp` route `mcpAccess`, which reads the `Authorization: Bearer` header
and answers `unauthenticated` (no token, or one neither of them knows), `rate_limited` from the 61st request
of a minute with the seconds until the next one, or `allowed` with the owner's `Ctx` and the token's scope. Every
request counts, connecting and listing tools too.

The AI assistants section shows the MCP server address (`/api/mcp` on the page's own origin), the connected apps (nothing
until there is one; the access in a row opens a menu that changes it, `AppAccess`), the tokens and the setup of each assistant (`core/mcp-setup.ts`): steps for Claude and ChatGPT, two
commands that end in a sign-in for Claude Code, a command or a file with a token for the rest. The window lives in the
layout, so the lists load only when the section opens: `useConnectedApps` and `useTokens` are stores made by
`createListStore`, which asks its route (`GET /api/connected-apps`, `GET /api/tokens`) when the first reader mounts,
again when the person comes back to the tab, and forgets the list when the last reader leaves; a change reloads it. A new access is put into the list first, so
the row is right even when the reload fails. «New
token» shows the raw token once, with the setup of the assistants that take a token filled in, under an amber warning that it won't be seen again; after that only the name and the first
12 characters are left. A row shows a tile for the access (a violet pencil for read and write, a grey eye for read only), the name (cut with
an ellipsis when long, whole on hover) with the six random characters of the prefix next to it (`tokenTag`: `kotsu_` is
the same for all), and below them when the token was last used (a green dot for the last week, grey for older, a ring
for never, `core/token-activity.ts`) and the access in words, on one line where there is room; its ⋯ menu starts with when it was made and renames, regenerates (a confirmation, then the new token as after creating one) or revokes it. A copy
button says Copied (or Couldn't copy) on itself for two seconds instead of a toast; in a narrow field (a phone) it is an icon only. While the tokens or the passkeys
load, two skeleton rows stand in for them (`ListSkeleton`).

- **Writes:** `user_settings` (updates; `src/server` creates the row), `api_token`, `mcp_rate_limit`; in Better Auth's
  OAuth tables it marks an app as used, changes its access and deletes a disconnected one. Better Auth writes the rest of its tables.
- **Depends on:** no other module.
