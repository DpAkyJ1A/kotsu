import { card, doc } from '../markdown';

export const TECHNICAL_QUESTIONS = doc(
  'Common questions from full-stack interviews, with short answers to say in your own words. Add the ones you get asked.',
  '## JavaScript',
  card(
    'What is a closure?',
    'A function together with the variables of the scope it was made in. It keeps them alive after that scope has returned: a counter made by `makeCounter()` remembers its count.',
  ),
  card(
    '`let`, `const` and `var`: what is the difference?',
    '`var` is scoped to the function and hoisted as `undefined`. `let` and `const` are scoped to the block and cannot be used before their line. `const` cannot be reassigned, though an object it holds can still change.',
  ),
  card(
    'How does the event loop work?',
    'JavaScript runs one call stack. When it empties, the loop runs every microtask (promise callbacks, `queueMicrotask`), then takes one task (a timer, an event, an I/O callback). The browser may render between tasks.',
  ),
  card(
    'What does this log: `setTimeout(() => console.log(1)); Promise.resolve().then(() => console.log(2)); console.log(3)`?',
    '**3, 2, 1**: the synchronous code first, then the microtask, then the timer.',
  ),
  card(
    '`==` or `===`?',
    "`===` compares without converting types; `==` converts first, so `0 == ''` is true. Use `===`, except `x == null` to catch both `null` and `undefined`.",
  ),
  card(
    'What decides `this` inside a function?',
    'How the function is called: `obj.f()` gives `obj`, a plain call gives `undefined` in strict mode, `new` gives the new object, and `call`, `apply` and `bind` set it. Arrow functions take `this` from where they are written.',
  ),
  card(
    '`Promise.all` or `Promise.allSettled`?',
    '`all` rejects as soon as one promise rejects; `allSettled` waits for every promise and reports each result.',
  ),
  '## TypeScript',
  card(
    '`type` or `interface`?',
    'Both describe the shape of an object. An interface can be reopened and merged; a type alias can also name unions, tuples and mapped types. Pick one for objects and keep to it in a codebase.',
  ),
  card(
    '`unknown` or `any`?',
    '`any` turns type checking off. `unknown` accepts anything but makes you narrow it before use, so it is the safer type for data from outside, such as `JSON.parse`.',
  ),
  card(
    'What is a discriminated union?',
    "A union whose members share a literal field: `{ kind: 'circle'; r: number } | { kind: 'square'; side: number }`. Checking `kind` narrows the type, and a `never` check makes a `switch` cover every case.",
  ),
  '## React',
  card(
    'Why does a list need a `key`?',
    "React matches items between renders by key. A stable key keeps each item's state and DOM; an index as the key mixes them up when items are added, removed or reordered.",
  ),
  card(
    'What does `useEffect` do, and when does its cleanup run?',
    'It keeps a component in sync with something outside React, after render. The cleanup runs before the effect runs again and when the component unmounts.',
  ),
  card(
    '`useMemo`, `useCallback` and `memo`: what are they for?',
    '`useMemo` keeps a computed value and `useCallback` a function between renders while their dependencies stay the same; `memo` skips rendering a component whose props did not change. Reach for them when something is measurably slow, not by default.',
  ),
  card(
    'Controlled or uncontrolled input?',
    'Controlled: the value lives in React state and every keystroke goes through `onChange`. Uncontrolled: the DOM keeps the value, and you read it from a ref or from the form on submit.',
  ),
  card(
    'What makes a component render again?',
    'A change of its own state, its parent rendering again, or a change in a context it reads.',
  ),
  card(
    'What are Server Components?',
    "Components that run only on the server: they can read data directly and send no JavaScript of their own to the browser. The interactive parts are Client Components, marked with `'use client'`.",
  ),
  '## CSS',
  card(
    'How does specificity work?',
    'Inline styles beat IDs, IDs beat classes, attributes and pseudo-classes, and those beat element names. With equal specificity the later rule wins. `!important` and cascade layers are weighed before specificity.',
  ),
  card(
    'Flexbox or Grid?',
    'Flexbox lays things out along one line, a row or a column, and lets the content size them. Grid lays out rows and columns at once, from the container. Grid for the page, flex for a row of things.',
  ),
  card(
    'What is a stacking context?',
    'A group whose layers are ordered together: `z-index` only competes inside the same context. `position` with a `z-index`, `opacity` below 1, `transform` and `isolation: isolate` each create one.',
  ),
  card(
    '`rem`, `em`, `%` and `vw`: relative to what?',
    "`rem` to the root font size, `em` to the element's own font size, `%` to the parent, and `vw` to the width of the viewport (1vw is 1% of it).",
  ),
  card(
    'What is the box model?',
    'Content, then padding, border and margin around it. `box-sizing: border-box` makes the width include padding and border, which is easier to reason about.',
  ),
  '## Browser and web',
  card(
    'What happens after you type an address and press Enter?',
    'DNS lookup, a TCP and TLS connection, the HTTP request and response. Then the browser parses HTML into the DOM and CSS into the CSSOM, runs the scripts, lays the page out, paints and composites it.',
  ),
  card(
    'What is CORS?',
    'A browser rule: a page may read a response from another origin only when that server allows it with `Access-Control-Allow-Origin`. Requests that are not simple send an `OPTIONS` preflight first.',
  ),
  card(
    'Cookies, localStorage or sessionStorage?',
    'Cookies travel to the server with every request and can be `HttpOnly`, `Secure` and `SameSite`. localStorage keeps strings for the site until cleared; sessionStorage only for one tab. A session token belongs in an `HttpOnly` cookie, out of reach of scripts.',
  ),
  card(
    'What are the Core Web Vitals?',
    '**LCP**: when the largest content appears (good under 2.5 s). **INP**: how fast the page answers input (under 200 ms). **CLS**: how much the layout jumps (under 0.1).',
  ),
  card(
    'How do you prevent XSS?',
    'Escape what you render (React does it for text), never put user input into `innerHTML` or `dangerouslySetInnerHTML` without sanitising it, and set a Content Security Policy.',
  ),
  '## HTTP and APIs',
  card(
    '401, 403, 404, 409 and 500: what does each mean?',
    '401: not signed in. 403: signed in but not allowed. 404: not found. 409: conflicts with the current state. 500: the server failed.',
  ),
  card(
    'Which HTTP methods are idempotent?',
    '`GET`, `PUT`, `DELETE`, `HEAD` and `OPTIONS`: doing them twice has the same effect as once. `POST` is not, and `PATCH` is not guaranteed to be.',
  ),
  card(
    'REST or GraphQL?',
    'REST: resources at addresses, the server decides the shape, HTTP caching comes for free. GraphQL: one endpoint where the client asks for exactly the fields it needs; flexible, but caching and expensive queries need care.',
  ),
  '## Node.js',
  card(
    'Why is Node good at I/O and poor at heavy computing?',
    'One JavaScript thread runs an event loop while I/O happens in the background, so thousands of waiting requests are cheap. A long calculation blocks the loop for everyone, so it goes to worker threads or another service.',
  ),
  card(
    '`process.nextTick` or `setImmediate`?',
    '`nextTick` runs right after the current operation, before promise callbacks and any I/O. `setImmediate` runs on the next turn of the loop, after I/O callbacks.',
  ),
  card(
    'What are streams for?',
    'Handling data piece by piece instead of all in memory: reading a large file, piping a request into a response. Backpressure stops a fast producer from flooding a slow consumer.',
  ),
  '## Databases',
  card(
    'What does an index give you, and what does it cost?',
    'The database finds rows without reading the whole table (usually through a B-tree). It costs disk space and slows writes, since every insert and update keeps it up to date.',
  ),
  card(
    'What does ACID stand for?',
    '**Atomicity**: all or nothing. **Consistency**: the rules hold after a transaction. **Isolation**: transactions running together do not see each other half done. **Durability**: committed data survives a crash.',
  ),
  card(
    'What is the N+1 query problem?',
    'Loading a list with one query, then one more query for each item. Fix it with a join, or one `where id in (…)` query for all of them.',
  ),
  card(
    'SQL or NoSQL?',
    'SQL: tables, a schema, joins and transactions, strong for related data. NoSQL (documents, key-value, wide-column): a flexible shape and easy scaling out, with joins and consistency left more to the app.',
  ),
);
