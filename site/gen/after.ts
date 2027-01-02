import { copyFileSync, existsSync, readFileSync, realpathSync } from "node:fs"
import { join } from "node:path"
import { gzipSync } from "node:zlib"
import { HEADERS } from "../host.ts"
import { contents } from "../../release/archive.ts"
import type { DrawnPage } from "./draw.ts"
import { base, files, installers, read, root, site, sources } from "./files.ts"
import { items } from "./blood.ts"
import { inner } from "./components.ts"
import { ADD, PACKAGES, REV, repo } from "./layers.ts"
import { homeOf } from "./packages.ts"
import { anchors } from "./page.ts"
import { taken } from "./props.ts"
import { picture } from "./picture.ts"

// What must hold of the built files, before any browser opens them. Every fault is said, then the build fails.

const dist = join(root, "site/dist/client")
copyFileSync(join(root, picture), join(dist, "picture.png"))
const built = new Set(files("site/dist/client").map((f) => f.slice("site/dist/client".length)))
const wrong: string[] = []
const must = (ok: unknown, why: string) => { if (!ok) wrong.push(why) }

const pages = files("site/.gen/pages").map((f) => JSON.parse(read(f)) as DrawnPage)
const paths = new Set(pages.map((p) => p.path))
const file = (path: string) => (path === "/" ? "/index" : path) + ".html"
const text = (f: string) => (existsSync(dist + f) ? readFileSync(dist + f, "utf8") : "")
const html = new Map(pages.map((p) => [p.path, text(file(p.path))]))
const twin = new Map(pages.map((p) => [p.path, text(file(p.path).replace(".html", ".md"))]))

