# onboarding

The first-run template picker and the templates.

A new account has no `onboarded_at` in its settings, so the app layout sends every page to `/onboarding?next=…` (the
page it asked for, left out for the home page). `TemplatePicker` shows four radio cards, Learn a language, Study a
course, Job search & growth and Start blank, each with the shelves it makes, and Continue. `completeOnboarding` takes
the template and the browser's time zone (one the server doesn't know becomes UTC) and, in one transaction, marks the
account onboarded through `account` and makes the template's shelves through `shelves`, in the colour each shelf's turn
gets, so the preview's dots match for a new account. A second call, from another tab say, changes nothing. The action
renders the page again, and the page sends an onboarded account on to `next`, as it does when one opens `/onboarding`.

The templates are data, one folder per template in `core/templates/` (`language/`, `course/`, `job-search/`), each
with a function that builds the template in the user's interface language, and `templatesIn(locale)` puts them
together. A template is shelves, and on each shelf docs written as Markdown (`card()` in `core/templates/markdown.ts`
writes a card as `<details>`); `completeOnboarding` makes each doc on its shelf through `createDocFromMarkdown` from
`docs`, the path MCP will take too, so its cards start `new` and Practice has sets from the first minute. Learn a
language is Spanish in both languages: the question is the Spanish, the answer its meaning in the interface language,
written once as `[spanish, english, russian]` and turned into a doc by `translationDoc`. The interview questions of Job
search & growth are English in both languages, only their titles change; Study a course is a lecture on Perlin noise.
Each tile of the picker shows the template's shelves and how many docs and cards it brings: the page asks
`loadTemplatePreviews`, which counts the cards of the Markdown on the server (`cardCountOf` from `docs`), so the
templates' text never ships to the browser. The schedule (stage 2) and the sheet (stage 5) come later.

- **Writes:** nothing itself; it creates a template's content through the other modules' `api.ts`.
- **Depends on:** `account`, `shelves`, `cards`, `docs`, `sheets`, `calendar`, `practice`.
