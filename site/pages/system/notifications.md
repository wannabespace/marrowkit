---
title: Notifications
line: Tell the person something while they are in another app.
section: Native
order: 53
---

Each example asks `a.system`, the system in your app's state: [Native](/system#ask-from-a-button) puts it there.

## Show one

A title, a text, and what a press on it sends:

```blood file=examples/everything/calls.blood region=lunch
```

The first one makes macOS ask the person for permission, once, in a banner that is easy to miss. `a.system.ask_notes()` asks sooner, as when they begin what a notification will end. A press on it brings your app forward and sends `press`; a button sends its own message. All but the title can be left out.

A button with `reply: true` opens a field to write in. The words are in `system.reply` while its message is in `update`. `picture` is the path of a picture to show beside the text.

## Show one later

`after_s` is how many seconds from now:

```blood file=examples/everything/calls.blood region=tea_is_ready
```

## Change one, or take it back

A notification with the same `id` replaces the one before. `take_back` removes it, shown or still to come:

```blood file=examples/everything/calls.blood region=never_mind
```

`take_back("")` removes all of your app's.

## When it is not shown

`update` hears `NotShown` with why. When its `settings` is true the person refused, now or before. Do not ask again: only they can change it. Give them a button that opens the right page:

```blood file=examples/everything/calls.blood region=allow_them
```

## Pressed after your app was closed

The press starts your app, which has no message for it any more. It hears `NotePressed` with the notification's `id`, the button's place and the reply. Choose an `id` that says what it was about.

## A number on the app's icon

```blood file=examples/everything/calls.blood region=on_the_icon
```

The badge is the number on the icon in the Dock, and the progress a bar under it. An empty badge and `.None` for progress take them away. `attention` makes the icon jump once, or until the person comes:

```blood file=examples/everything/calls.blood region=look_here
```

The app in front has the person's attention already: for it nothing happens.

## On a Mac

Only a packaged app can show notifications. One run from its source hears `NotShown`: [make it an application](/start/app).

## On Linux

Notifications work on every usual desktop. The badge and the progress show in docks that know them, as Ubuntu's, and only a number can be a badge. No desktop says whether it showed them. A reply is a plain button there. `attention` marks the window in the list of windows.

One for later is shown only while your app still runs.
