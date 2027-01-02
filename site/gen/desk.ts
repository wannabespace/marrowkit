import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { gunzipSync, gzipSync } from "node:zlib"
import { apps } from "../../release/apps.ts"
import { templates } from "../../release/templates.ts"
import { files, out, read, root, sources, there } from "./files.ts"

// What the kit draws for the site: site/desk in place of the example's main, run once. It needs a Mac
// with Blood, so what it drew, and the schema of marrow.json, is a file of the repository, site/drawn.json.gz, and the build only reads
// it: any machine with Node builds the site. The file holds the sum of all it was drawn from, and a
// build with another sum stops.
//
//   pnpm draw           draws it again
//   pnpm draw --check   draws it again and fails when the file says something else

/** A control of a frame. On the home page also what a press on it says, the state it leads to, and the line of the source that draws it. */
export type Node = { role: string; name: string; on?: true; off?: true; x: number; y: number; w: number; h: number; says?: string; to?: string; line?: number }
export type Frame = { name: string; light: string; dark: string; nodes: Node[]; lacks: string[] }
type Ink = { name: string; light: string; dark: string; light_alpha: number; dark_alpha: number }
type States = { pages: string[]; states: { key: string; page: number; nodes: Node[] }[] }
/** The path's app at one of its steps; it is dark in either theme. */
type Shot = { name: string; html: string }
/** A rule of marrow.json's schema. */
export type Rule = {
  description?: string; type: string | string[]; enum?: string[]; default?: unknown; items?: Rule
  properties?: Record<string, Rule>; required?: string[]; additionalProperties?: boolean | Rule
}
type Drawn = { sum: string; schema: Rule; style: string; inks: Ink[]; frames: Frame[]; path: Shot[]; templates: { name: string; light: string; dark: string }[] } & States
export type Key = { key: string; does: string; keys: string[]; sends: string[] }

const FILE = "site/drawn.json.gz"
const PACKAGES = ["router", "async", "edit", "hotkeys", "native", "prim", "testing", "site/snap", "devtools"]
/** The steps of the path whose app its pages show. */
const STEPS = ["3-components", "6-screens"]
/** The widest frame that stands on a page with nothing to scroll. */
const PAGE_W = 640
export const keys = JSON.parse(read("site/keys.json")) as Record<string, Key[]>

function sum(): string {
  const s = createHash("sha256")
  for (const f of ["workspace.blood", "package.lock", "site/keys.json", "site/gen/desk.ts", "release/templates.ts", "marrow/app.blood", ...files("site/desk", "site/desk-path", "site/desk-templates", "templates", "examples/tasks", "examples/path", ...PACKAGES).filter((f) => f.endsWith(".blood") && !f.endsWith("_tests.blood"))]) s.update(f).update("\0").update(read(f))
  return s.digest("hex")
}

/** What was drawn, when it was drawn from what is here now. */
export function drawn(): Drawn {
  const all = there(FILE) ? (JSON.parse(gunzipSync(readFileSync(join(root, FILE))).toString()) as Drawn) : undefined
  if (all?.sum !== sum()) throw new Error(`${FILE} was not drawn from what is here now: run "pnpm draw" in site/, on a Mac with Blood, and commit it`)
  return all
}

