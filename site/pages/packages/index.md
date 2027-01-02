---
title: Take one library
line: Each library stands alone. One command brings it into your app, and you take only what you need.
section: Libraries
order: 20
---

Each library's page begins with the smallest program that uses it, to copy and run, and grows from there. New to the language? [Reading Blood](/start/blood) has its signs on one page.

{{map}}

## How to add one

In your app's folder, run the line that the library's page has. This one adds `router`:

{{adding router}}

Then call the library by its name, with nothing to import: `router.History.new(…)`.

- `package.blood` then names the library, with what it may reach: `Fs` is files, `Process` is starting programs. Blood refuses the rest.
- A library that a component brought is in the app already, and needs nothing.

## In an app you have

Any Blood app will do; it needs nothing of MarrowKit first.

- **A library**: Blood's own command, as above.
- **Components**: `marrow add button menu`, in an app with a window. Their files go into `kit/`, and the libraries they stand on come along. An app that opens its own window is told the few lines its loop needs: [Prim](/packages/prim#connecting-it).
- **Building and releasing**: `marrow new .` writes `marrow.json`, `./marrow` and, where there is none, `AGENTS.md`, and asks for the app's name and bundle id. Then [Make it an application](/start/app).

## Known limits

- **Windows is new.** macOS on Apple silicon and Linux are whole. On Windows apps run, install and update in our tests, and no person has used one yet.
- **Young.** Blood changes quickly and MarrowKit changes with it: until both reach 1.0, any release may change what you call. An app keeps the versions it has until you update them.
- **Used by tests only, so far:** `async`, `form`, `hotkeys`, and the patterns and guards of `router`.
- **Looks are not tested.** Tests open no window: how a component looks on a screen is for your eye.
- **A new Blood can break `hotkeys`, `prim`, `testing` and `devtools`.** They read parts of Blood's `ui` that it does not promise.
- **The components' `run` owns the window's loop.** An app with a loop of its own connects `prim` by hand: [how](/packages/prim#connecting-it).
- **Names are taken.** An app cannot also depend on another package called `router`, `async`, `form`, `edit`, `hotkeys`, `prim`, `testing`, `snap`, `devtools`, `native`, `updater` or `marrow`.
