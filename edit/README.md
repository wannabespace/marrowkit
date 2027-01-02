# edit

A text with its caret, selection and undo. The fields of MarrowKit Components stand on it; it is a part of them and may change without a word.

```blood
test "the README's draft" {
    let e = Editor {}
    e.insert("make it bold")
    e.sel = ui.doc.Selection { anchor: 8, caret: 12 }
    e.toggle_wrap("**")
    assert e.text == "make it **bold**" && e.undo() && e.text == "make it bold"
}
```