export function draw(): Drawn {
  const tree = join(out, "desk"), app = join(tree, "examples/tasks")
  rmSync(tree, { recursive: true, force: true })
  for (const f of [...PACKAGES, "examples/tasks"]) cpSync(join(root, f), join(tree, f), { recursive: true, filter: (at) => !at.endsWith("_tests.blood") && !at.endsWith("/.blood") && !/\/(dist|dev\.blood|marrow\.json)$/.test(at) })
  writeFileSync(join(tree, "workspace.blood"), `Workspace {\n    members: ${JSON.stringify([...PACKAGES, "examples/tasks"])}\n    ${/toolchain: "[^"]+"/.exec(read("workspace.blood"))![0]}\n}\n`)
  cpSync(join(root, "package.lock"), join(tree, "package.lock"))
  // The app as it is but for its window and what ships it; testing, which only its tests need, is a dependency here.
  for (const f of files("site/desk")) cpSync(join(root, f), join(app, f.split("/").at(-1)!))
  writeFileSync(join(app, "package.blood"), read("examples/tasks/package.blood").replace(/ *test_deps: .*\n/, "").replace(/ *Dep \{ name: "(marrow|updater)".* \}\n/g, "").replace("deps: [", 'deps: [\n        Dep { name: "testing" }\n        Dep { name: "snap" }'))
  const names = [...read("site/desk/shown.blood").matchAll(/^ +"([a-z-]+)" => (?:show|part)_/gm)].map((m) => m[1])
  const asked = Object.entries(keys).flatMap(([name, rows]) => rows.map((r) => ({ name, ...r })))
  mkdirSync(out, { recursive: true })
  const [from, to] = [join(out, "asked.json"), join(out, "answered.json")]
  writeFileSync(from, JSON.stringify({ frames: names, keys: asked.map(({ name, keys }) => ({ name, keys })) }))
  // Its lock is the repository's, less what no package here names.
  execFileSync("blood", ["pkg", "lock", "--offline"], { cwd: tree, stdio: ["ignore", "ignore", "inherit"] })
  execFileSync("blood", ["run", "examples/tasks", "--", from, to], { cwd: tree, stdio: ["ignore", "ignore", "inherit"] })
  const a = JSON.parse(readFileSync(to, "utf8")) as { inks: Ink[]; frames: (Frame & { stops: boolean })[]; sent: string[][] } & States

  // What the pages say of keys is what the components did.
  const wrong = asked.flatMap((k, i) => (JSON.stringify(a.sent[i]) === JSON.stringify(k.sends) ? [] : [`site/keys.json: ${k.name}, ${k.keys.join(" ")}: it sent ${JSON.stringify(a.sent[i])}, not ${JSON.stringify(k.sends)}`]))
  for (const f of a.frames) if (!f.name.startsWith("on-") && f.stops !== Boolean(keys[f.name])) wrong.push(`site/keys.json: Tab ${f.stops ? "stops at" : "does not stop at"} ${f.name}`)
  for (const name in keys) if (!names.includes(name)) wrong.push(`site/keys.json: there is no ${name}`)
  if (wrong.length) throw new Error(wrong.join("\n"))

  // Every frame brings the same few rules; a page needs them once.
  let style = ""
  const bare = (html: string) => { const [, css, rest] = /^<style>([\s\S]*?)<\/style>([\s\S]*)$/.exec(html)!; if (style && css !== style) throw new Error("two frames bring different rules"); style = css; return rest }
  // In the order they stand, row by row, which is the order Tab takes.
  const placed = (nodes: Node[]) => nodes.toSorted((a, b) => Math.round(a.y + a.h / 2 - b.y - b.h / 2) || a.x - b.x).map(node)
  const node = ({ on, off, says, to, ...n }: Node) => ({ ...n, ...(on && { on }), ...(off && { off }), ...(says && { says }), ...(to && { to }) })
  const all = {
    sum: sum(), inks: a.inks,
    // What the types that read a marrow.json say of it.
    schema: JSON.parse(execFileSync("blood", ["run", "boot.schema.main"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] })) as Rule,
    frames: a.frames.map(({ stops: _, light, dark, nodes, ...f }) => ({ ...f, light: bare(light), dark: bare(dark), nodes: placed(nodes) })),
    path: STEPS.flatMap((s) => walked(tree, s)).map((p) => ({ ...p, html: bare(p.html) })),
    templates: opened(join(out, "templates")).map(({ name, shots: [s] }) => ({ name, light: bare(s.light), dark: bare(s.dark) })),
    pages: a.pages.map(bare), states: a.states.map((s) => ({ ...s, nodes: placed(s.nodes) })),
  }
  return { style, ...all }
}

