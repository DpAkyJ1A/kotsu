# 0006. OAuth for assistants, with tokens in the database

- Date: 2026-12-26
- Status: Accepted

## Context

ChatGPT connects to an MCP server only through OAuth, and in Claude it is the way to connect without copying a token.
Kotsu already signs people in with Better Auth and checks personal MCP tokens with one database statement, which also
counts the request in the person's minute.

Options considered:

- **Better Auth's `mcp()` plugin with JWT access tokens**: the documented set-up. It needs the JWT plugin and a table of
  signing keys, a token that was taken back still works until it expires, and its route wrapper doesn't support a base
  URL that depends on the host, which previews need. The rate limit would still ask the database on every call.
- **Better Auth's `oauthProvider()` without JWT**: access tokens are random strings kept as hashes.
- **A hosted identity provider**: a second home for users, and one more thing to set up on a server of your own.

How a client introduces itself is a second choice. With dynamic registration anyone on the internet can add rows to the
database. With a Client ID Metadata Document the client's id is the address of a document it publishes, but a document
can call itself "Claude" wherever it is published.

## Decision

- `oauthProvider()` with `disableJwtPlugin`, and `cimd()` for client documents. No dynamic registration.
- Only documents under `https://claude.ai/oauth/` and `https://chatgpt.com/oauth/` are accepted
  (`src/server/auth/trusted-clients.ts`). Other assistants use a personal token.
- The plugin's paths that no assistant needs are switched off: one of them lets any signed-in user register a client,
  which would go around the list.
- Every request to connect is asked about, also from an app that was connected before (`src/server/auth/always-ask.ts`).
  The plugin would answer a second request on its own, and Claude Code's answer goes to a port of the person's computer,
  so any program there could use its public client id and get a token without a click.
- An access token lives an hour and is bound to the address of `/api/mcp`; a refresh token lives 30 days and changes with
  every use.

## Consequences

- Access belongs to the app, not to a token: a call gets what the person's latest answer allows, whatever scopes its token
  was given out with. The answer comes from the page that connects the app or from Settings, and counts at once, with
  more access as well as with less, for every token of the app, also Claude Code's on another computer, which has the same
  client id. Without an answer (after Disconnect) no token works.
- The scopes an app is told with its token can differ from what it may do now. A person can also let an app write that
  asked only to read; the two accepted publishers ask for both.
- One check for both kinds of token, one limit of 60 requests a minute per person, and a token taken back stops at once.
- Another assistant with OAuth takes a line in the list and a release.
- The address is fixed per deployment (`APP_URL`, the production domain, a preview's branch URL, `localhost:5687`), so a
  local server on another port can't be connected through OAuth.
- An upgrade of the plugin can open a new path; a test lists the open ones and fails.
