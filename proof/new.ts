import { spawn } from "node:child_process"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { after, archive, done, holds, installed, join, mkdirSync, ran, read, rmSync, root, run, same, tmp, typed, writeFileSync } from "./lib.ts"

// An app that begins with marrow new, and components copied into it with marrow add: what is written, what is kept, what is asked.
//   node proof/new.ts <address of a Git repository of this tree> <its commit>

const [url, rev] = process.argv.slice(2)
if (!url || !rev) throw new Error("proof/new.ts needs a repository's address and a commit")
const { env, marrow } = installed(url, rev)
const { bytes, sum } = archive()

// A new app, of which template nobody says. The templates themselves: templates.ts.
const made = marrow(tmp, "new", "my-notes", "--id", "com.example.mine")
holds("an app is made with nobody to ask", made.code === 0, made.out)
const app = join(tmp, "my-notes")
const at = (f: string) => read(join(app, f))
const all = readdirSync(app, { recursive: true, encoding: "utf8" }).filter((f) => /\.blood$/.test(f))
same("no place in it is left unfilled", all.filter((f) => at(f).includes("@@") || !/^(Package|namespace my_notes\b)/.test(at(f))), [])
holds("it has its name and its identifier", at("marrow.json").includes('"name": "My notes"') && at("marrow.json").includes('"id": "com.example.mine"'))
holds("an agent is told what to take", at("AGENTS.md").includes("### Not in MarrowKit") && !/\{(title|made|map)\}/.test(at("AGENTS.md")), at("AGENTS.md"))
holds("MarrowKit is at the commit marrow is of", at("package.blood").includes(rev) && at("package.lock").includes(rev))
holds("it is a repository, and no CI is chosen for it", existsSync(join(app, ".git")) && !existsSync(join(app, ".github")))
run(["blood", "check"], app, env)
run(["blood", "test"], app, env)
same("a folder that is there is left alone", marrow(tmp, "new", "my-notes").code, 2)

// Components. An empty window has no table yet.
const add = (...words: string[]) => ran(["./marrow", "add", ...words], app, { ...env, MARROW_TOLD: join(tmp, "told") })
const kit = () => readdirSync(join(app, "kit")).sort().map((f) => [f, at("kit/" + f)])
const list = add()
holds("with no name it lists them", list.code === 0 && /^  table {2,}Rows in columns/m.test(list.out) && /^\* button +Six kinds/m.test(list.out), list.out)
holds("no library is in the list, only how one is added", !/^. (edit|router|prim|native) /m.test(list.out) && list.out.includes("blood pkg add"), list.out)
holds("the table is new", !existsSync(join(app, "kit/table.blood")))
const added = add("dialog", "table")
holds("two are added", added.code === 0 && at("kit/table.blood").startsWith("namespace my_notes\n") && added.out.includes("https://marrowkit.com/components/table"), added.out)
run(["blood", "test"], app, env)
const before = kit()
const told = () => read(join(tmp, "told")).trim().split("\n").map((l) => JSON.parse(l))
same("whoever started it is told what was added", told().slice(-2), [{ added: ["dialog", "table"] }, { ended: "add", code: 0 }])