// Every thing has a page: this asks the repository itself and not the generator.
const said = new Set(pages.filter((p) => p.path.startsWith("/components/")).flatMap((p) => p.blocks.flatMap((b) => ("h" in b ? [b.text] : "items" in b ? [...b.items.flatMap((i) => i.names), ...b.also].map((n) => n.name) : []))))
for (const f of sources("kit")) for (const [, name] of read(f).matchAll(/^pub (?:fn|struct|enum|const|trait|type) ([\w.]+)/gm)) must(said.has(name) !== inner.has(name.split(".")[0]), said.has(name) ? `${f}: ${name} is only the kit's own, and is on a page` : `${f}: ${name} is on no page`)
for (const [, name] of read("workspace.blood").split("grants:")[0].matchAll(/"(\w+)"/g)) must(["all", "boot", "seal", "edit", "snap"].includes(name) || paths.has(name === "marrow" ? "/marrow" : homeOf(name)), `${name} has no page`)
// A component's page names the file `marrow add` says it is in.
const index = contents().get("index")!.toString()
for (const [, name, file] of index.matchAll(/^component (\w+) (\S+)/gm)) must(twin.get("/components/" + name.replaceAll("_", "-"))?.includes(`It is \`kit/${file}\``), `${name}: its page does not say that it is kit/${file}`)
// And every parameter, field and value has words of its own: a table with an empty cell is no reference, nor one that says a thing twice, or half of it.
// Outside the kit it is asked of parameters.
for (const f of sources("kit", ...PACKAGES, "marrow")) for (const i of items(f)) {
  const rows = taken(i)?.rows ?? [], words = rows.map((r) => r.does).filter((w) => w && !w.startsWith("See "))
  if (i.doc && (f.startsWith("kit/") || (rows.length && taken(i)!.head === "Parameter"))) for (const r of rows) must(r.does, `${f}: ${r.name} of ${i.name} has no words`)
  for (const r of rows) must(!r.does || /[.!?]["')]*$/.test(r.does), `${f}: ${r.name} of ${i.name} stops in the middle: "${r.does}"`)
  must(new Set(words).size === words.length, `${f}: two of what ${i.name} takes have the same words`)
}

// The list of all a package has goes by the name code calls it. Every other page's title is words with a capital. A library has one
// name: its page's title is what code calls it.
for (const { path, title } of pages) if (path.endsWith("/all")) must(title === path.split("/")[2] + " reference", `${path}: "${title}" is not its package's name`)
else must(/^\p{Lu}/u.test(title) && !/[`_]/.test(title), `${path}: "${title}" is a name of code, or begins with no capital`)
for (const { path, title, code } of pages) if (code && (/^\/packages\/\w+$/.test(path) || path === "/system" || path === "/marrow")) must(title.toLowerCase() === code, `${path}: "${title}" is a second name for ${code}`)

// A page is behind one door and in one group. The bar marks that door on it, the list beside it is that door's alone, and the
// bar's panels, with no script, are links to each door.
const place = new Map<string, string>()
const { side, doors } = JSON.parse(read("site/.gen/site.json")) as { doors: { name: string; to: string; out?: true; menu?: { links: { to: string }[]; foot?: { link: { to: string } } } }[]; side: { name: string; to: string; groups: { pages: { path: string; under?: true }[] }[] }[] }
must(doors.length <= 4, `${doors.length} doors in the bar`)
for (const d of doors) for (const l of [...(d.menu?.links ?? []), ...(d.menu?.foot ? [d.menu.foot.link] : [])]) must(paths.has(l.to), `the bar's ${d.name} names ${l.to}, which is no page`)
for (const s of side) for (const p of s.groups.flatMap((g) => g.pages)) { must(!place.has(p.path), `${p.path} is in two groups`); place.set(p.path, s.name) }
const under = new Set(side.flatMap((s) => s.groups.flatMap((g) => g.pages.filter((p) => p.under).map((p) => p.path))))
for (const { path } of pages) {
  const nav = (name: string) => [...(new RegExp(`<nav class="${name}"[^>]*>(.*?)</nav>`, "s").exec(html.get(path)!)?.[1] ?? "").matchAll(/<a ([^>]*)>([^<]*)/g)].map((m) => ({ to: /href="([^"]*)"/.exec(m[1])![1].slice(base.length), on: m[1].includes("aria-current="), name: m[2] }))
  const section = side.find((s) => s.name === place.get(path))
  must(section || path === "/", `${path} is behind no door`)
  must(nav("bar-plain").map((a) => a.name).join() === doors.map((d) => d.name).join(), `${path}: the bar has not the doors`)
  must(nav("bar-plain").filter((a) => a.on).map((a) => a.name).join() === (section?.name ?? ""), `${path}: the bar does not mark where it is`)
  if (section) must(nav("side").map((a) => a.to).join() === section.groups.flatMap((g) => g.pages.filter((p) => !p.under).map((p) => p.path)).join(), `${path}: the list beside it is not that of ${section.name}`)
  if (section) must(nav("side").filter((a) => a.on).length === (under.has(path) && !path.endsWith("/all") ? 0 : 1), `${path}: the list beside it does not mark it`)
}

// A library's line names a commit, the same on every page: the one marrow pins.
must(/^[0-9a-f]{40}$/.test(REV), `a library's line names no commit ("${REV}"): build in a clone, or say MARROWKIT_REV`)
for (const [p, t] of twin) for (const [, rev] of t.matchAll(/^blood pkg add https:\S+ --path=\w+ (\S+)/gm)) must(rev === `--rev=${REV}`, `${p}: a library's line names ${rev}, not the one commit`)

// `marrow add` brings components alone, and marrow has no command for packages: a library comes by Blood's own, wherever a page, its
// Markdown, the search or llms.txt says how. A page's words in the search are each there once, so they are no sentence to read.
// Devtools is a component, whose library by the same name it brings.
const libraries = ["marrow", ...PACKAGES.filter((n) => n !== "devtools")]
for (const [from, said] of [...[...html].map(([p, t]) => [p, t.replace(/<[^>]+>/g, "")]), ...[...twin].map(([p, t]) => [p + ".md", t]), ["/llms.txt", text("/llms.txt")], ["/search.json", text("/search.json").replace(/"x":"[^"]*"/g, "")]]) {
  must(!/marrow pkg\b/.test(said), `${from}: "marrow pkg": packages are Blood's, by blood pkg`)
  for (const [, names] of said.matchAll(new RegExp(`${ADD}((?: [a-z][\\w-]*)+)`, "g"))) for (const n of names.trim().split(" ")) must(!libraries.includes(n), `${from}: "${ADD} ${n}", and ${n} is a library: it comes by blood pkg add`)
}

// A command a page shows is one that marrow has.
const verbs = new Set([...read("marrow/help.blood").matchAll(/Command \{ name: "([\w-]+)/g), ...read("marrow/outside.blood").matchAll(/^ {8}"(\w+)" =>/gm)].map((m) => m[1]))
for (const f of files("site/pages")) for (const [, word] of read(f).matchAll(/^(?:[\w./]*\/)?marrow (\w+)/gm)) must(verbs.has(word), `${f}: marrow has no command ${word}`)

// A page's text is in its file, for a reader with no JavaScript, and its twin beside it.
for (const p of pages) {
  must(html.get(p.path), `${p.path} was not built`)
  must(!html.get(p.path)!.includes('<div hidden id="S:'), `${p.path} holds a part that only a script would show`)
  for (const b of p.blocks) if ("html" in b) must(html.get(p.path)!.includes(b.html), `${p.path} is without its words: ${b.html.slice(0, 80)}`)
  must(twin.get(p.path), `${p.path} has no Markdown twin`)
}
const llms = text("/llms.txt"), found = new Set((JSON.parse(text("/search.json")) as { p: string }[]).map((s) => s.p))
for (const p of pages) {
  must(llms.includes(`(${site}${p.path === "/" ? "/index" : p.path}.md)`), `llms.txt does not name ${p.path}`)
  for (const b of p.blocks.flatMap((b) => ("columns" in b ? b.columns.flat() : [b]))) for (const { id } of anchors(b)) must(found.has(`${p.path}#${id}`), `the search has no ${p.path}#${id}`)
}

// Every link leads somewhere: a page and its anchor, or a file.
const ids = new Map([...html].map(([path, t]) => [path, new Set([...t.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))]))
const outside = new Set<string>()
/** A link into this repository, held to the files that are here: a file of its main branch, and in a document the heading. */
const ours = (from: string, to: string, u: URL) => {
  const [, path] = /^\/(?:blob|tree|raw)\/main\/(.+)$/.exec(decodeURIComponent(u.pathname.slice(new URL(repo).pathname.length)).replace(/\/$/, "")) ?? []
  if (!path) return must(/\/(releases|issues)(\/|$)/.test(u.pathname), `${from}: ${to} names no file of the main branch`)
  must(here(path), `${from}: ${to}: there is no ${path}`)
  if (u.hash && here(path) && path.endsWith(".md")) must(headings(path).includes(decodeURIComponent(u.hash.slice(1))), `${from}: ${to} has no such heading`)
}
/** Whether a file or a folder is here, by its very letters: a Mac's disk takes others for the same. */
const here = (path: string) => { try { return realpathSync.native(join(root, path)) === join(realpathSync.native(root), path) } catch { return false } }
/** A document's headings as GitHub makes addresses of them. */
const headings = (path: string) => read(path).split("\n").filter((l) => /^#+ /.test(l)).map((l) => l.replace(/^#+ /, "").toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-"))
const lead = (from: string, to: string) => {
  const u = new URL(to.replaceAll("&amp;", "&"), site + from)
  if (u.href.startsWith(repo + "/")) return ours(from, to, u)
  if (u.origin !== new URL(site).origin) return void outside.add(u.origin)
  must(u.pathname === base || u.pathname.startsWith(base + "/"), `${from}: ${to} is not under ${base}`)
  const path = decodeURIComponent(u.pathname.slice(base.length)) || "/"
  if (paths.has(path)) must(!u.hash || ids.get(path)!.has(decodeURIComponent(u.hash.slice(1))), `${from}: ${to} has no such anchor`)
  else must(built.has(path), `${from}: ${to} leads nowhere`)
}
for (const [path, t] of html) for (const m of t.replace(/<script[\s\S]*?<\/script>/g, "").matchAll(/ (?:href|src|content)="((?:\/|#|https?:)[^"]*)"/g)) lead(path, m[1])
for (const [path, t] of twin) for (const m of t.replace(/^(`{3,})[\s\S]*?^\1$/gm, "").replace(/`[^`\n]*`/g, "").matchAll(/\]\(([^)\s]+)\)/g)) lead(path, m[1])
// The host in production is told the same by site/vercel.json. What followed a name that changed follows the new one.
const told = JSON.parse(read("site/vercel.json")) as { redirects: { source: string; destination: string }[]; headers: { headers: { key: string; value: string }[] }[] }
for (const r of told.redirects) { must(paths.has(r.destination.replace(/\/:rest\*$/, "")), `vercel.json: ${r.source} is sent to ${r.destination}, which is no page`); must(!paths.has(r.source), `vercel.json: ${r.source} is a page, and is sent away`) }
must(JSON.stringify(told.headers[0].headers.map((h) => [h.key, h.value])) === JSON.stringify(Object.entries(HEADERS)), "vercel.json: its headers are not host.ts's")

// No page gives a command that would fetch nothing.
if (!installers.length) for (const [path, t] of [...html, ...twin]) must(!/\/install\.(sh|ps1)\b/.test(t), `${path} names an installer that is not there`)

// A colour no theme has would be none at all. These the bar's panel is given as it opens, by UI SDK.
const SET = ["--available-height", "--viewport-width", "--viewport-height", "--transform-origin"]
const styles = [...built].filter((f) => f.endsWith(".css")).map(text).join("\n")
for (const [, name] of styles.matchAll(/var\((--[\w-]+)\)/g)) must(SET.includes(name) || new RegExp(`${name}\\s*:`).test(styles), `site.css: nothing sets ${name}`)

// What a page weighs. The figures are printed, and the limits are what they were with a tenth more.
const gz = (f: string) => gzipSync(readFileSync(dist + f)).length
const kb = (n: number) => (n / 1000).toFixed(1) + " KB"
// The bar's menu, which opens and places its panel, is 55 KB of the JavaScript.
const LIMITS = { js: 210_000, css: 12_000, html: 20_000 }
for (const path of ["/", "/components/button"]) {
  const now = { js: 0, css: 0, html: gz(file(path)) }
  for (const f of new Set([...html.get(path)!.matchAll(/(?:href|src)="([^"]*\/assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1].slice(base.length)))) now[f.endsWith(".js") ? "js" : "css"] += gz(f)
  console.log(`site: ${path} loads ${kb(now.html)} of HTML, ${kb(now.css)} of CSS and ${kb(now.js)} of JavaScript, gzipped`)
  for (const k of ["js", "css", "html"] as const) must(now[k] <= LIMITS[k], `${path}: ${kb(now[k])} of ${k} is over its ${kb(LIMITS[k])}`)
}
console.log(`site: the first touch of the app on the home page adds its other states, ${kb(gz("/states.json"))}`)
console.log(`site: ${pages.length} pages; links out, not followed: ${[...outside].sort().join(", ")}`)
if (wrong.length) { console.error([...new Set(wrong)].map((w) => "site: " + w).join("\n")); process.exit(1) }
