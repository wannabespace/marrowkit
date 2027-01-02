---
title: Themes
line: Light and dark, the person's choice between them, and a look of your own.
section: Style
order: 8.5
---

## Follow the system

`run` draws light or dark as the person has their system, from the first frame, and changes when they change it. Where they ask the system for more contrast, borders and quiet words get stronger. You write nothing for this.

## Let people choose

`scheme_of` is a control for your settings: System, Light, Dark. Draw it at the width you want, and `run` hears it.

```blood file=examples/tasks/gallery_tests.blood name=app.blood line="scheme_of(mut v, "theme", 240.0, r, t)"
```

The choice lasts until the app quits. To keep it, save `turn.scheme` once a turn, in the block `run_each` calls each turn:

```blood file=docs/KIT.md name=main.blood line="let word = match turn.scheme" to="let _ = kept.save"
```

Read it at the next start, and give it to `run_each` as `scheme:`.

```blood file=docs/KIT.md name=main.blood line="let was = match kept.read" to="}"
```

## Make your own

Begin with one of the two and change what you want:

```blood file=docs/KIT.md name=main.blood line="fn day() -> Theme" to="fn night() -> Theme"
```

Give `run` or `run_each` one for light and one for dark, after its other arguments: `light: day(), dark: night()`.

`theme_faults` says what in a theme cannot be read: words on every background they lie on, and the ring round what has the keyboard. Hold yours to it in a test:

```blood file=docs/KIT.md name=app_tests.blood line="for t in [day(), night()]"
```

Every value of a theme, a whole look written out, a font of its own and a look that changes while the app runs: [Colours and sizes](/components/theme).
