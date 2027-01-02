---
title: Windows
line: A window opens where it was left, asks before it closes, and can have a title bar of your own.
section: Native
order: 51
---

Each example asks `a.system`, the system in your app's state: [Native](/system#ask-from-a-button) puts it there.

## Open it where it was left

`frame` says where the window was when the app was last used. Give it the size for the first time:

```blood file=examples/everything/main.blood line="let at = a.system.frame"
```

`WINDOW` is the window's number, the `id` of its `native.Shown`. Hand the answer to the window you open. Everything else is done for you: the place is kept as the window moves, and full screen comes back. A place on a display that is gone is not used.

## Ask before it closes

A window can send a message instead of closing. Give the components' `run_each` `RunOpts { ask_close: true }`, and `update` hears `CloseAsked`. What you answer is yours:

```blood file=examples/everything/app.blood region=close
```

## Mark it unsaved, keep it on top

What a window is, you say all at once, each time a part of it changes:

```blood file=examples/everything/calls.blood region=the_window
```

`edited` puts the Mac's dot in the red button while there is something to save. `top` keeps the window above those of other apps.

## A sidebar up to the top edge

With the components' `run` your page begins below the window's title bar on every system. You write nothing for that.

If your page is a [sidebar](/components/sidebar), let it go up to the edge of a Mac's window with `RunOpts { to_top: true }`. The sidebar's paper then lies under the three buttons and its rows begin below them, and `sidebar_bar` stands in line with them. What you draw at the full height of the sidebar is `h - t.now.top` high. On Linux and Windows this changes nothing.

## A title bar of your own

There are three ways, for every window of the app. Open the components' window with `RunOpts { own_bar: true }`, and say which way as you open the system, before the window is there:

```blood file=examples/everything/main.blood line="let a = App { system: native.open"
```

| | What is seen at the top |
|---|---|
| `.Shown` | the system's bar, as in any app. It is so when you say nothing |
| `.Hidden { h, x, y }` | your page up to the edge, with the three buttons over it: a Mac's own at the left, on Linux at the right |
| `.Bare { h }` | your page alone |

Write another to `system.title_bar` at any time, and the window has it at once:

```blood file=examples/everything/calls.blood region=hide_bar
```

### Move the window by your bar

A window still has to be moved. Draw the components' [title bar](/components/title-bar) at the top, `h` points high: it drags the window, and what you put on it can be pressed.

```blood file=examples/everything/draw.blood line="title_bar(mut v"
```

For a sidebar that goes up to the edge, start the row at its top with `window_grip`, which does the same, and leave `look.left` points free for a Mac's buttons. `system.look(WINDOW)` tells `top`, `left`, `right`, and with `buttons` that you draw the three yourself, as the components' bar does.

### Close, minimise and zoom from your bar

Each press is a message of yours, and `act` does it to the window:

```blood file=examples/everything/draw.blood region=bar
```

```blood file=examples/everything/system.blood line=".Bar { act }"
```

| `act` | What the window does |
|---|---|
| `.Drag` | goes with the pointer until the button is let go |
| `.DoubleClick` | what the person chose in System Settings for a title bar; on Linux it fills the screen |
| `.Minimise`, `.Zoom`, `.FullScreen` | the last two also go back |
| `.Close` | as its close button does, so an app that asks first is asked |
| `.Front` | comes to the front, and the app with it |

`system.look(WINDOW)` also says whether the window has the keyboard, is zoomed or in full screen. `update` hears `Changed` when that is another.

## A second window

The components' `run` has one window, and most apps need no other: a dialog, a sheet or a panel stands inside it. An app with more writes its own loop, on `Runner` of Blood's `ui.app`. Each turn you name the windows there are, and one state is drawn in all of them:

```blood file=examples/windows/windows.blood region=windows
```

A window opens when it is named and closes when it is named no more. With `on_close` its close button only sends you the message, and the window is there until you leave it out.

This example draws with Blood's `ui` alone. A component needs what `run` does around the page each turn, for every window it stands in: read `run_each` in `kit/run.blood` before you put one in a second window.

With `native`, give `turn` all the windows that are open, each with an id of its own.

## On Linux

The size is kept. The place is the desktop's to choose. The dot does nothing.

On a desktop with Wayland alone your app cannot move, minimise or zoom its window, and `update` hears `Unavailable`. It keeps the desktop's bar there, and `look` says so. Full screen and closing still work, with `cmds.fullscreen()` and `cmds.quit()`.
