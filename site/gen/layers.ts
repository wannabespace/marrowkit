import { execFileSync } from "node:child_process"
import { files, read, root, there } from "./files.ts"

// What MarrowKit is made of, a layer over another: release/archive.ts says each package by its line here. What each needs is the table of docs/PACKAGES.md, and how a
// package is taken alone is all/package.blood: a package in no layer, or in two, stops the build.

export type Layer = { id: string; name: string; line: string; only?: string; on: string[]; parts: { name: string; code?: string; to: string; line: string }[] }

/** The packages are the members of the workspace that have a README of their own; seal is a program of a signer's, which no app takes. */
const all = [...read("workspace.blood").split("grants:")[0].matchAll(/"(\w+)"/g)].map((m) => m[1]).filter((n) => there(`${n}/README.md`) && n !== "seal")
/** Those an app may fetch. marrow is a command, with a page of its own. */
export const PACKAGES = all.filter((n) => n !== "marrow")
/** Those only MarrowKit itself stands on: they have no page. */
const INNER = ["edit", "snap", "devtools"]
/** Those an app's author calls. */
export const OFFERED = PACKAGES.filter((n) => !INNER.includes(n))
const pkg = (code: string, line: string) => ({ name: code, code, to: "/packages/" + code, line })
const LAYERS: Omit<Layer, "on">[] = [
  { id: "release", name: "Release", line: "Turns the app into one people download.", only: "your app exists and has to be shipped", parts: [
    { name: "marrow", code: "marrow", to: "/marrow", line: "the command that builds and signs" }, pkg("updater", "a new version comes by itself"), pkg("native", "finds the fonts inside it"),
    { name: "MarrowKit Release", to: "/release", line: "signs it and delivers it" },
  ] },
  { id: "app", name: "Your app", line: "Your state and your screens.", parts: [{ name: "Notes", to: "/install", line: "the app the path builds" }] },
  { id: "components", name: "Components", line: "Buttons, menus, tables, drawn. You copy the files and own them.", only: "you want controls that are finished", parts: [{ name: "All components", code: "kit", to: "/components", line: "a folder in your app" }] },
  { id: "behaviour", name: "Behaviour", line: "How controls act, with no look.", only: "you draw every control yourself", parts: [pkg("prim", "keyboard, menus, lists, dragging"), pkg("hotkeys", "shortcuts, the same on every keyboard")] },
  { id: "core", name: "State and data", line: "What the app knows, with no window.", only: "your program has no window", parts: [
    pkg("async", "what is loaded from elsewhere"), pkg("router", "screens, and the way back"), pkg("form", "when an error shows"),
  ] },
  { id: "tests", name: "Tests", line: "Work a screen with no window open.", only: "you test a window made on Blood's ui", parts: [pkg("testing", "presses, types and reads")] },
  { id: "blood", name: "Blood", line: "The language, its windows and its drawing. Not ours.", parts: [{ name: "Windows and drawing", code: "ui", to: "https://github.com/anomalyco/blood", line: "a package of Blood" }] },
]

/** What the table of docs/PACKAGES.md says a package needs. */
const needs = (name: string) => [...(new RegExp(`^\\| \\[${name}\\]\\(.* \\| ([^|]+) \\|$`, "m").exec(read("docs/PACKAGES.md"))?.[1] ?? "").matchAll(/`([\w.]+)`/g)].map((m) => m[1])

export const layers: Layer[] = LAYERS.map((l) => {
  const mine = l.parts.map((p) => p.code ?? p.name)
  const on = [...new Set(mine.flatMap(needs).filter((n) => !mine.includes(n)).map((n) => LAYERS.find((l) => l.parts.some((p) => p.code === n && p.to.startsWith("/packages/")))?.name ?? "Blood"))].filter((n) => n !== l.name)
  return { ...l, on: on.sort((a, b) => Number(b === "Blood") - Number(a === "Blood")) }
})
for (const n of all) if (!INNER.includes(n)) if (layers.flatMap((l) => l.parts).filter((p) => p.code === n).length !== 1) throw new Error(`gen/layers.ts: ${n} is not in one layer`)

