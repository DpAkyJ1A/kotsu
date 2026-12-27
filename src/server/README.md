# server

Server infrastructure that knows nothing about modules: environment variables, the database client and
schema, authentication, the request context (`Ctx`), and the helpers that domain code, Server Actions and MCP
tools are built with: `command()` in `domain.ts` checks a write's input with its Zod schema before it runs and
throws `AppError('VALIDATION')` otherwise, `query()` does the same for a read, and `command.tx()` does the same inside one transaction, which it hands
on in `ctx.db`, so a write that fails undoes the ones before it; `defineAction()` in `actions.ts` turns a domain function into a Server
Action that takes the user from the session, refreshes the page after a write and answers with an `ActionResult`
(`{ ok: true, data }`, or `{ ok: false, error: { code } }` with an `AppError` code; any other failure is logged and
answered as `INTERNAL`). `answer()` in the same file answers the same way without the refresh, for a route handler
(which can't refresh a page) that has to stand in for an action, as the save a closing tab sends with `keepalive` does.
`mcp/` serves MCP: `createMcpRoute({ mcpUrl, authenticate, tools })` asks `authenticate` about each request first (401 with
a `Bearer` challenge that points to `protectedResourceMetadata()`, where an assistant finds who signs people in, 429 with
`Retry-After`) and then answers it with a fresh server holding only the tools the token's
scope allows: a read token doesn't see the write tools at all. Nothing is kept between requests. A JSON-RPC batch (an array body, which the SDK still serves for 2025 clients) is
refused with 400, so a hundred calls can't pass the rate limit as one request (task 2.5). `defineTool()` makes a
tool of a name, a description, a Zod input, `readOnly` (which also gives its MCP annotations) and a domain call with a
`format` for its text; an `AppError` comes back as a tool error with its code and a one-line hint for the assistant
(`mcp/tool-error-text.ts`, task 2.5: `NOT_FOUND: No such shelf, doc or card…`), anything else is logged and answered as
`INTERNAL` (`errorCode()` in `domain.ts`, shared with the actions). The app wires the account's `mcpAccess` and the
modules' tools into the route. Tests call a tool as a client would with `connectAs(ctx, tools, scope?)` (a read token unless told otherwise) and `callTool(client, name,
args)` from `mcp/testing.ts`, which skip the token.
`auth/` is Better Auth: sign-in, passkeys, Google, and the OAuth server that gives assistants their tokens
(`oauth-server.ts`): who may ask (`trusted-clients.ts`), that every request is asked about (`always-ask.ts`), which of the plugin's paths are off, how a token is hashed
(`oauth-token.ts`), and reading and answering a request to connect (`connect-request.ts`). `mcpUrl` in `auth.ts` is the
one address the tokens are for, made from `deployment()`. Tests connect as Claude, Claude Code or ChatGPT with
`connect(auth, client, …)` from `oauth-testing.ts`; the client documents come from `published-clients-testing.ts`, not
from the network.
Sending a sign-in code passes three gates in this order: requests per IP (Better Auth), the captcha (Better Auth's plugin,
on when both Turnstile keys are set, `captcha-keys.ts`) and codes per address (`limit-sign-in-codes.ts`), so a request
without a captcha doesn't use up an address's codes. Better Auth logs an email that failed and still answers with success;
`code-delivery.ts` turns that into `CODE_NOT_SENT`.
`lockUserWrites(ctx)` in `lock-user-writes.ts` takes the user's write lock (`pg_advisory_xact_lock` on their id) until
the transaction ends, so a write that counts the user's rows first (a place at the end of a list, the storage quota)
can't run beside another such write of theirs; it belongs inside `command.tx()`, as the first statement that locks.
`storageQuotaOf()` in `storage-quota.ts` gives a user's storage quota in bytes: their own
(`user_settings.storage_quota_bytes`, for a plan with more room later), else `STORAGE_QUOTA_MB` megabytes of a
million bytes, else `null`, no limit, as on a server of your own.

Server only: every file starts with `import 'server-only'`. Imports only from `src/server` and `src/lib`.
`env.ts` is the only file that reads `process.env`.
