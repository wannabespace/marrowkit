import { createHash } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { SHARED, templates } from "./templates.ts"
import { DECLARES, fileOf, home, kit } from "./home.ts"
import { draws, first, layers, line as depOf, PACKAGES as LAYERED } from "../site/gen/layers.ts"

// What `marrow new` and `marrow add` copy into an app, in one archive: the kit, the templates and an index of
// them. marrow carries the archive's SHA-256 (marrow/kit_sum.blood) and takes no other bytes, so the two go together: after
// a change to kit/, templates/ or a component's line in site/desk/shown.blood, run
//   node release/archive.ts           writes the sum, and the archive to dist/kit/<sum>.tar
//   node release/archive.ts --check   says whether the sum is of what is here
// Serving it, which makes a commit one that people can start from: docs/SHIPPING.md, "The kit's archive".

const root = fileURLToPath(new URL("..", import.meta.url))
const read = (path: string) => readFileSync(join(root, path), "utf8")

/** The packages an app may take, in the order it takes them: Blood's that the kit is made with, then MarrowKit's. */
const PACKAGES = ["motion", "md", ...LAYERED.filter((n) => n !== "prim" && n !== "testing" && n !== "edit"), "prim", "testing"]
/** What an app lets a package reach, as all/package.blood has it. */
const caps = (name: string) => new RegExp(`name: "${name}"[^\\n]*caps: \\[([^\\]]*)\\]`).exec(read("all/package.blood"))?.[1].replace(/[. ]/g, "") || "-"

/** The C it may call, and the names it may be called back by: each a word of the index. */
const allows = (name: string) => {
  const dep = depOf(name)
  return [dep.includes("allow_ffi: true") && "ffi", ...[.../allow_callbacks: \[(.*?)\]/.exec(dep)?.[1].matchAll(/"(\w+)"/g) ?? []].map((m) => "callback:" + m[1])]
}

/** A source with its comments and the words of its strings taken out; what a string works out stays. */
const bare = (text: string) => text
  .replace(/"(?:[^"\\\n]|\\.)*"/g, (s) => [...s.matchAll(/\$\{([^}]*)\}|\$(\w+)/g)].map((m) => ` ${m[1] ?? m[2]} `).join(""))
  .replace(/\/\/.*$/gm, "")

