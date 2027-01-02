# Changelog

## 0.1.0 (unreleased)

The first release. macOS on Apple silicon, and apps built and packaged for Linux; Windows early; Blood 0.0.30.

- **Packages**: `router`, `async`, `form`, `hotkeys`, `testing`, `devtools`, `native`, `updater`, `marrow`, each fetched by itself. `prim` and what it stands on come with the components.
- **Loading**: `async` keeps what an app loads in one cache, answers it on threads beside the window, and works with no window too:
  [how](https://marrowkit.com/packages/async).
- **Devtools**: a window beside your app while you work on it. It names each element, its line in your code and what is likely wrong with it, times the
  frames, says which shortcuts work, and has a page for `router`, `async`, `form` and anything of your own. An app you build for people has nothing of it:
  [how](https://marrowkit.com/packages/devtools).
- **The kit**: the components at https://marrowkit.com/components, unstyled: behaviour and a plain look that is yours to change.
- **Shipping**: `./marrow build` makes a signed, notarized app, its zip, its disk image and the feed it updates from;
  `marrow release` has it signed for other people, who get it once you release it, and `marrow ci` writes the file that has GitHub do both.
- **Where updates come from** is one field of `marrow.json`: `"updates": { "marrowkit" | "github" | "url": … }`. With `github`, a release is a draft there, its files named as GitHub keeps them:
  [how](docs/MARROW.md#where-updates-come-from).
- **macOS 14**: an app may ask for 14.4 or newer (`minMacos`). Without a word it is 15. Not yet tried on a Mac with macOS 14.
- **Linux**: `marrow` makes an AppImage and a .deb, signed with a key of the app's own, which the first release makes, and `updater` takes an AppImage by it:
  [Shipping](docs/SHIPPING.md#linux).
- **Windows, early**: an app runs, is packed as an installer and a zip, and updates itself on Windows 10 22H2 and 11, x86-64. A certificate is optional:
  [what works, what was proved and what a person sees without one](docs/SHIPPING.md#windows). `marrow pack` leaves it for another to sign, and `marrow ci` writes its job.
- **Names for screen readers**: every control of the kit has its words as a name and not only as a value, so Windows says them. A loop of your own calls
  `prim.names(mut v)` last in `draw`; the kit's `run` does.
- **macOS from Linux**: `marrow build --for macos` makes, signs, notarizes and packages the macOS app there, with parts made once on a Mac and
  nothing of Apple's: [how](docs/MAC-ON-LINUX.md).
- **Built here, signed elsewhere**: `marrow pack` leaves an app unsigned with a plan of its signing, and `marrow-seal` signs it on Linux where nothing of
  the project runs: [how](docs/SHIPPING.md#built-here-signed-elsewhere). `marrow doctor --fix` installs what a Debian or Ubuntu machine lacks.
- **marrow's commands**: `marrow new` begins an app anywhere, from [a template](https://marrowkit.com/templates) of one short file, and `marrow new .` gives marrow to one that exists; `marrow add` copies
  components with what they need into any Blood app with a window, with nothing to set up first and while the app does not compile, and names Blood's own command for a library; `marrow <command> --help` says a command's flags; `./marrow build` makes the whole (the app, its zip, its disk image, the checksums and the
  feed); `./marrow build --app` the application alone. `release`, `rollback`, `status` and `ci` are the same words wherever updates come from.
  `build` signs and notarizes by itself with the Developer ID of the keychain, or with the `APPLE_*` variables, else for this Mac alone.
- **Updates**: a look that reaches nobody is tried again after 5, 15 and 30 minutes, and the six hours between looks count
  the time a computer slept. `Updates.open`, `check`, `tick` and `wait_ms` now need `std.sys.Clock` beside what they needed.
- **The system around an app**: `native` has windows kept where they were, the menu bar, context menus, the tray, notifications, the
  Dock's badge, secrets, files, links, start at login, shortcuts from anywhere and facts about the system, on a Mac and on Linux:
  [how](https://marrowkit.com/system). An app draws its own title bar on both, with the kit's `title_bar`. It now needs `.Fs`, `.Net`, `.Clock`, `.Random` and C beside what it needed: the command that `marrow add native` prints has them.
- **Context menus of a Mac's own**: `context_menu_system(mut turn, mut a.system)` in `run_each`'s `each` has the Mac open the context menu, which may
  be larger than the window, with the rows and the answers of the kit's own. Elsewhere, and in tests, the kit draws it.
  `kit/context.blood` names `native` now, so an app that copies it needs that package too.
- **Questions**: `ask_card_of` asks one question after another and keeps the page, the answers and the way back itself; `r.asked(key)` gives all
  the answers once, after the last. `ask_card` stays for an app that keeps them.
- **Forms**: `form` says when each error of a form shows, and how its submit stands, with a slow check, a server's refusal and lists that grow:
  [how](https://marrowkit.com/packages/form).
- **`marrow.json`** says what an app is, and an editor helps to write it by [its schema](https://marrowkit.com/marrow#every-field). `./marrow … --json` names each mistake with its field, line and code.
- **Shortcuts**: `hotkeys` has one table of what an app does from the keyboard, sequences, and the person's own keys, and a shortcut is the same key on every
  layout, with nothing to write: [how](https://marrowkit.com/packages/hotkeys). `shortcut_field` of the kit is where a person changes one.
- **Examples**: `tasks`, a whole app to read, `panes`, tabs and splits, and `system`, a button for everything `native` does.

### If you fetched it before 2 January 2027: fewer names

What no page, example or app called is gone. The names marked * are still there for your own copy of the kit, but are no longer promised.

| Library | Was | Is |
|---|---|---|
| `testing` | `p.back_tab()` | `p.chord(.Tab, ui.Mods { shift: true })` |
| `testing` | `testing.contrast(a, b)` | `ui.tokens.contrast_ratio(a, b)`, Blood's own |
| `prim` | `Calendar.on_day(day)` | `Calendar { day, today: day }` |
| `prim` | `r.open_menu(name, from)` | nothing: a menu opens from its own trigger |
| `kit` | `listbox_item_of(mut v, key, name, r, t)` | `listbox_item(mut v, key, r, t) { mut v => body_text(mut v, "words", name, t) }` |
| `kit` | `title_text(mut v, key, text, t)` | `v.text` in a style of your own, then `v.describe_heading()` |
| `kit` | `tab_rename(…)` | keep your copy of it, or draw `title_field` in the tab's place |
| `kit` | `combobox_field`, `command_field`, `date_picker_field`, `moment_field`, `sidebar_edge`, `sidebar_side`, `sidebar_main`, `sidebar_scroll`, `sidebar_row` * | `r.part(key, part)` |
| `kit` | `avatar_initials`, `hue_of`, `modal_over`, `markdown_held`, `drop_bar` * | nothing: the components call them |

And options that no page, example or app set:

| Component | Was | Is |
|---|---|---|
| `checkbox`, `switch`, `radio_group`, `segmented`, `toggle`, `slider`, `slider_range`, the select, a menu's checks and radios | `read_only:` | `live: false`, or a `value:` that the app does not change. What holds text keeps it |
| `time_input` | `least:`, `most:` | `refused:`, when the app finds the time too early or too late |
| `accordion` | `firm:` | `r.refuse()` when `r.changed<Vec<str>>(key)` is empty |
| `toggle_group` | `one:`, `firm:` | `segmented` for always one, else `r.refuse()` |
| `toggle_group`, `dialog_close` | `size:` | give it `t.sized(.Sm)` in place of `t` |
| `toolbar`, `button_group` | `gap:` | nothing: 2 points in a toolbar, which had 4 once it was given a size, and 4 in a group |
| `meter` | `least:` | take it from the value and from `most:` |
| `sidebar` | `start:` | `value:`, or `r.set(key, false)` |
| `icon` | `turn:` | nothing: it turned the kit's own marks alone |
| `ask_card_of` | `fade:` | nothing; `ask_card` has it |
| `suspense` | `since:` | nothing: bars stay their least time from when the data was asked for |
| `run` | `idle_ms:` | nothing: it was and is a minute |
| rows of a menu, a select, a combobox and a command menu, `prim.Entry`, `prim.Find` | `h:` | nothing: a row is one line, and a searched one has `detail:` for more words |
| `trigger_menu_content` | `w:` | nothing: 220 points |

What is MarrowKit's own, and no app has to choose, is out of an app's way:

| Was | Is | Edit |
|---|---|---|
| the package `chrome`, which came with the components | a part of `prim` | in `package.blood` take out the line of `chrome`, and give that of `prim` `allow_callbacks: ["prim_look_changed"]`; then copy `kit/run.blood` anew with `marrow add context --force`, or write `prim.System`, `prim.Watch` and `prim.Frame` for `chrome.Shell`, `chrome.Watch` and `chrome.Frame` in it |
| the package `snap`, which draws the pictures of MarrowKit's site | a tool of this repository | take its line out of `package.blood`; to read a window in a test there is `testing` |
| `testing.assert_parity`, `run`, `scenarios`, `Scenario`, `Specimen`, `Bench`, `Pattern` | a test of this repository's own components | `p.assert_model(testing.Model {})` holds a window of yours to the same keyboard and pointer |
| `edit` in the manifest of an app with components | nothing names it there | take its line out of `package.blood`, unless your code calls `edit.Editor` |

`marrow` reads a Mac's program by itself: `otool`, `vtool` and `lipo` are no longer asked for.

### If you fetched it before 31 December 2026: one order

Every component takes its parameters in one order now: the view, the key, the name, what else it shows, its size, its messages, the root, the
theme, the options, the block. The compiler finds most of these; it cannot find the ones marked *, where two strings changed places.

| Was | Is |
|---|---|
| `virtual_list(mut v, key, box, r, n, w, t)` | `virtual_list(mut v, key, n, box, w, r, t)` |
| `list(mut v, key, label, t)` | `list(mut v, key, name)` |
| `list_row(mut v, i, row, msg, w, t)` | `list_row(mut v, i, row, w, msg, t)` |
| `aside_row(mut v, i, row, msg, aside, aside_name, w, t)` | `aside_row(mut v, i, row, w, msg, aside, aside_name, t)` |
| `toggle_row(mut v, i, row, msg, toggle, symbol, toggle_name, on, aside, aside_name, w, t)` | `toggle_row(mut v, i, row, w, msg, toggle, symbol, toggle_name, on, aside, aside_name, t)` |
| `scheme_of(mut v, w, r, t)` | `scheme_of(mut v, key, w, r, t)` |
| `sidebar(mut v, key, name, w, h, r, t, side, main, options)` | `sidebar(mut v, key, name, w, h, r, t, side, options) { main }` |
| `sidebar_button(mut v, key, of, name, w, r, t)` | `sidebar_button(mut v, key, name, of, w, r, t)` * |
| `sidebar_bar(mut v, of, name, title, w, r, t)` | `sidebar_bar(mut v, key, title, of, name, w, r, t)` |
| `title_bar(mut v, key, title, sends, h, t, body, options)` | `title_bar(mut v, key, title, h, sends, t, options) { body }` |
| `ask_card(mut v, key, ask, w, t, pick, fade: true)` | `ask_card(mut v, key, ask, w, t, fade: true) { pick }` |
| `dock(mut v, key, r, tiles, at, t, wrap, title)` | `dock(mut v, key, tiles, at, r, t, wrap, title)` |
| `dock_lines(mut v, r, tiles, at, t)` | `dock_lines(mut v, tiles, at, r, t)` |
| `dock_over(mut v, r, tiles, head, said, t, wrap)` | `dock_over(mut v, tiles, said, head, r, t, wrap)` |
| `file_chip(mut v, key, thumb, glyph, name, detail, w, …)` | `file_chip(mut v, key, name, detail, thumb, glyph, w, …)` |
| `file_card(mut v, key, thumb, glyph, name, detail, w, h, …)` | `file_card(mut v, key, name, detail, thumb, glyph, w, h, …)` |
| `float_button(mut v, key, symbol, label, side, glyph, msg, t)` | `float_button(mut v, key, label, symbol, side, glyph, msg, t)` * |
| `notice_bar(mut v, key, symbol, tone, text, room, open, name, opened, t)` | `notice_bar(mut v, key, name, text, symbol, tone, room, opened, open, t)` |
| `tab_rename(mut v, key, tab, w, label, value, close, keep, cancel, t, send)` | `tab_rename(mut v, key, label, tab, value, w, close, keep, cancel, t, send)` |
| `sheet_head(mut v, key, head, widths, right, sort, on, t)` | `sheet_head(mut v, key, head, widths, right, sort, t, on)` |
| `image_viewer(mut v, key, state, vw, vh, lead, on, t)` | `image_viewer(mut v, key, state, vw, vh, lead, t, on)` |

What the root's last message did is asked without the message, which most of these ignored. Ask in its arm of `update`, `Msg.Kit { .. } =>`: once a
message of the app's own comes, the answer is none.

| Was | Is |
|---|---|
| `r.took(e, key)`, `took_context(e)`, `took_aside(e, key)`, `typed_in(e, key)`, `sorted(e, key)` | `r.took(key)`, `took_context()`, `took_aside(key)`, `typed_in(key)`, `sorted(key)` |
| `r.changed<T>(e, key)`, `settled<T>(e, key)`, `answer(e, key)`, `left(e, key)`, `acted(e, key)` | `r.changed<T>(key)`, `settled<T>(key)`, `answer(key)`, `left(key)`, `acted(key)` |
| the button's `State` | `ButtonState`: `State` is free for an app's own |

### If you fetched it before 31 December 2026: light and dark

- **`run` follows the system**: light or dark from the first frame, and the other as soon as the person changes it. An app was dark unless it said
  otherwise. When the system increases contrast, borders and quiet words get stronger.
- **`RunOpts.light`, `dark` and `scheme`** take the place of `RunOpts.theme`, and `turn.light`, `turn.dark` and `turn.scheme` that of `turn.theme`. One
  look whatever the system is: `scheme: .Dark`.
- **`scheme_of`** is the setting: System, Light, Dark. `run` hears it; to keep it, save `turn.scheme`.
- **`theme_faults`** comes with the kit now, for a test of your own themes.
- **A page on a Mac begins below the title bar.** It lay under the window's three buttons. For a page that is a `sidebar`, `RunOpts { to_top: true }` lets its
  paper go up behind them, with `sidebar_bar` in line with them; what fills the sidebar is then `h - t.now.top` high.
  With `native`'s title bar hidden or bare, give `run` `own_bar: true` on a Mac too.
- **An outline** (a button, a badge, a segmented track) has the border of a field. The dot of a list in `markdown` is larger.

### If you fetched it before 31 December 2026: polish

- **The theme is neutral.** `Theme.light()` and `Theme.dark()` have no blue: the main button is ink on paper, as shadcn/ui's default,
  and the radius is 8. A look with a colour is a `Theme` of your own: `examples/everything/looks.blood` has a Mac's, with the system's accent.
- **Motion.** `POP`, `RISE` and `opens` are gone: a menu, a select, a combobox, a popover, a date picker and a hover card are there on their
  first frame. `comes(soft, s)` is the short fade of a dialog and a tooltip. `STACK` is the toasts' spring. `panel` takes no `rise`.
- **Toasts** move as Sonner's: one comes up from the edge, those before slip behind it, they spread under the pointer, one that goes is
  drawn going, and a drag to the side dismisses. `RootMsg.ToastSwipe` is new; nothing to call.
- **A wrong value** has the danger colour for its border and a soft ring of it outside, on buttons and every field.
- **The scroll bar** is one of ours on every system, thin and with no track, and shows only for the view under the pointer.
- **Icons.** `xmark.circle.fill` is gone: a field clears with `xmark`, and a failed toast has the triangle.
- A date or time field is as wide as its parts. A button that cannot be pressed fades as a whole.
- **For the first screens of an app**: `sidebar_bar` is the bar over the page beside a sidebar, with its button and the page's name;
  `switch_of(w:)` puts the words at the start and the switch at the end of a row; `textarea(bare: true)` is an editor's text, with no
  box; `list_item(end: true)` is as wide as its words at the side where lines end, as one's own message is. A table's words are in the face of
  words, and only figures in the digits'. The sidebar's button no longer looks pressed while the sidebar shows.

### If you fetched it before 31 December 2026: the look is yours

The kit is unstyled: every component keeps what it does and takes its look from one `Theme`, which starts plain and near the
system's own. Nothing of a pixel look, a brand or a font comes with it any more.

- **The theme** is ten colours, a radius and the faces. What follows from them is worked out by functions beside it.
- **Fonts**: none are copied into an app. Text is set in the system's; an app's own go into `RunOpts.fonts`, each in a slot its theme names.
- **Icons** all go through the one function `icon`, in a file of its own: the marks of the components are lines (Hugeicons' free set), any
  other name is the system's symbol.
- **Scrolling**: what scrolls has a scrollbar of the system's kind: there while it moves, wider under the pointer, to drag and to press.
  `scroll_area(…, ends: true)` keeps to its end, as a chat does; a `textarea` takes a height `h`, and `sidebar_page` keeps what was set in a page not shown.
  `Turn.bars` and `Turn.still` take what `native` knows of the person's settings.
- **`run`** takes `RunOpts.theme` (`light` is gone), and `turn.theme` changes it while the app runs.

- **Fewer names to learn**: what an app calls is `pub` and documented, about a third of what it was. The rest can still be named, as an
  app with a loop of its own does (`prim.Popup`, `prim.layers`, the kit's `_with` forms), but is not promised. `edit` is inner.
- **The documents** moved: each README is short, and what it held is in `docs/`.

| Old | New |
|---|---|
| `t.body`, `t.surface`, `t.input` | `t.paper`, `t.paper`, `t.surface` |
| `t.fg`, `t.hairline`, `t.destructive` | `t.ink`, `t.line`, `t.danger` |
| `t.button`, `t.button_fg` | `t.accent`, `t.accent_ink` |
| `t.accent`, `t.selected`, `t.grain` | `t.hovered()`, `t.chosen()`, `t.chosen()` |
| `t.hairline_hover`, `t.faint`, `t.dim`, `t.primary` | `t.line_hovered()`, `t.faint()`, `t.dim()`, `t.caret()` |
| `t.selection`, `t.found` | `t.selected()`, `t.selection` |
| `t.still`, `t.at` | `t.now.still`, `t.now.at` |
| `SANS`, `SANS_MEDIUM`, `SANS_SEMIBOLD`, `SANS_TABULAR`, `MONO`, `OWN` | `t.faces.text`, `.strong`, `.bold`, `.digits`, `.mono`; a slot of yours |
| `ink(v, size, face, color)`, `level(font)` | `text_style(v, t, size, face, color)`, `text_level(t, font)` |
| `mark_glyph`, `bitmap`, `pixel_mark`, `morph` | `icon(v, key, symbol, color)` |
| `faded_scroll` | `scroll_area`, which has a scrollbar of the system's kind and takes the root and the theme |
| `prim.scroller(v, key, s, thumb, radius, wrap)` | `prim.scroller(v, key, list, s, thumb, radius)`, which sends `RootMsg.Scroll` |
| components for any `Msg` | those that scroll need `Msg: prim.Rooted`, as `run` does |
| `march` | gone: `progress` below 0 is one whose end is not known |
| `page`, `title` | `scroll_area` with `prim.screen` and a text with `prim.heading`, as `examples/tasks` does |
| `separator`, `alert`, `chip`, `tile` | gone: `rule`; a `notice` or your own box; `button` or `badge`; `segments` or `radio_group` |
| `kbd` | gone: the option `keys` of a row and of a menu's entry |
| a `paper` argument of `card`, `avatar`, `popover`, `menu_with` and others | gone |
| `let id = r.toast(.Success, "Saved", "…")`, `r.untoast(id)` | `r.toast("Saved", kind: .Success, detail: "…")`, with `action:` and `key:`; `r.untoast("key")` |
| `tooltip(v, text)` | the same, with `arrow:` |
| `collapsible(…, w, t, …)`, `accordion(…, w, t, …)` | the same with the root before the theme: they open by their height |
| `divider` beside a box of your own | the same, or `pane(v, key, a.width, room, axis, t) { … }`, which moves with it |
| files `tile.blood`, `pixel.blood` | `segments.blood`; `icon.blood` and `spinner.blood` |
| file `form.blood` | gone: `labelled` is in `field.blood`, `progress` and `meter` in `progress.blood`, and `badge`, `empty_state` and `rule` each in a file of its name |

### If you fetched it before 31 December 2026: parts

A component is composed of its parts, each of which holds whatever you draw, and keeps its own value until you give it one
([the kit](docs/KIT.md)). Its kinds and sizes are shadcn's.

| Old | New | Why |
|---|---|---|
| a value in your state, a message for it, an arm in `update` (`checkbox(…, a.on, .Some(Msg.On), t)`) | `checkbox_of(mut v, "on", "Label", r, t)`: it keeps its own; `value: .Some(a.on)` hands it to you, and `r.changed<bool>("on")` in the arm of `Msg.Kit` says what was asked | as UI SDK: uncontrolled until given a value |
| `checkbox`, `switch`, `radio_group`, `accordion`, `collapsible`, `tabbed`, `select`, `menu`, `command`, `combobox`, `listbox`, `tree` with ready strings | the parts: `accordion_item`, `_trigger`, `_content`…, each with what you draw in it; with strings alone `checkbox_of`, `switch_of`, `radio_group_of`, `accordion_of`, `collapsible_of`, `tabs_of`, `select_of`, `menu_of`, `combobox_of`, `listbox_of` | one scheme: `<component>`, `<component>_<part>`, `<component>_of` |
| `segments`, `toggles`, `tabbed` | `segmented_of` (`segmented`, `segmented_item`), `toggle_group_of` (`toggle_group`, `toggle_group_item`), `tabs_of` (`tabs`, `tabs_list`, `tabs_tab`, `tabs_panel`); `toggle` is one alone | the usual names |
| `dialog(…) { … }`, `dialog_text`, `dialog_actions` | `dialog_content` with `dialog_description`, `dialog_footer`, `dialog_close`; `dialog_trigger_of` opens it | parts |
| `popover_button`, `popover` | `popover_trigger_of` or `popover_trigger`, `popover_content`; `hover_card_trigger`, `hover_card_content` | parts |
| `menu_button`, `menu(v, key, entries, …)` | `menu_trigger_of`, `menu_content` with `menu_item_of`, `menu_checkbox_item`, `menu_radio_group`, `menu_sub`, `menu_group`, `menu_separator` | parts; a checkbox and a radio item keep their own |
| `context_area`, `context_menu(entries)`, `r.context_for(e)`, `r.context_took(e, rows)` | `context_menu_trigger(mut v, thing, r)`, `context_menu_content` with the menu's items; `r.took_context()` gives the thing and the item's key | the same |
| `r.took(e, name, rows)`: a number | `r.took(name)`: the item's key | an item is known by its key |
| `select`, `select_menu` | `select_trigger` and `select_content` with `select_item`, `select_group`, `select_separator`; both halves at once: `select_of` | parts; `many` picks several |
| `combobox`, `combobox_list`, `Combobox.on`, `r.combo` | `combobox_input` or `combobox_chips`, `combobox_content` with `combobox_item_of`, `_group`, `_empty`; `combobox_of`; `autocomplete_input` leaves the text free | parts |
| `command`, `command_dialog`, `r.command`, `NoneFound` | `command` in the page, `command_content` over it, with `command_item_of`, `_group`, `_page`, `_empty`; `r.took(name)` | parts |
| `listbox`, `tree` with `prim.Item`s | `listbox_item`, `listbox_group`; `tree_item`, `tree_branch`, whose branches keep whether they are open | parts |
| `text_field(v, key, value, clear, t, send, …)`, `search_field`, `textarea`, `textarea_on` | `text_field(mut v, key, name, r, t, …) { … }` and the like; `r.changed<str>(key)`, `r.left(key)` | the root keeps the text; `keys` holds what stands inside the field |
| `number_field(…, n, steps, t, wrap)` | `number_field(mut v, key, name, r, t, …)` with `start:`, `value:`, `steps:` | the same |
| `slider`, `slider_on` | `slider`, `slider_range` with `start:`, `value:`; `r.changed<f64>`, `r.settled<f64>` | the same |
| `calendar`, `date_picker`, `date_picker_panel`, `r.date` | `calendar`, `calendar_range`, `date_picker` (its panel comes with it, or `date_picker_content`), new `date_input`, `time_input` | the same |
| `table`, `table_on`, `sidebar`, `sidebar_on`, `r.side` | the same without a value of yours: `r.sort_of(key)`, `r.sorted(key)`, `r.took(key)`, `r.took_aside(key)` | the same |
| `divider` with a `prim.Divider` | the same, whose width the root keeps by its key | the same |
| `ButtonKind.Primary`, `ButtonSize.Default`, `Sm`, `Icon`, `IconSm` | `.Default`, `.Outline`, `.Secondary`, `.Ghost`, `.Destructive`, `.Link`; `.Default`, `.Xs`, `.Sm`, `.Lg`, `.Icon`, `.IconXs`, `.IconSm`, `.IconLg` | shadcn's kinds and sizes; `.Destructive` is red words on a faint red ground within a red line |
| `badge(…, kind, t)`: `.Plain`, `.Strong`, `.Failed` | `badge(…, t, kind: …)`: `.Default`, `.Secondary`, `.Destructive`, `.Outline`, `.Ghost` | shadcn's kinds |
| `toolbar(v, key, name) { v => }` | `toolbar(mut v, key, name, t, size: .Sm) { mut v, move t => }`; `button_group` the same, joined | a row says its size once; a control in it takes it from `t` |
| `H_CONTROL` 28, `H_SM` 24 | `H_XS` 24, `H_SM` 28, `H_CONTROL` 32, `H_LG` 36 | shadcn's heights: **every control is 4 points taller** |
| `BUTTON_GAP`, `FIELD_H`, `STOPS_H`, `fold_line`, `beside_in`, `crumb_more` and other places of nodes | gone: the root finds them, `r.give_to(key)` puts the keyboard there |  |
| `r.toast(.Success, title, detail)`: an id | `r.toast(title, kind: .Success, detail: …, action: …, key: …)`, `r.untoast(key)` | a toast can have an action |
| `prim.tooltip(v, text)`, `prim.group(v, moves)` | the same, with `arrow:` and `loops:` |  |

### If you fetched it before 31 December 2026: names

The sources were rewritten to be read: plain comments, short lines, the usual words. Nothing behaves or looks
different. These public names changed, each because the old one misled or was not the word people use.

| Package | Old | New | Why |
|---|---|---|---|
| `kit` | `button(v, key, symbol, label, kind, size, msg, t)`, `button_named`, `button_in` | `button(v, key, label, msg, t, …)` with `symbol:`, `kind:`, `size:`, `name:`, `state:` | a call says what each thing is; one function, not three. `kind` is `.Primary` and `size` `.Default` when left out |
| `kit` | `text_field(v, key, name, symbol, placeholder, value, kind, refused, clear, t, send, keys)`, `field_with` | `text_field(v, key, value, clear, t, send, …) { keys }` with `name:`, `symbol:`, `placeholder:`, `kind:`, `refused:`, `end:` | the same shape as `button`; `field_with` is its `end:` option. `kind` is `.Outline` when left out |
| `kit` | `dialog(v, key, title, w, p, enter, t, wrap, body)` | `dialog(v, key, title, p, enter, t, wrap, …) { body }` with `w:` | the width is `DIALOG_W` unless the call says another |
| `kit` | `confirm(v, key, Confirm { title, … }, ask, t, wrap)`, `Confirm` | `confirm(v, key, title, ask, t, wrap, …)` with `text:`, `yes:`, `no:`, `destructive:`; `ConfirmOpts` | the same shape as every component: the title every confirm has is positional, the rest named |
| `kit` | `virtual_list(v, key, b, r, n, row_h, w, keep, t, row)` | `virtual_list(v, key, b, r, n, w, t, …) { row }` with `row_h:`, `keep:` | a row is `ROW_H` tall and nothing is kept unless the call says so |
| `kit` | `menu_button(v, key, symbol, label, kind, size, m, live, t, wrap)` | `menu_button(v, key, label, m, t, wrap, …)` with `symbol:`, `kind:`, `size:`, `live:` | `kind` is `.Outline`, `live` true when left out |
| `kit` | `select(…, placeholder, w, t, wrap)`, `combobox(…, placeholder, c, w, refused, t, send)`, `date_picker(…, placeholder, p, w, t, send)`, `search_field(v, key, placeholder, value, …)` | the same without them, with `placeholder:` (and `refused:` for the combobox) | a placeholder is an option everywhere, as in `text_field` |
| `kit` | `number_field(v, key, name, n, steps, w, refused, t, wrap)` | `number_field(v, key, name, n, steps, t, wrap, …)` with `w:`, `refused:` | `w` is `NUMBER_W` when left out |
| `kit` | `slider(…, scale, marks, w, how, t, says, send)` | `slider(…, scale, w, t, says, send, …)` with `marks:`, `how:` | no marks and `.Write` when left out |
| `kit` | `radio_group(…, at, live, t, pick)`, `toggles(…, on, w, live, t, toggle)` | the same without `live`, with `live:` | live unless the call says not |
| `kit` | `labelled(v, key, label, hint, error, t, body)` | `labelled(v, key, label, t, …) { body }` with `hint:`, `error:` | most fields have neither |
| `kit` | `empty_state(v, key, bits, title, text, t, body)` | `empty_state(v, key, title, t, …) { body }` with `bits:`, `text:` | |
| `kit` | `meter(v, key, name, value, least, most, words, w, t)` | `meter(v, key, name, value, w, t, …)` with `most:`, `words:` | 0 to 100 when left out, as Base UI's |
| `kit` | `tile(v, i, name, under, said, checked, lit, live, msg, w, t)` | `tile(v, i, name, checked, msg, w, t, …)` with `under:`, `said:`, `lit:`, `live:` | three booleans in a row said nothing |
| `kit` | `tabbed(…, at, by_press, w, t, pick, body)` | `tabbed(…, at, w, t, pick, …) { body }` with `by_press:` | |
| `kit` | `section_label(v, key, symbol, text, rule, pad, t, glide)` | `section_label(v, key, text, t, …)` with `symbol:`, `rule:`, `pad:`, `glide:` | |
| `kit` | `avatar(v, key, name, said, picture, side, paper, t)` | `avatar(v, key, name, side, paper, t, …)` with `said:`, `picture:` | |
| `kit` | `divider(v, key, name, d, room, axis, far, length, t, wrap)` | `divider(v, key, name, d, axis, length, t, wrap, …)` with `room:`, `far:` | |
| `kit` | `chip(v, key, symbol, label, list, msg, roll_at, t)`, `chip_named` | `chip(v, key, label, msg, t, …)` with `symbol:`, `list:`, `name:`, `roll_at:` | one function; `chip_named` is its `name:` option |
| `kit` | `textarea(v, key, Textarea { name, … }, a, w, r, t, send)`, `Textarea` | `textarea(v, key, name, a, w, r, t, send, …)` with `placeholder:`, `least:`, `most:`, `refused:`, `enter:`, `how:`; `TextareaOpts` | the same shape as every component |
| `kit` | `card(v, key, title, text, w, paper, t, body)` | `card(v, key, title, w, paper, t, …) { body }` with `text:` | |
| `kit` | files `shown.blood`, `sheet.blood`, `inline.blood`, `matched.blood` | `attachment.blood`, `preview.blood`, `rich_text.blood`, `highlight.blood` | named as others call them; their functions keep their names |
| `kit` | file `marks.blood` | `kbd.blood`, `separator.blood`, `scroll_area.blood`, `focus_ring.blood` | one subject a file, each with its page; the functions keep their names |
| `native` | `front(id)`, `minimise(id)`, `hide()` | `act(id, .Front)`, `act(id, .Minimise)`; `hide` is gone | one call does everything to a window, with `.Drag`, `.DoubleClick`, `.Zoom`, `.FullScreen`, `.Close`; nobody hid an app from inside it |
| `native` | `Window.lights` | `native.open(ID, .Hidden { h, x })`: `.Shown`, `.Hidden`, `.Bare`; `system.title_bar` changes it | one setting for the app, on every system |
| `native` | `no_tray()`, `no_shortcut(keys)` | `tray(.None)`, `shortcut(keys, .None)`; else `tray(.Some(…))`, `shortcut(keys, .Some(…))` | one call each, as `awake` and `progress` |
| `native` | `recent(path)` | gone | only an app with an Open Recent menu of its own could use it |
| `native` | `Event.NotShown { id, why }` | `Event.NotShown { id, why, settings }` | says when `note_settings` is the way out |
| `native` | `keep_secret(name, text, send, ask)` | one more, `store`: `.Shared` or `.Own` | `.Own` is a keyring of the app's own on Linux, which asks for its password at each use |
| `native` | `turn(…)` | it needs `std.sys.Random` too | it seals the secrets of an app in Flatpak or Snap |
| `prim` | `switches(v, on)` | `v.describe_switch(on)` | Blood 0.0.26's `ui` does it for any node |
| `prim` | `event_of(v)`, `v.on_input(…)`, `pass_on(v, was)` | `hears(v, …)` | one call adds a handler after the node's first (Blood 0.0.26) |
| `marrow` | `marrow add route`, or another library | `blood pkg add …`, which `marrow add route` prints whole | `marrow add` is for components alone, and brings what they stand on. A line that names a library writes nothing and ends with code 2; `marrow add --json` lists components alone |
| `edit` | `Editor.wrap(mark)` | `Editor.toggle_wrap(mark)` | it also removes the marks when they are there |
| `edit` | `Editor.landed(delta)` | `Editor.sync_after(delta)`; `Editor.undo()` and `Editor.redo()` are new | says what it does; undo and redo no longer need the document's own call |
| `prim` | `pressed_once`, `turned_once` | `button_keys`, `toggle_keys` | they bind a button's keys (Enter and Space) and a toggle's (Space) |
| `prim` | `pending`, `dimmed`, `paper` | `busy`, `focusable_disabled`, `pointer_only` | the usual words; `pending` is `async`'s word for a first load |
| `prim` | `reads`, `link`, `rings`, `quiet`, `types`, `tips`, `first`, `toasted` | `text_cursor`, `link_cursor`, `ring_target`, `no_ring`, `editor_mark`, `tooltip`, `autofocus`, `toast_mark` | a mark's name says what it gives the node |
| `prim` | `reach`, `reads_on(v)` | `extend_selection`, `content_direction(v)` | says what it does |
| `prim` | `Shown`, `shown()`, `Shown.Gap` | `RowRender`, `row_render()`, `RowRender.Spacer` | `shown` named four different things |
| `prim` | `Window`, `window()` | `VisibleRows`, `visible_rows()` | it is the range of rows in view, not the app's window |
| `prim` | `Steps.near`, `Glide.mark`, `Glide.on`, `FieldPress.was` | `Steps.snap`, `Glide.start`, `Glide.active`, `FieldPress.last_field` | the usual words |
| `prim` | `Said { loud }`, `Root.say`, `Root.say_later`, `FrameOut.said`, `PENDING_SAID`, `LATER_SAID` | `Announcement { assertive }`, `Root.announce`, `Root.announce_later`, `FrameOut.announcements`, `BUSY_ANNOUNCED_AFTER`, `ANNOUNCE_LATER_AFTER` | a screen reader announcement, as ARIA live regions name it |
| `prim` | `Manner` | `PopupKind` | it is the kind of popup: popover, hover card, dialog |
| `prim` | `Layer` fields `esc`, `out`, `left`, `away`, `from`, `pass`, `beside`, `rest`, `near`, `waits` | `on_escape`, `on_outside_press`, `on_focus_out`, `on_window_blur`, `trigger`, `click_through`, `siblings`, `on_pointer_rest`, `on_trigger_hover`, `closed` | a message field says when it is sent; `trigger` is the usual word |
| `prim` | `Context.on`, `Context.about`, `context_asked`; `ContextMsg.Open { on, down }`, `.Again { down }`; `ContextDid.Took { on, at }` | `Context.target`, `Context.target_of`, `context_request`; `ContextMsg.Open { target, pressed_at }`, `.Reopen { pressed_at }`; `ContextDid.Took { target, at }` | `on` was a field beside the method `on(msg)` |
| `prim` | `Came`, `Kind`, `Moved { came }`, `Opened`, `Page`, `Turn` | `FocusSource`, `FocusKind`, `FocusMove { source }`, `OpenScope`, `PageScroll`, `FocusUpdate` | the bare names said nothing outside focus.blood |
| `prim` | `Focus.came`, `FrameOut.turn`, `RootMsg.Turn { turn }`, `RootDid.Moved` | `Focus.source`, `FrameOut.focus`, `RootMsg.Focus { update }`, `RootDid.FocusMoved` | follows the types above |
| `prim` | `facing`, `inside`, `holds`, `round_step`, `rove` | `rtl_key`, `rect_inside`, `node_contains`, `wrap_step`, `roving_index` | says what it works on; roving focus is the usual name |
| `prim` | `picks`, `steps_out`, `goes` | `select_on_arrows`, `arrows_leave_field`, `arrow_target` | says what the arrows do |
| `prim` | `Typed { going }`, `Typed.goes`, `TYPE_REST` | `Typeahead { active }`, `Typeahead.find`, `TYPEAHEAD_RESET` | type-to-select has a name |
| `prim` | `opens`, `Entry.takes()`, `Entry.keys`, `Entry.off`, `Item.off` | `menu_trigger`, `Entry.can_highlight()`, `Entry.shortcut`, `Entry.disabled`, `Item.disabled` | the usual words |
| `prim` | files `focus.blood`, `root.blood` | also `geometry.blood`, `mark.blood`, `caret.blood`, `placement.blood` | one subject a file; nothing to change in an app |

In the kit no name changed; `kit/` only follows `prim`'s names, so take the new `kit/` with the packages.

In the kit, these changed how it looks, each by a pixel or two:

- Words on one row stand on one baseline whatever their sizes, and an icon beside them on the middle of the capitals, at 1x as
  at 2x. A style that names its own font says so with `pad: level(font)`; beside larger words, `level(font, their_size)`, as
  `ink` and `lit_ink` do with their last parameter. `testing.misaligned` finds what does not, in a test.
- One height a size: fields and number fields are `H_CONTROL` (28, they were 30) and the small icon button is `H_SM` (24, it was
  22), as the buttons beside them. `H_ICON_SM` is gone: use `H_SM`.
- A row of a list takes a checkbox (`Row.check`), and `check_box` draws the box alone.
- An icon of the app's own font (`OWN`) stands in the middle of its box, where it stood in the corner.

### If you fetched it before 31 December 2026: one call

What opens over the page is now one call where it is drawn, and the kit runs the window. An app that asks for
none of it sees no `Root.frame`, `prim.root`, `prim.over` nor a list of layers. To move an app over:

1. Give the kit one variant of your message type, once:

   ```blood
   enum Msg { …, Kit { e: prim.RootMsg } }

   impl prim.Rooted for Msg {
       fn root(e: prim.RootMsg) -> Msg { Msg.Kit { e: e.clone() } }
       fn as_root(m: Msg) -> Option<prim.RootMsg> { if m is .Kit { e } { .Some(e.clone()) } else { .None } }
   }
   ```

2. `main` is `provide { Desktop } { run("Notes", 480.0, 520.0, App {}, draw, update) }`; `run_each` is the
   same with your own work once a turn (reading, writing, a timer). Take `prim.Root` out of your state.
3. `draw(a, mut v, t, r)` gets the theme and the root; `update(mut a, move msg, mut r, mut c)` gets the root.
4. One arm, `Msg.Kit { e } => …`, asks the root what was done: `r.took("sort", rows)`, `r.answer("sure")`.

An app with a loop of its own keeps the calls it had, under the names below.

| Package | Old | New | Why |
|---|---|---|---|
| `kit` | `popover`, `dialog`, `confirm`, `menu_button`, `menu`, `select`, `select_menu`, `context_menu`, `combobox`, `combobox_list`, `date_picker`, `date_picker_panel`, `command`, `command_dialog`, `sidebar`, `sidebar_list`, `sidebar_button`, `suspense`, `breadcrumb` | the same names with `_with` | the short name is now the one call, which takes a name and the root: `menu(mut v, "sort", rows, r, t)`. The `_with` form takes the value, the rectangles and the wrap, for an app that holds them itself |
| `kit` | a `prim.Popup` and a message of yours for each dialog and menu | `r.open(name)`, `r.close(name, value)`, `r.answer(name)`, `r.took(e, name, rows)`, `r.is_open(name)` | the root holds what is open by its name |
| `kit` | `prim.context(…)` on a row, a `prim.Context` in your state | `context_area(mut v, thing, r)`, `context_menu(mut v, rows, r, t)`, `r.context_for(e)`, `r.context_took(e, rows)` | the same |
| `kit` | `Combobox.on`, `DatePicker.on`, `Command.on`, `sidebar_on` with the boxes they need | `r.combo(e, name, mut c)`, `r.date(e, name, mut p)`, `r.command(e, name, mut c)`, `r.side(e, name, mut s, row_h)` | the root knows where each was drawn |
| `kit` | `suspense(v, key, phase, w, h, retry, t) { body }` | `suspense(v, key, state, retry, r, t, …) { body }` with `w:`, `h:`; `SuspenseOpts` | it takes the `async.State` of a question and works out the phase; Retry sends your message |
| `kit` | `State`, `item`, `ItemKind`, `ItemLook`, `Size`, `Now`, `level` | `ButtonState`, `list_item`, `ListItemKind`, `ListItemOpts`, `ThemeSize`, `ThemeNow`, `text_level` | an app has a `State` and an `item` of its own |
| `kit` | `seam`, `initials`, `Span` | `tab_seam`, `avatar_initials`, `TextSpan` | the same |
| `testing` | `walk` and `assert_model` of a state with `Eq` | of any that can be copied | an app's state may keep what cannot be compared |
| `kit` | a loop of your own round `ui.app.Runner` | `run`, `run_each`, `RunOpts`, `Turn`; in tests `testing.open_app(hosted(App {}), w, h)`, with `hosted_draw` and `host_on` over `Hosted<App, Msg>` | the loop is written once |
| `kit` | copy and paste done in your loop | `r.clipboard(text)`, `r.paste()`, answered by `prim.RootMsg.Pasted { text }` | `update` can ask for both |
| `prim` | | `Rooted`, `RootMsg.Side`, `RootMsg.Pasted`, `wake_at(mut v, at)`, `Root.now()` | new: what the one call stands on |
| `prim` | `chord(key, mods)`, `chord_on`, `key_names`, `mods_bits` | `hotkeys.label(ks)` | shortcuts are the package `hotkeys`; every one shown anywhere is written by the one `label` |
| `prim` | `menu_key`, `all_key`, `copy_key`, `quote_key`, `c_key` | `hotkeys.on(mut v, hotkeys.ch('c', cmd: true), msg)` | they named the letters of one Ukrainian layout by hand; now every layout is right by itself |
| `prim` | `Find { chord: .Some((key, mods)) }`, `Entry { shortcut: "⌘N" }` | `shortcut: [hotkeys.ch('n', cmd: true)]` in both | the keys themselves: they are written for each system, and bound where the component binds them |
| `kit` | `Row { keys: "⌘N" }` | `Row { shortcut: [hotkeys.ch('n', cmd: true)] }` | the same |
| `kit` | `provide { ui.WindowHost } { run(…) }` | `provide { Desktop } { run(…) }` | `run` also reads the keyboard's layout; `package.blood` takes `hotkeys` |
| `hotkeys` | | the package: `ch`, `of`, `on`, `label`, `text`, `Action`, `bind`, `Map`; `shortcut_field`, `shortcut_on` in the kit | new |
| `form` | | the package: `Form`, `Submit`, `say`, `why` | new: a form's errors shown at the right time |
| `marrow` | `Problem { field, why }` | `(str, marrow.Why)`, and `told(why)` for its words | a mistake in the description has a code, and not only a sentence |
| `prim` | | `on_leave(mut v, msg)`, `Root.left(id)` | new: the keyboard left a field, said once |
| `prim` | `DateDid` | with `Typed` | a date said nothing while it was typed in: an exhaustive `match` on `DateDid` gets an arm |
| `rx` | the package: `Reactor`, `Signal`, `Memo`, `Effect`, `Stamp` | none | an app's state is a plain struct, and what is worked out from it a plain field set where the data changes ([State](https://marrowkit.com/guides/state)). Take `rx` out of `package.blood`; an app that used `Stamp` to tell whether to draw again keeps a copy of its thirty lines |
| `router` | `History.hold`, `land`, `held` | `History.wait(to, coming, now)`, `settle(coming, now)`, `waiting()`, with `wait_due()` and `WAIT_DELAY` | a screen that waits for its data: the old one stays a second, then the new one shows what it waits for |
| `kit` | `Markdown { tint: … }` | `Markdown.set(text, whole, tint)` | a function kept in the state kept an app's whole state out of `run`; it is given where the text is read |

### If you fetched it before 30 December 2026

- Blood is 0.0.30: raise your app's `toolchain`, then `blood pkg update`. A package your code names has to be among
  its `deps`, so the one line of `marrowkit` with its `grants` gives way to a line for each package you use: [the README](README.md#in-an-app-that-exists)
  has them. `.Dark` and `.Light` name no package. `prim` and `testing` get `allow_ffi: true` there: what they stand on calls C, and Blood
  has each package on the way say so.
- A node's events go to its first `View.on_input` alone, whatever it replies. What listens to a node after another does it with
  `prim.hears`, in place of `prim.event_of` and `prim.pass_on`, which are gone. A copy of the kit needs the new one.
- Nothing is written for MarrowKit Release any more: delete `.github/give-files.sh`. The inputs `build` and `upload` are gone.

### If you fetched it before 29 December 2026

- What is dragged over a group splits it at the nearest edge once it is within a quarter of it (`Dock.rim`), and joins it in the
  middle half both ways; it was a tenth, with the sides thirds. A group with no strip of tabs has its title in its zones, where a
  drop on the title was a drop in the middle. A zone is left 6 points past its line (`Dock.cling`). `prim.zone_in` takes the rim last.

### If you fetched it before 28 December 2026

Take the new `kit/` and the packages together.

- `prim.spot_at` is gone, and `prim.select_input`, `Press` and `Selection` take no leaves: each text says its own place with
  `prim.leaf`, which the kit's `flow` does.
- `cut_bytes` is gone: `Selection.span` has the bytes. `Selection.stamp` is `span(group).stamp`. `MarkdownMsg.Copy` names its group.
- A layer's `root` has to be the node that holds all the layer draws.
