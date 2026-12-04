# account

Sign-in screens, the privacy policy, passkeys, settings and personal MCP tokens; authenticates MCP requests.

Sign-in: the email code (`EmailForm`, `CodeForm`) and, when the server has Google keys, `GoogleSignIn` above it. Both
go on to the passkey offer on a device that can hold one (`hooks/page-after-sign-in.ts`), else to `next`. Google sends
failures back to `/sign-in?error=…`: a cancel (`SIGN_IN_CANCELLED`) just reloads the page clean, anything else shows
one message under the button.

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
the newest first, `revokeToken` deletes one. `verifyToken` takes what a client sends, finds the token by its hash,
marks it as used now and answers with its owner and scope, or `null` for anything else: a revoked token, a typo, a
string that isn't a token at all (refused without a query).

The AI assistants section shows the MCP server address (`/api/mcp` on the page's own origin), the tokens and the
setup for Claude Code and Cursor (`core/mcp-setup.ts`). The window lives in the layout, so the tokens load only when
the section opens: `useTokens` is a small store that asks `GET /api/tokens` when the first reader mounts and forgets
the list when the last one leaves, and creating or revoking a token reloads it. «New token» shows the raw token once,
with the setup filled in; after that only the name and the first 12 characters are left.

- **Writes:** `user_settings` (updates; `src/server` creates the row), `api_token`, `mcp_rate_limit`.
  Better Auth writes its own tables.
- **Depends on:** no other module.
