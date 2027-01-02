import { spawn } from "node:child_process"
import { existsSync } from "node:fs"
import { after, done, forget, holds, installed, join, mkdirSync, ran, read, root, run, same, tmp, writeFileSync } from "./lib.ts"

// Any Blood app, with nothing of MarrowKit's components: one written here on Blood's own ui is given marrow by marrow new .,
// and one is made by marrow new --bare. Both are released, and opened from their bundles until their window
// stands on the screen.
//   node proof/bare.ts <address of a Git repository of this tree> <its commit>

const [url, rev] = process.argv.slice(2)
if (!url || !rev) throw new Error("proof/bare.ts needs a repository's address and a commit")
const { env, marrow } = installed(url, rev)
const readme = read(join(root, "docs/MARROW.md"))
const section = readme.split("## Adding it to an app\n")[1]?.split("\n## ")[0] ?? ""
const steps = [...section.matchAll(/^```(?:sh|blood fragment)\n([^]*?)^```$/gm)].map((m) => m[1].trim().split("\n"))
same("the README's way is one command, and by hand two lines", steps.map((s) => s.length), [1, 2])
const pin = /toolchain: "[^"]+"/.exec(read(join(root, "workspace.blood")))![0]

// What windows a process has on the screen, by their size: no permission is asked for that.
writeFileSync(join(tmp, "windows.c"), `#include <ApplicationServices/ApplicationServices.h>
int main(int n, char **a) {
  CFArrayRef all = CGWindowListCopyWindowInfo(kCGWindowListOptionOnScreenOnly, kCGNullWindowID);
  for (CFIndex i = 0; i < CFArrayGetCount(all); i++) {
    CFDictionaryRef w = CFArrayGetValueAtIndex(all, i);
    int pid = 0, layer = 1; CGRect r;
    CFNumberGetValue(CFDictionaryGetValue(w, kCGWindowOwnerPID), kCFNumberIntType, &pid);
    CFNumberGetValue(CFDictionaryGetValue(w, kCGWindowLayer), kCFNumberIntType, &layer);
    CGRectMakeWithDictionaryRepresentation(CFDictionaryGetValue(w, kCGWindowBounds), &r);
    if (pid == atoi(a[1]) && layer == 0) printf("%.0f %.0f\\n", r.size.width, r.size.height);
  }
}
`)
run(["clang", "-framework", "ApplicationServices", "-o", "windows", "windows.c"])

/** Starts the bundle's program. macOS notes an application with a window as it starts, so that is taken back. */
async function opens(bundle: string, program: string, wide: number) {
  const app = spawn(join(bundle, "Contents/MacOS", program), [], { cwd: "/", stdio: "ignore" })
  after(() => app.kill("SIGKILL"))
  let seen = ""
  for (let i = 0; i < 100 && !seen && app.exitCode === null; i++) {
    await new Promise((f) => setTimeout(f, 100))
    seen = run([join(tmp, "windows"), String(app.pid)]).trim()
  }
  const lived = app.exitCode === null && app.signalCode === null
  const ended = new Promise((f) => app.once("exit", f))
  app.kill("SIGKILL")
  if (lived) await ended
  holds("its window stands on the screen", lived && seen.startsWith(wide + " "), "exit " + app.exitCode + ", windows: " + seen)
}

async function released(app: string, name: string, program: string, wide: number) {
  const lock = read(join(app, "package.lock"))
  same("nothing of the kit is fetched but marrow, and updater, which it stands on", ["marrowkit", "prim", "async", "form", "hotkeys", "router", "snap", "testing", "edit", "native"].filter((p) => new RegExp('name: "' + p + '"').test(lock)), [])
  holds("the lock names marrow", /name: "marrow"/.test(lock), lock)
  holds("doctor sees its window", run(["./marrow", "doctor", "--json"], app, env).trim().endsWith('{"ok": true, "kind": "window"}'))
  run(["./marrow", "build"], app, env)
  const bundle = join(app, "dist", name + ".app")
  run(["codesign", "--verify", "--strict", "--deep", bundle])
  holds("ad hoc, under the hardened runtime", /flags=.*adhoc.*runtime/.test(run(["codesign", "--display", "--verbose=4", bundle])))
  run(["shasum", "-a", "256", "-c", "SHA256SUMS.txt"], join(app, "dist"))
  holds("a zip and a disk image", /arm64\.zip/.test(read(join(app, "dist/SHA256SUMS.txt"))) && /arm64\.dmg/.test(read(join(app, "dist/SHA256SUMS.txt"))))
  await opens(bundle, program, wide)
}