/** What is called or named in a text: a function where it is called, a type or a constant anywhere. */
const named = (text: string) => new Set([...bare(text).matchAll(/(?<!\w|(?<!\.)\.)([A-Z]\w*|[a-z_]\w*(?=[(<]))/g)].map((m) => m[1]))

/** A template's source with the places where a new app's own words go. */
const template = (text: string) => text.replace(/^namespace app\b/, "namespace @@pkg@@").replaceAll('"My app"', '"@@title@@"').replaceAll("com.example.app", "@@id@@")

/** A template's package.blood: of the example's packages those its sources and `kit`, the sources of its components, name. */
function manifest(sources: string[], kit: string[]): string {
  const said = read("examples/tasks/package.blood"), all = bare([...sources, ...kit].join("\n"))
  const deps = [...said.matchAll(/^ *(?:test_deps: \[)?(Dep \{ name: "([\w.]+)".*?\})(?: *\],?)?$/gm)].map(([, dep, name]) => ({ name, dep }))
    // ui.app comes with ui, and updater with marrow, which no source names: ./marrow is of the commit the app has it at.
    .filter(({ name }) => ["ui.app", "marrow", "updater"].includes(name) || new RegExp(`(?<![\\w.])${name}\\.`).test(all))
    .map(({ name, dep }) => {
      if (dep.includes(".Blood")) return { name, dep }
      return { name, dep: depOf(name).replace(`"${name}"`, `"${name}", source: .Git { url: "@@url@@", rev: "@@rev@@", path: "@@path@@${name}" }`) }
    })
  const lines = (test: boolean) => deps.filter((d) => (d.name === "testing") === test).map((d) => `\n        ${d.dep}`).join("")
  return `Package {
    name: "@@pkg@@"
    version: "0.1.0"
    entry: "@@pkg@@.main"
    toolchain: "${/toolchain: "([^"]+)"/.exec(read("workspace.blood"))![1]}"
    deps: [${lines(false)}
    ]
    test_deps: [${lines(true)}
    ]
}
`
}

/** Every file of the archive by its path in it. */
export function contents(): Map<string, Buffer> {
  const from = (text: string, but = "") => [...new Set([...named(text)].map((n) => home.get(n)!).filter((f) => f && f !== but))].sort()
  const needs = new Map(kit.map((f) => [f, from(read("kit/" + f), f)]))
  const whole = (files: string[]) => { const all = new Set(files); for (const f of all) for (const n of needs.get(f)!) all.add(n); return [...all].sort() }

  const out = new Map<string, Buffer>()
  const put = (path: string, text: string | Buffer) => out.set(path, Buffer.from(text))
  for (const f of kit) put("kit/" + f, read("kit/" + f))
  for (const f of SHARED) put("templates/" + f, template(read("templates/" + f)))

  // The index: a line each, its first word what it says.
  const lines = ["blood " + /toolchain: "([^"]+)"/.exec(read("workspace.blood"))![1]]
  const shown = read("site/desk/shown.blood")
  for (const [, line, name] of shown.matchAll(/^\/\/\/ (.+)\npriv fn show_(\w+)\(/gm)) lines.push(`component ${name} ${fileOf(name)} ${line}`)
  for (const f of kit) lines.push(`file ${f} ${needs.get(f)!.join(",") || "-"} ${PACKAGES.filter((p) => new RegExp(`(?<![\\w.])${p}\\.`).test(bare(read("kit/" + f)))).join(",") || "-"}`)
  for (const name of PACKAGES) {
    const ours = LAYERED.includes(name), line = layers.flatMap((l) => l.parts).find((p) => p.code === name)?.line ?? (ours ? "inner: what others of MarrowKit stand on" : "Blood's own")
    lines.push(`package ${name} ${ours ? "kit" : "blood"} ${caps(name)} ${[name === "testing" && "test", ours && draws(name) && "window", ...(ours ? [...allows(name), ...first(name).map((n) => "after:" + n)] : [])].filter(Boolean).join(",") || "-"} ${line}`)
  }
  const shared = SHARED.map((f) => read("templates/" + f))
  for (const { name, line, source } of templates) {
    // The kit is in the app's namespace: a name of its own would keep the component with that name out of the app for good.
    for (const m of source.matchAll(DECLARES)) if (home.has(m[1])) throw new Error(`templates/${name}.blood declares ${m[1]}, as kit/${home.get(m[1])} does`)
    const sources = [source, ...shared], parts = whole(from(sources.join("\n")))
    lines.push(`template ${name} ${parts.join(",")} ${line}`)
    put(`templates/${name}.blood`, template(source))
    put(`templates/${name}.package`, manifest(sources, parts.map((f) => read("kit/" + f))))
  }
  // How an app opens its window with components in it, as the path's own does: the kit's file that does it, and the call.
  const run = /^ *(.*\brun\(.*)$/m.exec(read("examples/path/3-components/main.blood"))?.[1]
  if (!run || !home.has("run")) throw new Error("release/archive.ts: examples/path/3-components/main.blood does not open its window with the kit's run")
  lines.push(`run ${home.get("run")} ${run}`)
  put("index", lines.join("\n") + "\n")
  return out
}

/** One file's head in a ustar: a plain file, of nobody and of no time. */
function head(name: string, size: number): Buffer {
  const b = Buffer.alloc(512)
  if (Buffer.byteLength(name) > 100) throw new Error(`${name} is too long a name for the archive`)
  const octal = (n: number, at: number, digits: number) => b.write(n.toString(8).padStart(digits, "0"), at)
  b.write(name, 0)
  octal(0o644, 100, 7); octal(0, 108, 7); octal(0, 116, 7); octal(size, 124, 11); octal(0, 136, 11)
  b.fill(" ", 148, 156)
  b.write("0", 156); b.write("ustar\0" + "00", 257)
  octal(b.reduce((n, x) => n + x, 0), 148, 6)
  b[154] = 0
  return b
}

/** The archive's bytes, the same from the same files, and their sum. */
export function archive(): { bytes: Buffer; sum: string } {
  const parts = [...contents()].flatMap(([name, body]) => [head(name, body.length), body, Buffer.alloc((512 - (body.length % 512)) % 512)])
  const bytes = Buffer.concat([...parts, Buffer.alloc(1024)])
  return { bytes, sum: createHash("sha256").update(bytes).digest("hex") }
}

const SUM = "marrow/kit_sum.blood"
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { bytes, sum } = archive()
  if (process.argv.includes("--check")) {
    if (!read(SUM).includes(`"${sum}"`)) { console.error(`${SUM} is not the sum of the kit that is here: node release/archive.ts`); process.exit(1) }
  } else {
    writeFileSync(join(root, SUM), `namespace marrow

// Written by release/archive.ts, which makes the archive this is the sum of.

/// The SHA-256 of the archive \`marrow new\` and \`marrow add\` copy from.
const KIT_SUM: str = "${sum}"
`)
    const to = join(root, "dist/kit", sum + ".tar")
    mkdirSync(dirname(to), { recursive: true })
    writeFileSync(to, bytes)
    console.log(`${to}\n${bytes.length} bytes`)
  }
}
