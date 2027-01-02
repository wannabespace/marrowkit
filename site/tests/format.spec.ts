import { expect, test } from "@playwright/test"
import { readFileSync } from "node:fs"
import { coloured } from "../gen/draw.ts"
import { files, read } from "../gen/files.ts"
import { format, tokens, WIDTH } from "../gen/format.ts"

test.skip(({ browserName }) => browserName !== "chromium", "it asks no browser")

const cases: Record<string, [string, string]> = {
  "what is short stays on one line": ["pub fn half(x: f32) -> f32 { x / 2.0 }", "pub fn half(x: f32) -> f32 { x / 2.0 }"],
  "a long call goes an argument a line, its closing bracket on its own": [
    'button(mut v, "save", "Save the changes", .Outline, .Default, State {}, .Some(does(Act.Save)), t)',
    'button(\n    mut v,\n    "save",\n    "Save the changes",\n    .Outline,\n    .Default,\n    State {},\n    .Some(does(Act.Save)),\n    t\n)'],
  "a closure opens after its parameters, a statement a line": [
    'v.row("line", ui.Box { gap: 8.0, w: .Fill }) { mut v => v.text("name", task.title.clone()); v.spacer("gap", .Fill, .Hug) }',
    'v.row("line", ui.Box { gap: 8.0, w: .Fill }) { mut v =>\n    v.text("name", task.title.clone());\n    v.spacer("gap", .Fill, .Hug)\n}'],
  "a closure of two parameters keeps them on its line": [
    'card(mut v, "people", t, title: "People", about: "Who may open the folder", wide: true) { mut v, _w => labelled(mut v, "who", "Name", t) { mut v => field(mut v, "who", t) } }',
    'card(\n    mut v,\n    "people",\n    t,\n    title: "People",\n    about: "Who may open the folder",\n    wide: true\n) { mut v, _w =>\n    labelled(mut v, "who", "Name", t) { mut v => field(mut v, "who", t) }\n}'],
  "if and its elses open together": [
    'let kind = if chosen.is_empty() { Kind.Nothing } else if chosen.len() == 1 { Kind.One } else { Kind.Many }',
    'let kind = if chosen.is_empty() {\n    Kind.Nothing\n} else if chosen.len() == 1 {\n    Kind.One\n} else {\n    Kind.Many\n}'],
  "a condition breaks before its loosest operator, and its block stands apart": [
    'if first.is_ready() && second.is_ready() && (third.is_ready() || fourth.is_ready()) && open { go() }',
    'if first.is_ready()\n    && second.is_ready()\n    && (third.is_ready() || fourth.is_ready())\n    && open\n{\n    go()\n}'],
  "the arms of a match stand a line each": [
    'match msg { .Add { title } => a.tasks.push(Task { title }), .Remove { id } => a.drop(id), .None => {} }',
    'match msg {\n    .Add { title } => a.tasks.push(Task { title }),\n    .Remove { id } => a.drop(id),\n    .None => {}\n}'],
  "strings and comments are kept to the byte": [
    'let s = "a  ${ if x { "}" } else { "//" } }  b" // why:  two  spaces',
    'let s = "a  ${ if x { "}" } else { "//" } }  b" // why:  two  spaces'],
  "a line a person broke stays broken, and one that is empty stays": ["struct P {\n  a: u64,\n\n  b: u64\n}", "struct P {\n    a: u64,\n\n    b: u64\n}"],
  "an impl stays on its line": ["impl Route for Screen {\n    fn path(r: Screen) -> str { r.0 }\n}", "impl Route for Screen {\n    fn path(r: Screen) -> str { r.0 }\n}"],
  "a manifest's list has no commas": ['deps: [\n  Dep { name: "rx" }\n  Dep { name: "ui" }\n]', 'deps: [\n    Dep { name: "rx" }\n    Dep { name: "ui" }\n]'],
  "what is not Blood comes back as it was": ["a ) b   (", "a ) b   ("],
}
for (const [name, [from, to]] of Object.entries(cases)) test("Blood is laid out: " + name, () => expect(format(from)).toBe(to))

test("every Blood file of the repository is the same code laid out, and laid out again nothing moves", () => {
  const all = files("kit", "examples", "prim", "router", "async", "form", "edit", "hotkeys", "testing", "site/snap", "marrow", "updater", "native", "site/desk").filter((f) => f.endsWith(".blood"))
  expect(all.length).toBeGreaterThan(200)
  const same = (t: string) => tokens(t).map((k) => k.s)
  let over = 0, lines = 0
  for (const f of all) {
    const from = read(f), out = format(from)
    expect(same(out), f).toEqual(same(from))
    expect(format(out), f).toBe(out)
    for (const l of out.split("\n")) { lines++; if (l.length > WIDTH && !/"|\/\//.test(l)) over++ }
  }
  // A long name after a long name has nowhere to break.
  expect(over / lines).toBeLessThan(0.005)
})

test("every kind of word has its ink", () => {
  const ink = (code: string, lang = "blood") => Object.fromEntries([...coloured(code, lang).join("\n").matchAll(/<span class="(\w)">([^<]*)<\/span>/g)].map((m) => [m[2].trim(), m[1]]))
  expect(ink('@inline\npub fn save(a: App) -> u64 needs { std.sys.Fs } { a.on(.Done, "x ${n(1)} y") } // so')).toMatchObject({ "@inline": "a", "pub fn": "k", save: "f", App: "t", u64: "t", needs: "k", on: "f", ".Done": "n", n: "f", "1": "n", "// so": "c" })
  expect(ink('let x: Vec<Id> = provide .None { move e => e }')).toMatchObject({ let: "k", Vec: "t", Id: "t", provide: "k", ".None": "n", move: "k" })
  expect(ink("git clone x # so", "sh")).toMatchObject({ git: "f", "# so": "c" })
  expect(ink("- a\n+ b", "diff")).toMatchObject({ "- a": "a", "+ b": "s" })
  expect(ink('{ "a": 1 }', "json")).toMatchObject({ "1": "n" })
  expect(ink("on: push # so", "yaml")).toMatchObject({ "# so": "c" })
})

test("every ink is 4.5 to 1 on the paper of code, light and dark", () => {
  const light = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((n, c, i) => n + c * [0.2126, 0.7152, 0.0722][i], 0)
  // The look says its colours once for light, and for dark twice: as the system's, and as the one chosen.
  const look = read("site/look/look.css"), papers = [...look.matchAll(/--card: (#\w{6})/g)].map((m) => light(m[1])), sets = [...look.matchAll(/^\s*(--ink-c: .*)$/gm)].map((m) => [...m[1].matchAll(/--ink-(\w): (#\w{6})/g)])
  expect([papers.length, sets.length]).toEqual([3, 3])
  sets.forEach((inks, i) => {
    expect(inks.map((m) => m[1]).sort().join("")).toBe("acfknst")
    for (const [, name, hex] of inks) { const [a, b] = [light(hex), papers[i]].sort((x, y) => y - x); expect((a + 0.05) / (b + 0.05), name + " " + hex).toBeGreaterThan(4.5) }
  })
})
