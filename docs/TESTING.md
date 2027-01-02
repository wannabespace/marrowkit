# testing

Tests for Blood `ui` views, written the way a person uses them: draw a view with no window,
find a control by its role and name, click, type, press Tab, let time pass, and hold the whole
view to one interaction model, that of a browser's controls, with one line.

## A test

```blood
namespace myapp

@derive(Eq, Show) pub enum Msg { Add, Name { text: str } }
@derive(Eq) pub struct Counter { n: u64 = 0, name: str = "" }

fn named(move text: str) -> Msg { Msg.Name { text } }

fn draw(s: Counter, mut v: ui.View<Msg>) {
    v.col("root", ui.Box { gap: 8.0 }) { mut v =>
        v.text("count", "Count ${s.n}", ui.StyleId.none())
        v.button("add", "Add", Msg.Add)
        v.field("name", "Name", s.name, ui.FieldSpec {}, named)
    }
}

fn on(mut s: Counter, move msg: Msg, mut _cmds: ui.Cmds<Msg>) {
    match move msg {
        Msg.Add => s.n += 1
        Msg.Name { text } => s.name = text
    }
}

// The two functions the app gives `ui.app.run`, as the trait `testing` takes them.
impl ui.App<Msg> for Counter {
    fn draw(s: Counter, mut v: ui.View<Msg>) { draw(s, mut v) }
    fn on(mut s: Counter, msg: Msg, mut cmds: ui.Cmds<Msg>) { on(mut s, msg.clone(), mut cmds) }
}

test "Add counts, and the field takes what is typed" {
    let p = testing.open(Counter {}, 320.0, 200.0)
    p.click_on(.Button, "Add")
    assert testing.shows(p.scene, "Count 1")
    assert p.app.sent == [Msg.Add]
    p.fill("Name", "Ada")
    assert p.app.state.name == "Ada"
}

test "the view answers the keyboard and the pointer as people expect" {
    let p = testing.open(Counter {}, 320.0, 200.0)
    p.assert_model(testing.Model {})
}
```

`testing.open` takes any `ui.App`. If your app hands `ui.app.run` two functions, the four-line
`impl` above is all a test needs.

An app made of the kit is opened with `testing.open_app(hosted(App {}), 480.0, 520.0)`, and its `impl` is for
`Hosted<App, Msg>` ([an app's tests](../examples/path/7-tests/app_tests.blood)). Its page then does by itself what
the kit's `run` does after each frame.

## What a page does

| Do | With |
| --- | --- |
| click, by name (fails when no press reaches it) or id or point | `p.click_on(.Button, "Save")`, `p.click(id)`, `p.click_at(x, y)` |
| press and let go elsewhere | `p.drag(x, y, to_x, to_y)` |
| type | `p.fill("Name", "Ada")`, `p.write("text")`, `p.key(.Enter)`, `p.chord(.Char { ch: 's' }, ui.Mods { cmd: true })` |
| move the keyboard | `p.tab()`, `p.chord(.Tab, ui.Mods { shift: true })`, `p.focus(id)` |
| scroll, resize | `p.wheel(x, y, dy)`, `p.resize(w, h)` |
| let time pass, with no sleeping | `p.advance(500)`, `p.settle(2000)` |
| change state by hand | `p.app.state.n = 3; p.redraw()`, `p.send(msg)` |

| Read | With |
| --- | --- |
| the state, and every message sent | `p.app.state`, `p.app.sent` |
| a control | `p.get(.Button, "Save")` (fails saying which names there are), `testing.find(p.scene, …)` |
| words | `testing.shows(p.scene, "Saved")`, `testing.texts(p.scene)` |
| what a press would reach | `testing.hit(p.scene, x, y)`, `testing.reach(p.scene, id)` (a point where a press reaches it) |
| the Tab stops | `testing.stops(p.scene)` |
| what stands on one line | `testing.misaligned(p.scene, faces, meant)`, `testing.table(…)`: baselines, icons and heights that are off, in pixels at 1x and 2x (draw with a `FaceText`), and lines it could not look at |
| the same, of a whole window | `testing.assert_level(app, w, h, faces, meant)`, in the helper your tests open a page by: no list of views to keep |
| ink | `testing.alpha(p.scene, id)`, `ui.tokens.contrast_ratio(0x000000, 0xffffff)`, `testing.frame(p.scene)` for runs and quads |

Everything else is `p.scene`, a plain `ui.Scene`.

## What a page runs, and how it finds

A page opened with `testing.open` runs your `draw` and `on`, not your window's loop: a `prim.Root` in your state is not
given its frames, so its toasts do not time out, nor do its tooltips open or its ring move. `testing.open_app` gives
them, for the kit's `Hosted` and for a state of your own that says what its loop does (`prim.Looped`). It draws at
most eight frames for one input.

Names match exactly, and of two controls with one name the first drawn is found
(`testing.all(p.scene, .Button)` has both). Words are what is in view with any ink; a word something
opaque is painted over is still told.

## The interaction model

`p.assert_model(testing.Model {})` walks the view as a person with a keyboard and a pointer and
fails with a line for each thing that breaks the model:

    press-ring: button "Alpha" at 0,74 51x24: expected no ring after a press on it; got the ring on button "Beta" at 0,106 44x24

The rules: a control is one Tab stop (no two stops share a box); Tab reaches each once, in order; what Tab reaches is
ringed, except text (a group of an app opened with `open_app` is one stop, and a label is none); a press rings nothing, nor a key after it; a press on a control gives the
keyboard back to where typing was, unless it puts it in other text or in what it just opened; a
press let go away sends nothing, but what hovering alone sends and what is dragged by its nature (a divider, a dock's
tab, words that are selected), and of `open_app` only the app's own messages count; focus that leaves the
window is told as a blur; nothing disabled is a stop or takes a press.

Tell it what the frame cannot: `home` (where typing lives; else the first field), `drags`
(surfaces a drag belongs to), `quiet` (stops never ringed that the view does not mark
with `prim.no_ring`; an editor marked with `prim.editor_mark` is known too), `within` (an open layer's panel, held
by what is drawn in it),
`only` (some rules, for a test a rule), `part` and `parts` (a share of the stops, for the slow rules
of a large page). `p.walk(m)` returns the faults and how much was walked.
The walk puts the state back after a control that acts, so your state must be one that can be copied.

`Walked.unreached` lists what neither Tab nor a press could reach: open the page tall enough to lay everything out and assert that it is
empty. Give the walk a page of its own: it puts back your state and messages, not the keyboard nor a timer. A test stops at 30
seconds; over a large view use `only` and a test a rule.

Which rules a view can break: one-stop, tab-order, press-ring, gives-back and let-go-away.
Tab-ring, blur and disabled are what `prim` and `ui` do for every view; they are held so that a
change below is caught.

## Tests that keep their own scene

`testing.drawn(state, w, h, testing.WARM, |s, mut v| draw(s, mut v))` returns a scene;
`testing.given(mut scene, mut shell, mut state, ev, draw, on)` gives it one input (`on` a named
function). The readers above take that scene too.

## Limits

`read.blood`, and no other file here, reads what `ui` does not promise: the frame it declared and
laid out (`Scene.slab`: ids, boxes, alphas, nesting, the marks of disabled nodes), its accessibility
tree (`Scene.a11y`) and the buffers it makes for the GPU (`ui.engine.encode_gpu`, which `frame` and
`texts` read). Beyond that it walks as `prim` says a page behaves, so it shares `prim`'s limits. It
opens no window: how a view looks, and what AppKit does with a key before `ui` has it, are not tested.
