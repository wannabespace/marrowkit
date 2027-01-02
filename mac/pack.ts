// The parts of a macOS application that Linux cannot make, made here on a Mac, once for a version of Blood:
//
//   node mac/pack.ts <folder> [<a program built on a Mac> …]
//
// It leaves the folder and beside it <folder>.tar.gz, which marrow takes with --parts.
//
// Blood's ui is drawn by four files of C and Objective-C, which only a Mac may compile, since they read Apple's headers.
// Blood compiles them here, as it does for any application, and what comes out is kept. A program is then linked from them
// on this Mac, and its own table of what it takes from macOS is read: for each name, the library. Those lines are written
// down as stubs a linker elsewhere reads. Nothing of Apple's is copied: docs/MAC-ON-LINUX.md says what is whose.
//
// Each program named after the folder adds what it takes from libSystem, so that more of Blood's std is known.
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { basename, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = realpathSync(fileURLToPath(new URL("..", import.meta.url)))
const [folder, ...programs] = process.argv.slice(2)
if (!folder || process.platform !== "darwin" || process.arch !== "arm64") { console.error("node mac/pack.ts <folder> [<program> …], on a Mac with Apple silicon"); process.exit(2) }
const out = resolve(folder)
const tmp = realpathSync(mkdtempSync(join(tmpdir(), "pack-")))
process.on("exit", () => rmSync(tmp, { recursive: true, force: true }))
const ran = (words: string[], cwd = tmp, env = process.env, input = "") => { const r = spawnSync(words[0], words.slice(1), { cwd, env, input, encoding: "utf8", maxBuffer: 1 << 28 }); return { code: r.status ?? 128, out: r.stdout ?? "", err: r.stderr ?? "" } }
const run = (words: string[], cwd = tmp, env = process.env, input = "") => { const r = ran(words, cwd, env, input); if (r.code !== 0) throw new Error(words.join(" ") + "\n" + r.out + r.err); return r.out }
const sum = (b: string | Buffer) => createHash("sha256").update(b).digest("hex")
const read = (f: string) => readFileSync(f, "utf8")

// ---- What Blood compiles, taken as it compiles it

const blood = /toolchain: "([^"]+)"/.exec(read(join(root, "workspace.blood")))![1]
const target = "arm64-apple-macosx15.0"
mkdirSync(join(tmp, "app")); mkdirSync(join(tmp, "taken"))
writeFileSync(join(tmp, "app/package.blood"), `Package {
    name: "packed"
    version: "0.1.0"
    entry: "packed.main"
    toolchain: "${blood}"
    deps: [
        Dep { name: "ui", source: .Blood, allow_ffi: true, allow_callbacks: ["blood_ui_live_relayout_cb"] }
        Dep { name: "ui.app", source: .Blood, allow_ffi: true }
    ]
}
`)
const bare = read(join(root, "marrow/bare.blood"))
writeFileSync(join(tmp, "app/main.blood"), /BARE_MAIN: str = r#"([\s\S]*?)"#/.exec(bare)![1].replaceAll("{pkg}", "packed").replaceAll("{title}", "Packed"))
// The compiler, which keeps a copy of each C file's object and the words it was made with.
writeFileSync(join(tmp, "cc"), `#!/bin/sh
/usr/bin/clang "$@" || exit
for last; do :; done
case " $* " in *" -c "*) case $last in *.c|*.m)
  to="" was=""
  for a; do [ "$was" = -o ] && to=$a; was=$a; done
  cp "$to" '${tmp}/taken/'"$(basename "$last").o"
  for a; do printf '%s\\n' "$a"; done > '${tmp}/taken/'"$(basename "$last").words" ;;
esac ;; esac
`)
chmodSync(join(tmp, "cc"), 0o755)
const clean = { ...process.env, BLOOD_CC: join(tmp, "cc"), XDG_CACHE_HOME: join(tmp, "cache"), BLOOD_CACHE_DIR: join(tmp, "cache") }
delete (clean as Record<string, string | undefined>).BLOOD_TOOLCHAIN_ACTIVE
run(["blood", "pkg", "lock"], join(tmp, "app"), clean)
run(["blood", "build", "--release", "-o", join(tmp, "packed")], join(tmp, "app"), clean)
const taken = readdirSync(join(tmp, "taken")).filter((f) => f.endsWith(".o"))
if (!taken.length) throw new Error("Blood compiled no C file: its cache had them already")

rmSync(out, { recursive: true, force: true })
mkdirSync(join(out, "objects"), { recursive: true })
const lines: string[] = []
let pkg = ""
for (const o of taken.sort()) {
  const words = read(join(tmp, "taken", o.replace(/\.o$/, ".words"))).trimEnd().split("\n")
  const source = words[words.length - 1]
  pkg = /\/pkgs\/([0-9a-f]{64})\//.exec(source)![1]
  // Of the words, those that say what is made; the rest name this machine's files.
  const flags = [...new Set(words.filter((w, i) => /^(--target=|-O|-std=|-f|-m)/.test(w) && words[i - 1] !== "-Xclang"))]
  cpSync(join(tmp, "taken", o), join(out, "objects", o))
  lines.push(`object ${o} ${sum(readFileSync(join(out, "objects", o)))} from ${sum(readFileSync(source))} ${flags.join(" ")}`)
}
run(["clang", "-c", "--target=" + target, "-O2", "-std=c17", "-Wall", "-Werror", "-o", join(out, "objects/versions.o"), join(root, "mac/versions.c")])
cpSync(join(root, "mac/cc.sh"), join(out, "clang"))
chmodSync(join(out, "clang"), 0o755)
lines.push(`object versions.o ${sum(readFileSync(join(out, "objects/versions.o")))} ours`)

// ---- What they, and Blood's std, take from macOS, and from which library

const objects = readdirSync(join(out, "objects")).map((o) => join(out, "objects", o))
const list = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean)
const undefinedIn = (f: string) => list(run(["nm", "-m", f])).filter((l) => l.includes("(undefined)")).map((l) => ({ name: / external (\S+)/.exec(l)![1], from: /\(from ([^)]+)\)/.exec(l)?.[1] ?? "", weak: l.includes("weak external") }))
const ours = new Set(objects.flatMap((o) => list(run(["nm", "-gUj", o]))))
const wanted = new Set(objects.flatMap((o) => undefinedIn(o).map((u) => u.name)).filter((n) => !ours.has(n) && !n.startsWith("_objc_msgSend$") && !n.startsWith("_blood_")))
for (const p of [join(tmp, "packed"), ...programs]) for (const u of undefinedIn(p)) if (u.from === "libSystem" || u.from === "libobjc") wanted.add(u.name)
// What the packages native, hotkeys and prim call, which is all their own: an app may use any of it.
const native = ["native", "hotkeys", "prim"].flatMap((p) => readdirSync(join(root, p)).filter((f) => f.endsWith(".blood")).map((f) => read(join(root, p, f)))).join("\n")
for (const m of native.matchAll(/^    priv fn .* = "(\w+)"$/gm)) wanted.add("_" + m[1])
// Names Blood's compiler and its std know, of which those that libSystem has are kept.
const home = join(process.env.BLOOD_HOME ?? join(process.env.HOME!, ".blood"))
const words = new Set<string>()
const reads = (f: string) => { for (const m of readFileSync(f).toString("latin1").matchAll(/[A-Za-z_][A-Za-z0-9_]{1,60}/g)) words.add(m[0]) }
for (const l of run(["find", "-L", home, "-path", `*${blood}*`, "-type", "f", "(", "-name", "blood", "-o", "-name", "std.names", ")"]).split("\n")) if (l) reads(l)
for (const w of list(read(join(root, "mac/std-names.txt")))) if (!w.startsWith("#")) words.add(w)
writeFileSync(join(tmp, "has.c"), `#include <dlfcn.h>
#include <stdio.h>
#include <string.h>
int main(void) { char l[256]; Dl_info i; while (fgets(l, 256, stdin)) { l[strcspn(l, "\\n")] = 0; void *p = dlsym(RTLD_DEFAULT, l); if (p && dladdr(p, &i) && strstr(i.dli_fname, "/usr/lib/system/")) printf("_%s\\n", l); } }
`)
run(["clang", "-o", "has", "has.c"])
for (const w of list(run([join(tmp, "has")], tmp, process.env, [...words].join("\n") + "\n"))) wanted.add(w)