/** What site/desk-path draws of a step of the path. */
function walked(tree: string, step: string): Shot[] {
  const app = join(tree, "examples/path"), to = join(out, "shots.json"), member = "examples/path"
  rmSync(app, { recursive: true, force: true })
  mkdirSync(join(app, "kit"), { recursive: true })
  const put = (from: string, name: string) => writeFileSync(join(app, name), read(from).replace(/^namespace \w+/, "namespace notes"))
  // A step holds only what it changes: under it are the steps before.
  for (const f of files("examples/path").filter((f) => f.split("/")[2] <= step)) if (!/\/(main|ship)\.blood$/.test(f)) put(f, f.split("/").at(-1)!)
  for (const f of sources("examples/tasks/kit")) put(f, "kit/" + f.split("/").at(-1))
  put("site/desk/geist_text.blood", "geist_text.blood")
  put("site/desk-path/shot.blood", "main.blood")
  put(`site/desk-path/${step}.blood`, "shots.blood")
  writeFileSync(join(app, "package.blood"), read(join("site/.gen/desk/examples/tasks/package.blood")).replace(/name: "tasks"/, 'name: "notes"').replace('"tasks.main"', '"notes.main"'))
  writeFileSync(join(tree, "workspace.blood"), read("site/.gen/desk/workspace.blood").replace(/"examples\/tasks"(,"examples\/path")?/, `"examples/tasks","${member}"`))
  execFileSync("blood", ["run", member, "--", to], { cwd: tree, stdio: ["ignore", "ignore", "inherit"] })
  return JSON.parse(readFileSync(to, "utf8")) as Shot[]
}

/** The templates of `marrow new` as they open, in the sizes given (a width and a height each), or in that of their window, no wider than a page's column. */
export function opened(tree: string, sizes: number[] = []) {
  rmSync(tree, { recursive: true, force: true })
  apps(tree, "site/snap")
  return templates.map(({ name, source }) => {
    const app = join(tree, name), to = join(tree, name + ".json"), pkg = name.replaceAll("-", "_"), main = readFileSync(join(app, "main.blood"), "utf8")
    // The app as it is, but for its window.
    writeFileSync(join(app, "main.blood"), main.slice(0, main.indexOf("\npub fn main()")))
    for (const f of ["site/desk/geist_text.blood", "site/desk-templates/shot.blood"]) writeFileSync(join(app, f.split("/").at(-1)!), read(f).replace(/^namespace \w+/, "namespace " + pkg))
    rmSync(join(app, "main_tests.blood"))
    const said = join(app, "package.blood")
    writeFileSync(said, readFileSync(said, "utf8").replace(/ *test_deps: [^\]]*\]\n/, "").replace(/ *Dep \{ name: "(marrow|native|updater)".* \}\n/g, "").replace("deps: [", 'deps: [\n        Dep { name: "testing" }\n        Dep { name: "snap" }'))
    const [, w, h] = /\brun(?:_each)?\("My app", (\d+)\.0, (\d+)\.0/.exec(source)!
    execFileSync("blood", ["run", name, "--", to, ...(sizes.length ? sizes.map(String) : [String(Math.min(Number(w), PAGE_W)), h])], { cwd: tree, stdio: ["ignore", "ignore", "inherit"] })
    return { name, shots: JSON.parse(readFileSync(to, "utf8")) as { w: number; h: number; light: string; dark: string }[] }
  })
}

/** The kit's inks as custom properties, for both themes. A browser blends in sRGB where `ui` does in
    linear light, so an alpha is written as the one that lands nearest on that theme's paper. */
export function tokens(inks: Ink[]): string {
  const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const light = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)
  const srgb = (v: number) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
  const of = (theme: "light" | "dark") => {
    const paper = channels(inks.find((i) => i.name === "paper")![theme])
    return inks.map((i) => {
      const a = i[`${theme}_alpha`], ink = channels(i[theme])
      if (a === 1) return `--mk-color-${i.name}: ${i[theme]};`
      const along = ink.reduce((n, f, c) => n + (srgb(a * light(f) + (1 - a) * light(paper[c])) - paper[c]) * (f - paper[c]), 0)
      return `--mk-color-${i.name}: rgb(${ink.join(" ")} / ${(along / ink.reduce((n, f, c) => n + (f - paper[c]) ** 2, 0)).toFixed(3)});`
    }).join(" ")
  }
  return `:root, [data-theme="light"] { color-scheme: light; ${of("light")} }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { color-scheme: dark; ${of("dark")} } }
[data-theme="dark"] { color-scheme: dark; ${of("dark")} }
`
}

if (process.argv[1] === import.meta.filename) {
  const now = draw()
  if (process.argv.includes("--check")) {
    if (JSON.stringify(drawn()) !== JSON.stringify(now)) throw new Error(`${FILE} is not what the kit draws: run "pnpm draw" and commit it`)
  } else writeFileSync(join(root, FILE), gzipSync(JSON.stringify(now), { level: 9 }))
  console.log(`site: ${now.frames.length} frames and ${now.pages.length} of the home page, ${(readFileSync(join(root, FILE)).length / 1000).toFixed(1)} KB`)
}