/** The address packages are fetched from, as the manifest of docs/PACKAGES.md has it. */
const url = /source: \.Git \{ url: "(https:[^"]+)"/.exec(read("docs/PACKAGES.md"))![1]
/** The repository's page. */
export const repo = url.replace(/\.git$/, "")
const lines = read("all/package.blood").split("\n").map((l) => l.trim())
/** The Dep an app writes for a package: all/package.blood's, with the C names the package is called back by. Blood asks those of who fetches it, and refuses them in a workspace. */
export function line(name: string): string {
  const said = lines.find((l) => l.startsWith(`Dep { name: "${name}"`))!
  const back = files(name).filter((f) => f.endsWith(".blood")).flatMap((f) => [...read(f).matchAll(/^@c_fn\("(\w+)"\)/gm)].map((m) => `"${m[1]}"`))
  return back.length ? said.replace("allow_ffi: true", `allow_ffi: true, allow_callbacks: [${back.join(", ")}]`) : said
}
export const draws = (name: string) => /name: "ui"/.test(read(`${name}/package.blood`))
/** MarrowKit's packages a package stands on, each before what stands on it. */
function under(name: string, seen: string[] = []): string[] {
  for (const [, on] of read(`${name}/package.blood`).split("test_deps")[0].matchAll(/name: "(\w+)"/g)) if (all.includes(on) && on !== name && !seen.includes(on)) { under(on, seen); seen.push(on) }
  return seen
}
/** marrow's command that brings a component into an app. */
export const ADD = "marrow add"
/** The command that brings one package, run in the app's folder: Blood's own, with what the app must allow the package. Blood has no
    registry of packages yet, so it is the whole address; marrow has no command for it, since Blood has one. */
/** The commit a library's line names, said here and nowhere else: the one marrow adds components at, so an app has one copy of each
    package. Until a marrow is out that pins a commit of its own, that is the commit the site is built of. */
export const REV = process.env.MARROWKIT_REV || process.env.VERCEL_GIT_COMMIT_SHA || head()
/** The commit this tree is at. A copy with no history has none to name, and says so: the build of the site refuses that (gen/after.ts). */
function head(): string { try { return execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim() } catch { return "<commit>" } }
export function add(name: string): string {
  const said = line(name), caps = /caps: \[([^\]]*)\]/.exec(said)?.[1].replace(/[. ]/g, "")
  return [`blood pkg add ${url} --path=${name} --rev=${REV}`, caps && `--caps=${caps}`, said.includes("allow_ffi: true") && "--allow-ffi", ...[.../allow_callbacks: \[(.*?)\]/.exec(said)?.[1].matchAll(/"(\w+)"/g) ?? []].map((m) => `--allow-callback=${m[1]}`), name === "testing" && "--test"].filter(Boolean).join(" ")
}
/** MarrowKit's packages that call C among those a package stands on. Blood has the app itself allow that, so each is added before it:
    release/archive.ts says so to marrow in the same words, "after:". */
export const first = (name: string) => under(name).filter((n) => line(n).includes("allow_ffi: true"))
/** What gives a Blood program a window, as marrow says it to an app that has none. */
const ADD_UI = /^priv const ADD_UI: str = "(.+)"$/m.exec(read("marrow/add.blood"))![1]
/** Every line that brings a package into an app with nothing of MarrowKit, in marrow's order: the window where the package draws,
    what calls C under it, then itself. A line for what the app has changes nothing. */
export const whole = (name: string) => [...(draws(name) ? [ADD_UI] : []), ...[...first(name), name].map(add)]
/** What it writes in `deps`. */
export function dep(name: string): string {
  return line(name).replace(`"${name}"`, `"${name}", source: .Git { url: "${repo}", rev: "${REV}", path: "${name}" }`)
}