const frameworks = [...new Set(list(run(["otool", "-L", join(tmp, "packed")])).flatMap((l) => /\/(\w+)\.framework\//.exec(l)?.[1] ?? []).concat([...native.matchAll(/macos: .*frameworks: \[(.*?)\]/g)].flatMap((m) => m[1].match(/\w+/g)!)))]
// What the objects call in the program they are for: Blood's own exports, which this one lacks.
const calls = [...new Set(objects.flatMap((o) => undefinedIn(o).map((u) => u.name)).filter((n) => !ours.has(n) && n.startsWith("_blood_")))].map((n) => "-Wl,-U," + n)
let names = [...wanted].filter((n) => n !== "dyld_stub_binder").sort()
for (;;) {
  writeFileSync(join(tmp, "all.s"), ".section __DATA,__data\n.p2align 3\n.globl _main\n_main:\n" + names.map((n) => `.quad "${n}"`).join("\n") + "\n")
  const r = ran(["clang", "--target=" + target, "-o", "all", "all.s", ...objects, "-Wl,-undefined,error", ...frameworks.flatMap((f) => ["-framework", f]), "-lobjc", ...calls])
  if (r.code === 0) break
  const missing = [...r.err.matchAll(/^  "([^"]+)", referenced from:/gm)].map((m) => m[1])
  if (!missing.length || missing.some((m) => !names.includes(m))) throw new Error("the names do not link:\n" + r.err)
  names = names.filter((n) => !missing.includes(n))
}

// ---- The stubs: for each library its name, its numbers and what was asked of it, as our own program states them

const libs = list(run(["otool", "-L", join(tmp, "all")])).slice(1).map((l) => /^(\S+) \(compatibility version ([\d.]+), current version ([\d.]+)\)/.exec(l)!).map((m) => ({ path: m[1], compat: m[2], current: m[3], short: basename(m[1]).replace(/\..*$/, "") }))
const table = undefinedIn(join(tmp, "all"))
const sdk = /sdk ([\d.]+)/.exec(run(["otool", "-l", join(tmp, "packed")]))![1]
for (const lib of libs) {
  const has = table.filter((u) => u.from === lib.short).map((u) => u.name).sort()
  if (!has.length) continue
  const at = lib.path.includes(".framework/") ? `System/Library/Frameworks/${lib.short}.framework/${lib.short}.tbd` : `usr/lib/${lib.short}.tbd`
  mkdirSync(join(out, "sysroot", at, ".."), { recursive: true })
  writeFileSync(join(out, "sysroot", at), `--- !tapi-tbd\ntbd-version: 4\ntargets: [ arm64-macos ]\ninstall-name: '${lib.path}'\ncurrent-version: ${lib.current}\ncompatibility-version: ${lib.compat}\nexports:\n  - targets: [ arm64-macos ]\n    symbols: [ ${has.map((n) => `'${n}'`).join(", ")} ]\n...\n`)
}
writeFileSync(join(out, "imports.txt"), table.map((u) => `${u.name} ${u.from}${u.weak ? " weak" : ""}`).sort().join("\n") + "\n")
writeFileSync(join(out, "manifest"), [`blood ${blood}`, `ui ${pkg}`, `target ${target}`, `sdk ${sdk}`, `made with ${run(["clang", "--version"]).split("\n")[0]}`, ...lines, ...run(["find", "sysroot", "-type", "f"], out).trim().split("\n").sort().map((f) => `stub ${f} ${sum(readFileSync(join(out, f)))}`)].join("\n") + "\n")
// ---- One file of it all, the same for the same parts: marrow knows it by its sum (PACK in marrow/elsewhere.blood)

const files = run(["find", ".", "-type", "f"], out).trim().split("\n").map((f) => f.slice(2)).sort()
writeFileSync(join(out, "sums"), files.map((f) => `${sum(readFileSync(join(out, f)))}  ${f}\n`).join(""))
run(["sh", "-c", "find . -exec touch -h -t 200001010000 {} +"], out)
const archive = `${out}.tar`
run(["tar", "--format", "ustar", "--uid", "0", "--gid", "0", "--uname", "", "--gname", "", "-cf", archive, "manifest", "sums", "imports.txt", "clang", ...files.filter((f) => f.includes("/"))], out, { ...process.env, COPYFILE_DISABLE: "1" })
run(["gzip", "-9nf", archive])
console.log(read(join(out, "manifest")))
console.log(`${archive}.gz ${sum(readFileSync(`${archive}.gz`))}`)
console.log(`${table.length} names of ${libs.length} libraries`)
