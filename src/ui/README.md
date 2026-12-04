# ui

The design system: shadcn/ui components restyled with Kotsu's tokens, icons, the font and the theme. No product
words or rules: a component that knows about shelves or cards belongs to a module.

Components are built on Radix primitives (`radix-ui`), toasts on Sonner, the command palette's list on cmdk, with
variants through `cva` and classes merged by `cn`. A compound component (Select, Dialog, DropdownMenu) exports its
parts from one file, as shadcn/ui does; Drawer and the command palette are a Dialog with their own content, so they
take Dialog's other parts. DropdownMenu has two rows that pick without closing the menu: segmented buttons (the
theme) and round colour swatches with a check on the picked one.

The app's frame lives here too: the sidebar (`sidebar.tsx`: open or closed by its button or ⌘\ / Ctrl+\, the choice kept
in the `sidebar` cookie from `sidebar-cookie.ts`, which the layout reads for the first paint; closed, it slides in from
the left edge under the pointer), the page header with the button that opens it again, and the tab bar (`tab-bar.tsx`)
that takes the sidebar's place below the `md` breakpoint; its current tab follows the section the page is in, and a
doc's page counts as Shelves, where the doc lives (`current-tab.ts`). Toasts rise above the tab bar through
`--tab-bar-inset` from `theme.css`, its height plus the bottom safe area, `0px` on wide screens. A sticky bar takes
`border-b-on-scroll` from `theme.css`: its bottom edge shows only once the page scrolls under it (a scroll timeline over
the first pixel), and takes its pixel from the start, so the bar's height never changes; a browser without scroll
timelines runs the animation in no time and shows the edge all along. The ⌘K palette (`command-palette.tsx`) is part of
the frame too: its search field sits in the sidebar, ⌘K / Ctrl+K toggles it from anywhere, and the layout fills it with
items that close it as they run (`CommandPaletteLink` goes to a page). A page adds its own while it is open with
`usePageCommands` (the doc page's Copy link), through `PageCommandsProvider` around the layout (`page-commands.tsx`). `apply-theme.ts` shows a picked theme on the page
at once, without the colours drifting through their transitions, and tells which theme is on the page (`useAppliedTheme`
follows `data-theme` on `<html>`). What counts as a shortcut press and whether to show ⌘ or Ctrl lives in `shortcut.ts`,
and `shortcutKeys` writes a binding for the platform (`Mod-Alt-2` is ⌘⌥2 on Apple devices, Ctrl Alt 2 elsewhere);
`useShortcut` binds one to the document. `RefreshOnReturn` asks the server for the page again (`router.refresh()`) when
the tab comes back into view or the window takes the focus back (a window beside another one never hides), at most
once every 10 s, so what an assistant made through MCP meanwhile shows without a reload. `RadioCards` picks one value
out of a few shown as pictures (the theme previews in Settings, the templates at onboarding); a picker that needs
another picture size sets it on `data-slot="radio-card-picture"`. `useActionMutation` wraps a Server Action for a
component: it runs it, when it fails shows the error code's message (`errors.*`) in a toast, and answers whether it
went through. `useMediaQuery` follows a
CSS media query (false on the server); the queries the modules share sit beside it (`WIDE_SCREEN` from `md` up,
`TOUCH_SCREEN`, `REDUCED_MOTION`). `Toolbar` is Radix's toolbar: one Tab stop, and the arrows, Home and End move
along its buttons and pass the disabled ones by; `ToolbarSeparator` splits them into groups, and `ToolbarButton` is a
small icon button (28 px) that turns violet while its `aria-pressed` is true. `SwatchGroup` is a row of `Swatch`es, one
of them picked (Radix's toggle group, one value): the arrows, Home and End move the focus without picking, Enter or a
click picks, a screen reader hears "Red, radio button, checked"; a swatch draws only the ring of the picked one and its
own focus outline, and its look comes from what it holds.

`Skeleton` is a grey block that pulses (still with reduced motion) where content is still loading; a list draws
rows of them in the shape of its own rows.

`WorkInProgress` holds the place of a section that is still being built: a meadow where the bee (`KotsuBee`) works,
then a title, a sentence and the list of what the section will hold, all passed in by the page. The scene is one SVG
moved by CSS alone (`work-in-progress.css`, imported from `globals.css`): in a 10 s loop the bee sits on each of the
three flowers for 1.4 s and hops on to the next, a flower nods when it lands and sheds pollen when it leaves, and
from the last flower the bee loops back high to the first. Its coordinates are the scene's own SVG units: the bee is
70 units and sits at (flower x − 36, flower top − 74). The flowers share one nod and one pollen loop, started 3 s apart.
The bee's wings are the `data-slot="bee-wings"` group of `KotsuBee`. Every animation is `motion-safe:`, so with reduced
motion the scene keeps its still pose from the SVG's own `transform` attributes: the bee on the middle flower.

Every component has a `*.stories.tsx` next to it; `pnpm storybook` shows them, with the tokens and icons
under Foundations. Its behaviour (keyboard, focus, disabled) is tested in the stories' `play` functions.

Imports only from `src/ui` and `src/lib`.