// A library is Blood's to add: nothing is written, and the line that is said does it.
const line = (out: string) => /^next: (.*)$/m.exec(out)?.[1] ?? ""
const as_was = () => [at("package.blood"), at("package.lock"), kit()]
const whole = as_was()
const route = add("router")
holds("a library is not added, and is told from a component", route.code === 2 && route.out.includes("router is a library, and marrow add is for components alone: nothing was added"), route.out)
same("the command for it is whole", line(route.out), `BLOOD_PKG_ALLOW_LOCAL=1 blood pkg add ${url} --path=router --rev=${rev}`)
same("and in JSON", JSON.parse(add("router", "--json").out.trim().split("\n").at(-1)!).next, line(route.out))
const mixed = add("router", "native", "slider")
holds("a component beside a library is not added either", mixed.code === 2 && mixed.out.includes("router, native are libraries") && line(mixed.out).endsWith(" && marrow add slider") && !existsSync(join(app, "kit/slider.blood")), mixed.out)
same("nothing at all is written", as_was(), whole)
same("nor told as added", told().slice(-1), [{ ended: "add", code: 2 }])
run(["sh", "-c", line(add("router", "native").out)], app, env)
holds("the line adds them, with what they may reach", new RegExp(`name: "router".*${rev}`).test(at("package.blood")) && /name: "native".*caps: \[.*\.Fs\b.*allow_ffi: true.*"native_told"/.test(at("package.blood")), at("package.blood"))
run(["blood", "check"], app, env)
holds("one that is there is said to be", line(add("router").out) === "nothing: package.blood has it already")
same("a second time changes nothing", [add("dialog", "table").code, kit()], [0, before])
const none = add("dialogue")
holds("a name that is no component's gets the nearest", none.code === 2 && none.out.includes("next: marrow add dialog,"), none.out)

// An app that names a component it does not have yet does not compile, and that is when it is added: with nothing of the app compiled.
const screen = at("main.blood"), drawn_by = /^( *)empty_state\(/m
holds("the template draws an empty state", drawn_by.test(screen))
writeFileSync(join(app, "main.blood"), screen.replace(drawn_by, '$1textarea(mut v, "text", "Text", 200.0, r, t)\n$&').replace("_r: prim.Root) {", "r: prim.Root) {"))
const read_all_the_same = ran(["./marrow", "config"], app, env)
holds("its description is read all the same", read_all_the_same.code === 0 && read_all_the_same.out.startsWith("app        My notes (com.example.mine)\n"), read_all_the_same.out)
const broken = ran(["./marrow", "build"], app, env)
holds("a build says what the compiler does, once, and no more", broken.code === 1 && broken.out.split("unbound_name").length === 2 && broken.out.includes("[load] rejected unbound_name: textarea (main.blood)") && broken.out.trimEnd().endsWith("marrow: blood failed (above)"), broken.out)
const needed = add("textarea")
holds("a component the app already calls is added", needed.code === 0 && needed.out.includes("textarea is in kit/textarea.blood."), needed.out)
same("and told", told().slice(-2), [{ added: ["textarea"] }, { ended: "add", code: 0 }])
run(["blood", "check"], app, env)
writeFileSync(join(app, "main.blood"), at("main.blood").replace('"Text", 200.0', '"Text", "wide"'))
const wrong = ran(["./marrow", "build", "--app"], app, env)
holds("what does not compile further in is said once too, by Blood's name", wrong.code === 1 && wrong.out.split("type_mismatch").length === 2 && wrong.out.trimEnd().endsWith("marrow: blood failed (above)"), wrong.out)
// What it says of itself needs no app that compiles, nor Blood for the list.
const list_of = (r: { out: string }) => [...r.out.matchAll(/^  marrow (\w+)/gm)].map((m) => m[1])
const short = ran(["./marrow"], app, { PATH: "/usr/bin:/bin" })
holds("with no word it lists its commands", short.code === 0 && ["new", "add", "build", "release", "rollback", "status", "ci", "doctor", "login", "logout", "update", "uninstall"].every((w, i) => list_of(short)[i] === w), short.out)
same("help and --help are the same", ["help", "--help", "-h"].map((w) => ran(["./marrow", w], app, { PATH: "/usr/bin:/bin" })), Array(3).fill(short))
const flags = ran(["./marrow", "build", "--help"], app, env)
holds("a command's flags are said and nothing is built", flags.code === 0 && flags.out.includes("  --ad-hoc ") && !existsSync(join(app, "dist/My notes.app")), flags.out)
const anywhere = marrow(tmp)
same("outside an app too it is the same list", anywhere, short)
same("by every word for it", ["help", "--help"].map((w) => marrow(tmp, w)), [anywhere, anywhere])
const begins = marrow(tmp, "new", "--help")
holds("new says its flags", begins.code === 0 && ["--template", "--bare", "--name", "--id"].every((f) => begins.out.includes(`  ${f} `)), begins.out)
writeFileSync(join(app, "main.blood"), screen)

// Devtools, as its page says: the component, and one small file with the app's name in it. What is built for people has nothing of it.
const tools = add("devtools")
holds("devtools comes as a component, with its library", tools.code === 0 && /name: "devtools".*allow_ffi: true/.test(at("package.blood")), tools.out)
writeFileSync(join(app, "dev.blood"), read(join(root, "examples/panes/dev.blood")).replace(/\bpanes\b/g, "my_notes"))
run(["blood", "build", "my_notes.dev.main", "-o", join(tmp, "dev.out")], app, env)
run(["blood", "build", "-o", join(tmp, "main.out")], app, env)
same("its words are in the one it is run with, and not in the app", ["dev.out", "main.out"].map((f) => readFileSync(join(tmp, f)).includes("likely mistake")), [true, false])

// A file a person changed.
const mine = at("kit/dialog.blood") + "\n// Mine.\n"
writeFileSync(join(app, "kit/dialog.blood"), mine)
const kept = add("dialog")
holds("nobody to ask: it is shown, nothing is written", kept.code === 2 && kept.out.includes("-// Mine.") && at("kit/dialog.blood") === mine, kept.out)
const beside = add("date-picker")
holds("one that only comes along is kept", beside.code === 0 && beside.out.includes("kept as you have it: kit/dialog.blood") && at("kit/dialog.blood") === mine, beside.out)
const no = typed(app, ["./marrow", "add", "dialog"], env, "")
holds("a person who says no keeps it", no.code === 0 && no.out.includes("Write MarrowKit's over yours? (y/N)") && at("kit/dialog.blood") === mine, no.out)
const yes = typed(app, ["./marrow", "add", "dialog"], env, "y")
holds("a yes takes MarrowKit's", yes.code === 0 && !at("kit/dialog.blood").includes("Mine"), yes.out)
writeFileSync(join(app, "kit/dialog.blood"), mine)
holds("and so does --force", add("dialog", "--force").code === 0 && !at("kit/dialog.blood").includes("Mine"))

// The kit of another MarrowKit: what nobody touched is brought to this one with whatever is asked for.
const lock = at("kit/kit.lock"), old = "namespace my_notes\n"
const was = /^\d+ kit\/table\.blood$/m.exec(lock)![0]
writeFileSync(join(app, "kit/table.blood"), old)
const older = add("table", "--force")
holds("a file is written again", older.code === 0 && at("kit/table.blood") !== old, older.out)
writeFileSync(join(app, "kit/table.blood"), at("kit/table.blood").replace("namespace", "// Older.\nnamespace"))
writeFileSync(join(app, "kit/kit.lock"), lock.replace(sum, "0".repeat(64)).replace(was, "1 kit/table.blood"))
const moved = add("slider")
holds("one that is neither theirs nor of the lock is shown", moved.code === 2 && moved.out.includes("-// Older."), moved.out)

// What is asked at the start.
const asked = typed(join(tmp, "boot"), ["blood", "run", "--", "new", "small", "--bare"], { ...env, MARROW_FROM: tmp }, "Small One", "com.example.small-one")
holds("the name and the identifier are asked for", asked.code === 0 && read(join(tmp, "small/marrow.json")).includes('"name": "Small One",\n  "id": "com.example.small-one"'), asked.out)
const small = join(tmp, "small")
const menu = ran(["./marrow", "add", "menu", "suspense", "markdown"], small, env)
holds("an app with no component gets them, and the libraries they stand on", menu.code === 0 && ["prim", "async", "motion", "md"].every((p) => read(join(small, "package.blood")).includes(`name: "${p}"`)), menu.out)
run(["blood", "check"], small, env)

// Every component there is, at once: each is said to be in the file that has it, and in the file its page names.
const names = [...ran(["./marrow", "add"], small, env).out.matchAll(/^[ *] (\w+) +\S/gm)].map((m) => m[1])
const every = ran(["./marrow", "add", ...names], small, env)
const where = [...every.out.matchAll(/^(\w+) is in (kit\/\w+\.blood)\./gm)].map(([, name, file]) => [name, file])
same("every component says its file", [names.length > 50, where.map(([n]) => n)], [true, names])
// What calls each, where that is not its own name or begins with it.
const CALL: Record<string, string> = { attachment: "file_chip", scheme: "scheme_of", toaster: "toasts", viewer: "image_viewer", field: "labelled", ask: "ask_card", devtools: "run_dev", notice: "list_notice", row: "list_row", preview: "text_preview" }
same("and it is there", where.filter(([n, f]) => !new RegExp(`^pub fn ${CALL[n] ?? `${n}(?:_\\w+)?`}[<(]`, "m").test(read(join(small, f)))), [])
run(["blood", "check"], small, env)

// Where the components come from.
rmSync(join(tmp, "cache"), { recursive: true })
const served = join(tmp, "bad")
mkdirSync(served)
writeFileSync(join(served, sum + ".tar"), Buffer.concat([bytes.subarray(0, bytes.length - 1), Buffer.from("x")]))
const other = ran(["./marrow", "add"], small, { ...env, MARROW_KIT: "file://" + served })
holds("other bytes are not used, nor kept", other.code === 4 && other.out.includes("not the kit this marrow names") && !readdirSync(join(tmp, "cache/marrow")).some((f) => f.endsWith(".tar") || f.startsWith("kit.")), other.out)
const host = spawn(process.execPath, ["-e", 'require("http").createServer((q, r) => { r.statusCode = 404; r.end() }).listen(0, "127.0.0.1", function () { console.log(this.address().port) })'])
after(() => host.kill())
const port = await new Promise<string>((f) => host.stdout.once("data", (d) => f(String(d).trim())))
const gone = ran(["./marrow", "add"], small, { ...env, MARROW_KIT: `http://127.0.0.1:${port}` })
holds("a commit whose kit is not served is told so", gone.code === 2 && gone.out.includes("are not served"), gone.out)
host.kill()
const down = ran(["./marrow", "add"], small, { ...env, MARROW_KIT: `http://127.0.0.1:${port}` })
holds("a host that is down is a reason to try again", down.code === 4 && down.out.includes("next: the same command again"), down.out)

// Apps that marrow never saw: no ./marrow, no marrow.json. The installed marrow finds the app's folder and asks this.
const pin = /toolchain: "([^"]+)"/.exec(read(join(root, "workspace.blood")))![1]
const ui = "blood pkg add ui --allow-ffi --allow-callback=blood_ui_live_relayout_cb && blood pkg add ui.app --allow-ffi"
/** A program of blood new at `where`, with no window, on MarrowKit's Blood where no workspace says which. */
const plain = (where: string, name: string) => { run(["blood", "new", name], where, env); if (where === tmp) run(["blood", "toolchain", "use", pin], join(where, name), env); return join(where, name) }
/** The same with a window, opened by `main`. */
const windowed = (where: string, name: string, main: string) => {
  const dir = plain(where, name)
  run(["sh", "-c", ui], dir, env)
  writeFileSync(join(dir, "main.blood"), `namespace ${name}\n\n${main}`)
  return dir
}
const hello = `pub fn main() -> u8 {
    provide { ui.WindowHost } {
        ui.app.run("Hello", 480.0, 320.0, 0u64, { _state, mut v: ui.View<u64> => v.label("Hello") }, { mut _state, move _msg, mut _c => })
    }
}
`
const looped = `pub fn main() -> u8 {
    provide { ui.WindowHost } {
        let win = ui.app.Runner.open<u64, u64>()
        defer win.close()
        let times = 0u64
        while win.next(mut times, { _a, mut sh => sh.window(0u64, "Hello", 480.0, 320.0) }, draw, { mut t, move _m, mut _c => t += 1 }) {}
        0
    }
}

fn draw(_w: u64, times: u64, mut v: ui.View<u64>) { v.label("$times") }
`
const files = (dir: string) => readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((f) => !/^\.(git|blood)\//.test(f)).sort().map((f) => [f, /\.(blood|lock)$/.test(f) ? read(join(dir, f)) : ""])

const hand = windowed(tmp, "by_hand", hello)
// Another Blood is stood in for by its answer, since Blood installs none older than itself on a machine that has it not.
const other_blood = join(tmp, "other-blood")
mkdirSync(other_blood)
writeFileSync(join(other_blood, "blood"), `#!/bin/sh\n[ "$*" != --version ] || { echo "blood 0.0.25"; exit; }\nexec '${run(["sh", "-c", "command -v blood"]).trim()}' "$@"\n`, { mode: 0o755 })
env.PATH = other_blood + ":" + process.env.PATH
const stale = marrow(hand, "add", "button")
delete env.PATH
holds("an app on another Blood is told so, and nothing is changed", stale.code === 2 && stale.out.includes(`made with Blood ${pin}, and this app runs 0.0.25`) && stale.out.includes(`next: blood toolchain use ${pin}`) && !existsSync(join(hand, "kit")), stale.out)
const first = marrow(hand, "add", "button", "dialog")
holds("an app of blood new gets components", first.code === 0 && read(join(hand, "kit/button.blood")).startsWith("namespace by_hand\n") && !existsSync(join(hand, "marrow.json")), first.out)
holds("they are of the commit marrow is of", read(join(hand, "package.lock")).includes(rev))
holds("what only a person can put in is said", first.out.includes("Once, by hand: open the window with the kit's run") && first.out.includes("App {}, draw, update)") && existsSync(join(hand, "kit/run.blood")), first.out)
run(["blood", "check"], hand, env)
const had = files(hand)
same("a second time changes nothing there", [marrow(hand, "add", "button", "dialog").code, files(hand)], [0, had])
// What a person then puts in, once: the path's own lines, around this app's window.
writeFileSync(join(hand, "main.blood"), `namespace by_hand

pub struct App {}

@derive(Eq)
pub enum Msg { Kit { e: prim.RootMsg } }

${/^impl prim\.Rooted for Msg [^]*?^}$/m.exec(read(join(root, "examples/path/3-components/app.blood")))![0]}

fn draw(_a: App, mut v: ui.View<Msg>, t: Theme, r: prim.Root) { confirm(mut v, "sure", "Sure?", r, t, ConfirmOpts {}) }

fn update(mut _a: App, move _m: Msg, mut _r: prim.Root, mut _c: ui.Cmds<Msg>) {}

pub fn main() -> u8 {
${/^ .*\brun\(.*$/m.exec(read(join(root, "examples/path/3-components/main.blood")))![0]}
}
`)
run(["blood", "build", ".", "-o", join(tmp, "by_hand.out")], hand, env)
const wired = marrow(hand, "add", "menu")
holds("with those lines in, nothing more is said", wired.code === 0 && !wired.out.includes("Once, by hand"), wired.out)

const space = join(tmp, "space")
run(["blood", "new", "space", "--workspace"], tmp, env)
mkdirSync(join(space, "apps"))
const member = windowed(join(space, "apps"), "desk", looped)
writeFileSync(join(space, "workspace.blood"), 'Workspace { members: ["apps/desk"] }\n')
run(["blood", "toolchain", "use", pin], space, env)
const second = marrow(member, "add", "button")
holds("an app of a workspace gets them", second.code === 0 && read(join(member, "kit/button.blood")).startsWith("namespace desk\n"), second.out)
run(["blood", "check"], member, env)
const drawn = files(space)
same("nor a second time in a workspace", [marrow(member, "add", "button").code, files(space)], [0, drawn])
const top = marrow(space, "add", "button")
holds("the workspace itself is no app: which are in it", top.code === 2 && top.out.includes("It holds apps/desk") && top.out.includes("next: cd apps/desk"), top.out)

const bare = plain(tmp, "no_window"), was0 = files(bare)
const refused = marrow(bare, "add", "button")
holds("a program with no window is told so, and the way to one", refused.code === 6 && refused.out.includes("no_window has no window") && refused.out.includes(ui), refused.out)
same("and is left as it was", files(bare), was0)
const async_ = marrow(bare, "add", "async")
same("a library is refused there as well, with what it may reach", [async_.code, line(async_.out)], [2, `BLOOD_PKG_ALLOW_LOCAL=1 blood pkg add ${url} --path=async --rev=${rev} --caps=Process,Net,Scheduler`])
const probe = marrow(bare, "add", "testing")
holds("one that needs a window comes after it, and after what calls C under it", new RegExp(`^${ui} && .*--path=hotkeys .*--allow-ffi --allow-callback=hotkeys_named && .*--path=prim .*--allow-ffi --allow-callback=prim_look_changed && .*--path=testing .*--test --allow-ffi$`).test(line(probe.out)), probe.out)
same("and that is left as it was too", files(bare), was0)
run(["sh", "-c", line(probe.out)], bare, env)
run(["blood", "check"], bare, env)
mkdirSync(join(tmp, "nothing"))
const empty = marrow(join(tmp, "nothing"), "add", "button")
holds("a folder with no app is told so", empty.code === 2 && empty.out.includes("there is no Blood app in") && empty.out.includes("next: marrow new"), empty.out)
holds("the list is there without an app", marrow(join(tmp, "nothing"), "add").out.includes("  dialog "))

const out = marrow(tmp, "build")
holds("what needs a project says so", out.code === 2 && out.out.includes("there is no app here"), out.out)
done("an app that begins with marrow new")
