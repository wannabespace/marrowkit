# snap

Draws a window as static HTML, with no window open. The pictures of the site are made with it; it is a tool of this repository.

```blood
test "the README's picture" {
    let scene = still(0u64, 320.0, 200.0, mono_text(), { (n: u64, mut v: ui.View<u64>) -> () => v.label("Count $n") })
    assert page(scene, Options { title: "Counter", font: MONO }).as_str().contains("Count 0")
}
```

`audit(scene, options)` names what the page cannot show as the window does. It does not name squircle corners, letter spacing, equal-width digits,
`group_opacity` and motion. Text is set in the browser's own font, and only what the viewport shows is written. `page.blood` reads what `ui` does not
promise, so an upgrade of Blood can break it.