// An app that exists: it knows nothing of marrow.
const app = join(tmp, "counter")
mkdirSync(app)
writeFileSync(join(app, "main.blood"), `namespace counter

@derive(Copy, Eq) pub enum Msg { More }
@derive(Copy) pub struct Count { n: u64 = 0 }
fn draw(s: Count, mut v: ui.View<Msg>) {
    v.col("page", ui.Box { gap: 8.0 }) { mut v =>
        v.label("\${s.n}")
        v.button("more", "More", Msg.More)
    }
}
fn on(mut s: Count, move msg: Msg, mut _c: ui.Cmds<Msg>) { match msg { .More => s.n += 1 } }
pub fn main() -> u8 { provide { ui.WindowHost } { ui.app.run("Counter", 360.0, 240.0, Count {}, draw, on) } }
`)
const manifest = `Package {
    name: "counter" // its own
    version: "0.1.0"
    entry: "counter.main"
    ${pin}
    deps: [
        Dep { name: "ui", source: .Blood, allow_ffi: true, allow_callbacks: ["blood_ui_live_relayout_cb"] }
        Dep { name: "ui.app", source: .Blood, allow_ffi: true }
    ]
}
`
writeFileSync(join(app, "package.blood"), manifest)
run(["blood", "pkg", "lock"], app, env)
run(["blood", "check"], app, env)
// The README's command, as it stands there.
same("the README's command", steps[0][0].replace(/ +#.*/, ""), "marrow new .")
const init = (folder: string, ...more: string[]) => marrow(folder, "new", ".", ...more)
const added = init(app, "--id", "com.example.counter", "--name", "Counter")
holds("one command adds marrow", added.code === 0, added.out)
const lines = read(join(app, "package.blood")).split("\n")
same("the manifest keeps every line it had", manifest.split("\n").filter((l) => !lines.includes(l)), [])
same("and has the README's two more", [lines.length - manifest.split("\n").length, steps[1].filter((l) => !lines.join("\n").includes(l.replace("<source>", () => `source: .Git { url: "${url}", rev: "${rev}", path: "marrow" }`).replace("https://github.com/wannabespace/marrowkit", () => url)))], [2, []])
for (const f of ["marrow.json", "marrow", "AGENTS.md", "package.lock"]) holds("it has " + f, existsSync(join(app, f)))
holds("and no file of a CI: where updates come from is not said yet", !existsSync(join(app, ".github")))
const agents = read(join(app, "AGENTS.md"))
holds("an agent is told what to take, and nothing is left unfilled", agents.startsWith("# Counter\n") && agents.includes("## What to take") && agents.includes("### Not in MarrowKit") && !/\{(title|made|map)\}/.test(agents), agents)
writeFileSync(join(app, "AGENTS.md"), "Mine.\n")
const files = () => ["package.blood", "marrow.json", "marrow", "AGENTS.md", ".gitignore", "package.lock"].map((f) => read(join(app, f)))
const before = files()
same("a second time it changes nothing", [init(app).code, files()], [0, before])
await released(app, "Counter", "counter", 360)

// One in a folder of a repository, whose workspace.blood holds the pin and the grants.
{
  const repo = join(tmp, "repo"), inside = join(repo, "apps/counter")
  run(["mkdir", "-p", inside])
  run(["git", "init", "-q", "."], repo)
  run(["cp", join(app, "main.blood"), inside])
  writeFileSync(join(inside, "package.blood"), manifest.replace("    " + pin + "\n", ""))
  writeFileSync(join(repo, "workspace.blood"), 'Workspace { members: ["apps/*"], ' + pin + " }\n")
  const there = init(inside, "--id", "com.example.counter")
  holds("it is added there too", there.code === 0, there.out)
  holds("the grant is the workspace's", read(join(repo, "workspace.blood")).includes("Grant {") && !read(join(inside, "package.blood")).includes("Grant {"))
  holds("and it is read", run(["./marrow", "config"], inside, env).includes("app        Counter (com.example.counter)"))
}
holds("what has no window is told so", (() => { const none = join(tmp, "none"); mkdirSync(none); writeFileSync(join(none, "package.blood"), 'Package { name: "none", version: "0.1.0", entry: "none.main" }\n'); return init(none, "--id", "com.example.none").code === 6 })())

// One made by marrow new --bare.
const hello = join(tmp, "hello-there")
{ const made = marrow(tmp, "new", "hello-there", "--bare", "--name", "Hello There"); holds("marrow new --bare makes one", made.code === 0, made.out) }
holds("a name that would not stand in the source is refused", marrow(tmp, "new", "no", "--bare", "--name", 'A "B"').code === 2)
run(["blood", "lint"], hello, env)
await released(hello, "Hello There", "hello_there", 480)

same("Launch Services keeps nothing of them", forget(), [])
done("a Blood app with nothing of the kit")
