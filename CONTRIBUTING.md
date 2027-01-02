# Contributing

## The gate

```text
sh check.sh
```

must pass before a change is merged. Its header lists its parts, and `sh check.sh desktop` runs one. It
writes to a temporary folder and to what `.gitignore` names. The same script runs on GitHub's machines when
the workflow in `.github` is started by hand. While you work, `blood test router` (or any package's folder) is the inner loop.

## How the repository is laid out

| Folder | Is |
|---|---|
| `router` to `marrow` | a package each, its tests beside its files; `all` holds them to each other |
| `kit/` | what an app copies; in namespace `app` here |
| `examples/tasks`, `examples/panes` | two apps, each with its own copy of the kit |
| `examples/everything` | every component and every call of `native` on one screen, a numbered section each; a file added to `kit/` gets a section there |
| `templates/` | what `marrow new` begins an app from, a file each; `release/templates.ts` names them for the command and the site, and `node release/apps.ts <folder>` makes them apps to check, test and run |
| `proof/` | what takes more than one program to prove: a new app and its components, an app of every template, a release, an update, an app with none of the kit, the install page as it is written; `parity/`, what each kind of control does by hand and by keyboard, which every component of the kit is run through |
| `release/` | the archive an app's components come from |
| `site/` | the documentation: `pages/` is written, the rest is read from the source at each build; `snap/` draws a window as HTML for it |

| After changing | Run |
|---|---|
| `kit/` | `for e in tasks panes; do for f in kit/*.blood; do sed "1s/^namespace .*/namespace $e/" "$f" > "examples/$e/$f"; done; done` |
| `kit/`, `templates/`, a component's line in `site/desk/shown.blood` | `node release/archive.ts`, and commit `marrow/kit_sum.blood`: the archive `marrow new` and `marrow add` copy from |
| the kit, a package, a template or the tasks example | in `site/` on a Mac, `pnpm draw`, and commit `drawn.json.gz` and the picture |
| `install.sh`, newer from Blood | put it between the quotes in `marrow/scripts.blood` |
| what `marrow` or `updater` does on Linux | `sh proof/linux.sh`, in Docker: minutes, so it is apart from the gate |
| what `native` does on Linux | `sh proof/desktop.sh`, in Docker, after `proof/linux.sh` has made its image: a stand-in desktop, apart too |
| a title bar of the app's own under Wayland | `sh proof/wayland.sh`, in Docker, after `proof/linux.sh`: GNOME's compositor and KDE's, apart too |
| what `native` shows on a Mac | `blood run everything.main`, sections 44 to 57, and its app from `examples/everything/marrow build`: by hand, a button each |
| `marrow pack`, or `seal/` | `sh proof/seal.sh`, on a Mac with Docker, apart too; what it does for Linux is in `proof/linux.sh`, for Windows in `proof/windows_seal.sh` |
| what `marrow` does for macOS on Linux, or `mac/` | `node mac/pack.ts <folder>` on a Mac, then `sh proof/elsewhere.sh <parts.tar.gz>`, in Docker, apart too |
| anything | `sh check.sh`; `blood test <folder>` while you work |

## Rules a change keeps

1. **A package names nothing above it.** The order is `router`, `async`, `form`, `native`, `updater` (`std` only), `marrow` (over `updater`), `edit`
   (`ui.doc`), `hotkeys` (`ui`), `prim` (`ui`, `ui.authority`, `ui.doc`, `edit`, `hotkeys`), `testing` (`ui`, `prim`), `devtools` (`ui`, `prim`), then
   the kit (`ui`, `motion`, `md`, `async`, `prim`, `hotkeys`, `devtools`). `prim` has no ink, font or radius of its
   own: a look is the kit's.
2. **A sibling is named, never pathed.** `Dep { name: "edit" }`, with no `source`: Blood refuses
   a fetched package whose dependency is a path.
3. **A package's namespace is its name.** Blood refuses anything else in a fetched package.
4. **Every claim has a test.** A README says what a test shows, and names its limits. Words
   such as fast, simple or powerful are not claims.
5. **Every `blood` block in a README compiles.** `check.sh` reads a block by its first line:
   `namespace x` makes it a file of an app of its own, depending on every package (a `main`
   that opens no window is run and must exit 0); `Package {` is the consumer's manifest, of
   which docs/PACKAGES.md has one; anything else is a test file of that README's own package,
   written as it would stand in `readme_tests.blood`. The documents of docs/ are read the same way, docs/PRIM.md as
   prim's. Fence what is only a fragment as `blood fragment`, and a
   command as `sh`: the site colours both.
6. **Lint is silent.** `blood lint` prints nothing for the packages and the examples (their copies of the kit aside). An advice
   answered on purpose is listed in `blood-lint.json`, with the reason in the type's comment.
7. **One version.** `VERSION` in `all/marrowkit.blood` and in `marrow/launcher.blood`, `version` in every `package.blood` and
   a section of `CHANGELOG.md` move together.
8. **The name is written two ways only**: `marrowkit` where it is an identifier (a package's
   name, an address, a command) and `MarrowKit` in prose.
9. **Nothing of an application.** No app's name, paths, messages or types in a package or in
   the kit, and no logo or trademark of anyone in the repository.

## How the code is written

The sources are meant to be read by someone who knows React and TypeScript and little Blood.

- **A file has one subject and a header.** The `//` comment under `namespace` says what the
  file holds in one sentence and, in a file of more than a few items, the order to read them
  in. The site shows a kit file's first header paragraph on its component's page.
- **A doc comment starts with one short sentence** that says what the item is; the reference
  shows that sentence alone. Parameters that need a word get a list, one line each.
- **A comment says why**, or what cannot be seen from the code. It is written in plain
  present-tense sentences, in the words of the web platform: trigger, popover, hover card,
  backdrop, focus ring, Tab stop, roving focus, typeahead, anchor, autofocus, disabled,
  selected, expand and collapse, announcement (to a screen reader).
- **A line is at most 130 columns.** A body, an `if`/`else` chain or a `match` that does not
  fit is written over several lines; a signature that does not fit has one parameter a line; a
  struct literal that does not fit has one field a line.
- **A name says what the thing is.** A function that asks a question reads as one
  (`is_pending`, `can_highlight`); a message field says when it is sent (`on_escape`); a time
  ends in `_at`. One-letter names are for a few lines, not for a long function.
- **The shape of a piece of behaviour in `prim`** is always the same: a struct `X` the app
  keeps in its state, an enum `XMsg` of what happened to it, `X.on(msg)` in `update`, which
  returns an `XDid` saying what the app should do now. It is a reducer with an effect.
- **A mark** is a call placed right after a node that tells the root something about that node
  (`prim.tooltip(mut v, "Save")`, `prim.autofocus(mut v)`): what `aria-*` and `data-*`
  attributes are on the web. The general ones are in `prim/mark.blood`; a mark that belongs to one behaviour is in that
  behaviour's file.
- **`pub` is what an app's author calls**: it is documented, and kept. What the kit, a test or an app with a loop of its own needs
  besides has no mark: Blood lets them name it, the documentation leaves it out, and it may change. `check.sh` counts the first.
- **No reformatting for its own sake**, and no change of a public name without its row in
  `CHANGELOG.md`.

## A new package

Make its folder with a `package.blood` (name, the repository's version, its dependencies by
name), its sources and tests, and a README: a line of what it does for an app, one program under 15 lines, what it needs of the others, where it works (only what is tested), and a link; the rest is a document in docs/ or a page of the site. Add it to `all/package.blood` (with
the `caps` it needs, which a consumer then allows), to its test, to the table in
`docs/PACKAGES.md`, to rule 1 above and to `workspace.blood`.

## How a component is called

Every component of the kit is called the same way, so a call reads without its signature:

```blood
button(mut v, "add", "Add", .Some(Msg.Add), t, kind: .Outline, size: .Sm)
```

1. **What every call has is positional, always in this order:** the view `v`; the `key`; its `name` (a `label`, a `title`);
   what else it shows; its size (`w`, `h`); how it is, and its messages; the root `r`; the theme `t`; its options; its
   block. A component leaves out what it has no use for, and never takes what it ignores. `node release/said.ts`, which
   the gate runs, says what stands out of order. Blood lets one block alone follow the options, so where there
   are two or more (`sidebar`, `table`) the others stand between the theme and the options.
2. **What a call may leave out is one struct, the last thing in the parentheses,** named `<Component>Opts`,
   each field with a default: `o: ButtonOpts = ButtonOpts {}`. A call fills it with labels
   (`kind: .Outline`), and a call that wants the defaults writes nothing. Blood makes the struct
   from the labels; it holds enums, numbers and string literals, so nothing is allocated.
   A string option owns its text. A literal costs nothing; a string the caller only holds is
   passed as `hint: m.hint.clone()`, a copy every frame. So a string most calls take from
   their state stays positional, and only one that is usually a literal, or left out, is an
   option.
3. **A message is never an option.** The options struct cannot be generic, so an optional
   message stays positional as `Option<Msg>`: `.None` there means "this does nothing".
4. **One function, not a family.** A variant that only adds an argument (a button with
   an accessible name, a button with a state) is an option of the one function.
5. **A block comes after the options.** A component that takes a body (or a field its keys)
   declares that closure last, after the options, so the call ends in a block as `v.row` does:
   `text_field(mut v, "name", a.name, .None, t, send, placeholder: "Name") { mut v => }`.
6. **A size every call gives stays positional** in a component that takes a body, so that
   nothing is left dangling after a long closure.

Inside the kit, a function that passes on a string it was lent calls the component's worker
(`button_as`) instead: an option takes ownership, and a `.clone()` every frame is an allocation.

## A new kit component

A plain function generic over the message type, in the file of its family, taking the theme
last among its values. It writes every state it has (rest, hover, pressed, focused, disabled)
itself: a view that uses it writes no style. One that takes a body is `@inline`. It gets a row
in the example's gallery (`examples/tasks/gallery_tests.blood`), which puts it under the interaction
model's test, a function in `site/desk/shown.blood`, whose frame is on its page of the documentation, and, when it keeps
something in the app, what an app writes for it in `site/desk/used.blood`.

## Commits and releases

One change a commit, its message a sentence saying what is now true. A release is: the version
moved (rule 7), `sh check.sh` green on `main`, the [kit's archive](docs/SHIPPING.md#the-kits-archive) served, the README's install lines moved from `branch: "main"` to
that tag, and the tag `v<version>` pushed.

`main` is tested on Windows by `.github/workflows/windows-main.yml`: three parts of it when a push touches what differs there, all of them every night. While the last
night is red, nothing is released for Windows: `gh run list --workflow windows-main.yml --event schedule --limit 1` says how it ended.
