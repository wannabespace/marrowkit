import { spawn } from "node:child_process"
import { createHash, createPrivateKey, generateKeyPairSync, randomBytes, sign as signWith, type KeyObject } from "node:crypto"
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { after, done, holds, join, ran, read, root, run, same, tmp } from "./lib.ts"

// marrow and update on Linux, run in a container by proof/linux.sh: the stand-in released as an AppImage and a .deb and
// signed with a key made here, then an AppImage that updates itself from a host on 127.0.0.1, and what is done to fool it.
// What is signed for the bad cases is signed by Node's own Ed25519, so that marrow's is held to another's.

const ID = "com.example.stand-in", FEED_ARCH = process.arch === "x64" ? "x64" : "arm64", FEED = "latest-linux-" + FEED_ARCH + ".json"
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const sum = (b: Buffer) => createHash("sha256").update(b).digest("hex")

// ---- The host

let served: Record<string, Buffer> = {}
let asks: string[] = []
const server = createServer((req, res) => {
  asks.push(req.url!)
  const body = served[decodeURIComponent(req.url!.split("/").pop()!)]
  if (body) res.writeHead(200, { "content-length": body.length }).end(body)
  else res.writeHead(404).end()
})
await new Promise<void>((r) => server.listen(0, "127.0.0.1", r))
const base = "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/d/stand/"

// ---- The stand-in, for Linux

const tree = join(tmp, "tree"), app = join(tree, "stand")
for (const p of ["native", "marrow", "updater", "seal", "boot"]) cpSync(join(root, p), join(tree, p), { recursive: true, filter: (f) => !f.endsWith("_tests.blood") })
cpSync(join(root, "proof/stand"), app, { recursive: true })
writeFileSync(join(tree, "workspace.blood"), 'Workspace {\n    members: ["native", "marrow", "updater", "seal", "boot", "stand"]\n    ' + /toolchain: "[^"]+"/.exec(read(join(root, "workspace.blood")))![0] + "\n}\n")
copyFileSync(join(root, "examples/tasks/icon.png"), join(app, "icon.png"))
const ship = (systems: string[]) => writeFileSync(join(app, "marrow.json"), JSON.stringify({
  name: "Stand In", id: ID, systems, icon: "icon.png",
  resources: [{ from: "LICENCE" }, { from: "art/**/*.txt", to: "pictures" }, { from: "LICENCE", to: "pictures" }],
  helpers: [{ name: "stand-sync", entry: "stand.sync.main" }],
  schemes: ["stand-in"],
  documents: [{ name: "Stand", extensions: ["stand"], type: "com.example.stand-in.stand" }],
  updates: { url: base },
}, null, 2) + "\n")
ship(["mac"])
run(["blood", "pkg", "lock"], tree)
run(["blood", "run", "boot.main", "--", "new", "."], app)
const marrow = (...words: string[]) => ran(["./marrow", ...words], app)
const must = (...words: string[]) => { const r = marrow(...words); if (r.code) throw new Error(words.join(" ") + "\n" + r.out); return r.out }

{
  const r = marrow("build")
  holds("an app that is for macOS alone is not built here, and the line to write is said", r.code === 2 && r.out.includes('"systems": ["mac", "linux"]'), r.out)
}
ship(["mac", "linux"])
{
  const r = ran(["./marrow", "release"], app, { CI: "true" })
  holds("no key is made on a machine that will be gone", r.code === 2 && r.out.includes("gone with this machine"), r.out)
}
const key = join(tmp, "home/.config/marrow", ID + ".pem")
process.env.XDG_CONFIG_HOME = join(tmp, "home/.config")
{
  process.env.CI = ""
  const first = ["release", "--build-number", "40", "--dist", join(tmp, "dist40")]
  const said = must(...first)
  holds("the key is made in a file of the maker's alone", (statSync(key).mode & 0o777) === 0o600, said)
  holds("what it is for is said, and it is not shown", said.includes("Keep a copy") && !said.includes(read(key).split("\n")[1]), said)
  const text = read(join(app, "marrow.json"))
  holds("its public half is in marrow.json", /"updates": \{\n {4}"url": "[^"]+",\n {4}"key": "[^"]{44}"\n {2}\}/.test(text), text)
  const once = read(key)
  must(...first)
  same("a second time nothing is made anew", [read(key), read(join(app, "marrow.json"))], [once, text])
  renameSync(key, key + ".away")
  const r = marrow(...first)
  holds("with the key away none is made in its place", r.code === 2 && r.out.includes("installed apps take updates from that key alone"), r.out)
  renameSync(key + ".away", key)
}
const maker = createPrivateKey(read(key)), other = generateKeyPairSync("ed25519").privateKey

// ---- Two releases

const release = (build: string, version: string, ...words: string[]) => {
  writeFileSync(join(app, "package.blood"), read(join(app, "package.blood")).replace(/(version: ")0\.1\.\d+/, "$1" + version))
  const dist = join(tmp, "dist" + build)
  must("build", "--build-number", build, "--dist", dist, ...words)
  return dist
}
const files = (dist: string): Record<string, Buffer> => Object.fromEntries(readdirSync(dist).filter((f) => /\.(json|sig|AppImage|deb)$/.test(f)).map((f) => [f, readFileSync(join(dist, f))]))
const imageName = (version: string) => "Stand-In-" + version + "-" + FEED_ARCH + ".AppImage"
const debName = (version: string) => "Stand-In-" + version + "-" + FEED_ARCH + ".deb"
const one = release("41", "0.1.0")
cpSync(join(one, "Stand In.AppDir"), join(app, "dist/Stand In.AppDir"), { recursive: true, verbatimSymlinks: true })
{
  const r = ran(["blood", "check"], app)
  holds("what a build leaves in dist does not stop the next one", !r.code, r.out)
}
rmSync(join(app, "dist"), { recursive: true })
writeFileSync(join(app, "notes.txt"), 'Faster.\nAnd "quieter".\n')
// Built with no key, then signed, as two machines do it.
const two = release("42", "0.1.1", "--notes", "notes.txt", "--rollout", "steps", "--key", "-")
{
  const words = "NOT SIGNED"
  holds("a release with no key says what it is not", must("package", "--build-number", "42", "--dist", two, "--notes", "notes.txt", "--rollout", "steps", "--key", "-").includes(words))
  same("and has no signature", readdirSync(two).filter((f) => f.endsWith(".sig")), [])
  chmodSync(key, 0o644)
  const open = marrow("seal", "--dist", two)
  holds("a key others can read is not used", open.code === 2 && open.out.includes("chmod 600"), open.out)
  chmodSync(key, 0o600)
  const theirs = join(tmp, "other.pem")
  writeFileSync(theirs, other.export({ type: "pkcs8", format: "pem" }), { mode: 0o600 })
  const wrong = marrow("seal", "--dist", two, "--key", theirs)
  holds("another's key does not sign", wrong.code === 2 && wrong.out.includes("is not the key marrow.json names"), wrong.out)
  must("seal", "--dist", two)
  const before = readFileSync(join(two, imageName("0.1.1")))
  must("seal", "--dist", two)
  same("signed twice it is signed once", sum(readFileSync(join(two, imageName("0.1.1")))), sum(before))
}
{
  // The same release packed, and signed by marrow-seal with nothing of the project: it is what is served from here on.
  run(["blood", "build", "seal.main", "--release", "-o", join(tmp, "marrow-seal")], tree)
  const packed = marrow("pack", "--json", "--build-number", "42", "--dist", join(tmp, "dist-packed"), "--notes", "notes.txt")
  holds("it is packed", packed.code === 0, packed.out)
  const target = "linux-" + FEED_ARCH, from = join(tmp, "dist-packed/packed", target), said = JSON.parse(packed.out.trim().split("\n").at(-1)!)
  same("the last line says where", said, { ok: true, target, folder: from, version: "0.1.1", build: "42", channel: "latest" })
  same("the plan and both packages, and nothing else", readdirSync(from).sort(), [imageName("0.1.1"), debName("0.1.1"), "plan.json"].sort())
  const plan = JSON.parse(read(join(from, "plan.json")))
  same("the plan of a Linux build", [plan.target, plan.app, plan.dmg, plan.sign, plan.files, plan.commit, plan.isClean, plan.minOs], [target, null, null, [], [imageName("0.1.1"), debName("0.1.1")], null, false, JSON.parse(read(join(two, FEED))).min_os])
  const seal = (...words: string[]) => ran([join(tmp, "marrow-seal"), ...words])
  const last = (r: { out: string }) => JSON.parse(r.out.trim().split("\n").at(-1)!)
  holds("the key's public half is the one in marrow.json", read(join(app, "marrow.json")).includes('"key": "' + seal("public", "--key", key).out.trim() + '"'))
  chmodSync(key, 0o644)
  const open = seal("feeds", "--in", from, "--key", key, "--json")
  holds("a key others can read is not used there either", open.code === 2 && last(open).error.includes("can be read by others"), open.out)
  chmodSync(key, 0o600)
  holds("a Linux build has no step sign", seal("sign", "--in", from, "--key", key).code === 2)
  const names = [imageName("0.1.1"), debName("0.1.1"), "SHA256SUMS-" + target + ".txt", ...[".rollout-5", ".rollout-25", ".rollout-50", ""].flatMap((n) => ["latest-" + target + n + ".json", "latest-" + target + n + ".json.sig"])]
  for (let i = 0; i < 2; i++) {
    const r = seal("feeds", "--in", from, "--key", key, "--json")
    holds("it is signed", r.code === 0, r.out)
    same("and what was made is said", last(r), { ok: true, files: names })
  }
  same("out holds that and nothing else", readdirSync(join(from, "out")).sort(), [...names].sort())
  run(["sha256sum", "-c", "SHA256SUMS-" + target + ".txt"], join(from, "out"))
  same("what was packed is as it was", readdirSync(from).sort(), [imageName("0.1.1"), debName("0.1.1"), "out", "plan.json"].sort())
  for (const f of readdirSync(two)) if (/\.(json|sig|AppImage|deb|txt)$/.test(f)) rmSync(join(two, f))
  for (const f of names) copyFileSync(join(from, "out", f), join(two, f))
}
const first = files(one), second = files(two)
{
  run(["sha256sum", "-c", "SHA256SUMS-linux-" + FEED_ARCH + ".txt"], two)
  const f = JSON.parse(String(second[FEED]))
  same("the feed says what it is for", [f.os, f.arch, f.build, f.version, f.channel, f.notes], ["linux", FEED_ARCH, "42", "0.1.1", "latest", 'Faster.\nAnd "quieter".'])
  same("and names both files as they are", f.files.map((x: { url: string; size: number; sha256: string }) => [x.url.split("/").pop(), x.size, x.sha256]), [imageName("0.1.1"), debName("0.1.1")].map((n) => [n, second[n].length, sum(second[n])]))
  holds("it opens on what is five years old", /^2\.(3[0-5]|[12]\d)$/.test(f.min_os), f.min_os)
  same("each share has a feed of its own, signed", [5, 25, 50].map((n) => [JSON.parse(String(second["latest-linux-" + FEED_ARCH + ".rollout-" + n + ".json"])).rollout, !!second["latest-linux-" + FEED_ARCH + ".rollout-" + n + ".json.sig"]]), [5, 25, 50].map((n) => [n, true]))
}

// ---- What the .deb holds

{
  const deb = join(one, debName("0.1.0"))
  const info = run(["dpkg-deb", "--info", deb]), list = run(["dpkg-deb", "--contents", deb])
  for (const line of ["Package: stand", "Version: 0.1.0-41", "Architecture: " + (FEED_ARCH === "x64" ? "amd64" : "arm64")]) holds("the .deb says " + line, info.includes(line), info)
  for (const at of ["usr/bin/stand -> ../lib/stand/start", "usr/lib/stand/stand-sync", "usr/lib/stand/resources/LICENCE", "usr/lib/stand/resources/pictures/deep/two.txt", "usr/lib/stand/resources/pictures/LICENCE", "usr/share/applications/" + ID + ".desktop", "usr/share/icons/hicolor/48x48/apps/" + ID + ".png", "usr/share/mime/packages/" + ID + ".xml"]) holds("the .deb has " + at, list.includes("./" + at), list)
  holds("all of it is root's", !list.split("\n").some((l) => l && !l.includes(" root/root ")), list)
  holds("it runs nothing as it is installed", !/postinst|preinst|prerm|postrm/.test(info), info)
  run(["dpkg-deb", "-x", deb, join(tmp, "deb")])
  run(["desktop-file-validate", join(tmp, "deb/usr/share/applications", ID + ".desktop")])
}

// ---- Other releases, made by hand

const staged = join(one, ".marrow/package/image"), runtime = first[imageName("0.1.0")].subarray(0, Number(run([join(one, imageName("0.1.0")), "--appimage-offset"]).trim()))
let made = 0, minute = 0
type Made = { build: string; version: string; name: string }
const seal = (body: Buffer, id: string, version: string, build: string, by: KeyObject) => {
  const text = "\nmarrow-seal 1 " + [id, version, build, signWith(null, Buffer.from("marrow app 1\n" + [id, version, build, sum(body)].join("\n") + "\n"), by).toString("base64")].join(" ")
  return Buffer.concat([body, Buffer.from(text.padEnd(511) + "\n")])
}
/** An application of another build, with what else is wrong with it, sealed and served by its name. */
function build(o: { build: string; version?: string; behaviour?: string; by?: KeyObject | null; id?: string; sealed?: { version: string; build: string }; heavy?: boolean; about?: Record<string, string> }): Made {
  const dir = join(tmp, "made" + ++made), version = o.version ?? "0.1." + (Number(o.build) - 41), lib = join(dir, "usr/lib/stand")
  run(["cp", "-a", staged, dir])
  writeFileSync(join(lib, "about.json"), JSON.stringify({ ...JSON.parse(read(join(lib, "about.json"))), version, build: o.build, ...o.about }))
  if (o.behaviour) writeFileSync(join(lib, "resources/behaviour"), o.behaviour)
  if (o.heavy) writeFileSync(join(lib, "resources/heavy"), randomBytes(4 << 20))
  run(["mksquashfs", dir, dir + ".squashfs", "-root-owned", "-noappend", "-no-xattrs", "-comp", "zstd", "-Xcompression-level", "1", "-quiet", "-no-progress"])
  const body = Buffer.concat([runtime, readFileSync(dir + ".squashfs")]), name = "S-" + made + ".AppImage"
  served[name] = o.by === null ? body : seal(body, o.id ?? ID, o.sealed?.version ?? version, o.sealed?.build ?? o.build, o.by ?? maker)
  return { build: o.build, version, name }
}
/** Serves a feed for m, newer than any before it, signed by by, with changes of over. */
function announce(m: Made, over: Record<string, unknown> = {}, by = maker, as = (id: string, s: string) => "marrow feed 1\n" + id + "\n" + s + "\n") {
  const b = served[m.name]
  const f = Buffer.from(JSON.stringify({ feed: 1, id: ID, channel: "latest", version: m.version, build: m.build, date: new Date(Date.now() + ++minute * 60000).toISOString().slice(0, 19) + "Z", os: "linux", arch: FEED_ARCH, min_os: "2.34", rollout: 100, withdrawn: [], notes: "", files: [{ url: base + m.name, size: b.length, sha256: sum(b) }], ...over }))
  served[FEED] = f
  served[FEED + ".sig"] = Buffer.from(ID + ".feed." + sum(f) + "\n" + signWith(null, Buffer.from(as(ID, sum(f))), by).toString("base64") + "\n")
}

// ---- A person's computer

type Box = { dir: string; home: string; app: string; up: string }
let boxes = 0
const words = join(tmp, "bin")
mkdirSync(words)
// What a dialog would say, written down.
writeFileSync(join(words, "zenity"), '#!/bin/sh\nprintf "%s\\n" "$@" >> "$HOME/stand/dialog"\n', { mode: 0o755 })
function box(from: Buffer = first[imageName("0.1.0")], at?: string): Box {
  const dir = join(tmp, "box" + ++boxes), home = join(dir, "home"), app = join(at ?? join(dir, "apps"), "Stand In.AppImage")
  mkdirSync(join(home, "stand"), { recursive: true })
  mkdirSync(join(dir, "apps"), { recursive: true })
  writeFileSync(app, from, { mode: 0o755 })
  asks = []
  return { dir, home, app, up: join(home, ".local/share", ID, "update") }
}
const env = (m: Box, more: Record<string, string> = {}): NodeJS.ProcessEnv => { const e: NodeJS.ProcessEnv = { ...process.env, HOME: m.home, PATH: words + ":" + process.env.PATH, ...more }; delete e.XDG_CONFIG_HOME; return e }
const open = (m: Box, more: Record<string, string> = {}, program = m.app) => { const k = spawn(program, [], { env: env(m, more), stdio: "ignore", cwd: "/" }); k.on("error", () => {}); return k }
const log = (m: Box) => { try { return read(join(m.home, "stand/log")) } catch { return "" } }
const tell = (m: Box, word: string) => { writeFileSync(join(m.home, "stand/word"), word); renameSync(join(m.home, "stand/word"), join(m.home, "stand/do")) }
/** Every process of a box: those whose home it is. */
const running = (m: Box, what = "") => readdirSync("/proc").filter((p) => /^\d+$/.test(p)).filter((p) => { try { return read("/proc/" + p + "/environ").includes("HOME=" + m.home + "\0") && read("/proc/" + p + "/cmdline").includes(what) } catch { return false } })
/** Its window. Its command line and not its executable: in an emulator that is the emulator. */
const window = (m: Box) => running(m).filter((p) => { try { const line = read("/proc/" + p + "/cmdline").split("\0"); return line.slice(0, 4).some((w) => w.endsWith("/usr/lib/stand/stand")) && !line.includes("--marrow-update") } catch { return false } })
const kill = (all: string[]) => { for (const p of all) try { process.kill(Number(p), "SIGKILL") } catch { /* gone */ } }
after(() => { for (let i = 1; i <= boxes; i++) kill(running({ dir: "", home: join(tmp, "box" + i, "home"), app: "", up: "" })) })
async function until(what: string, ok: () => boolean, m: Box, seconds = 40) {
  for (let i = 0; i < seconds * 20; i++) { if (ok()) { holds(what, true); return } await sleep(50) }
  holds(what, false, log(m) + "\nin update: " + (existsSync(m.up) ? readdirSync(m.up) : "none") + "\nasked: " + JSON.stringify(asks.slice(-8)) + "\nruns: " + running(m).map((p) => { try { return read("/proc/" + p + "/cmdline").replaceAll("\0", " ") } catch { return p } }).join("\n"))
}
const says = (m: Box, text: string, what = text) => until(what, () => log(m).includes(text), m)
async function quit(m: Box) { if (window(m).length) tell(m, "quit"); await until("all that ran is gone", () => running(m).length === 0, m) }
const buildOf = (m: Box) => /marrow-seal 1 \S+ \S+ (\S+)/.exec(readFileSync(m.app).subarray(-512).toString())?.[1] ?? "none"
/** What is there and should not be. A fetch stopped as it wrote may leave its half of a file, which the next one takes away. */
const left = (m: Box) => (existsSync(m.up) ? readdirSync(m.up).filter((f) => !["kept", "tried", ".lock.lock", ".net.lock", "feed", "feed.sig"].includes(f) && !f.startsWith(".kept.blood-tmp-")) : [])
const untouched = (what: string, m: Box, b = "41") => { same(what + ": the app is as it was", buildOf(m), b); same(what + ": nothing of it is left", left(m), []) }
const imageAsks = () => asks.filter((a) => a.endsWith(".AppImage"))
async function refused(what: string, why: string, fetched = false) {
  const m = box()
  open(m)
  await says(m, "starts", what + ": the app runs")
  tell(m, "check")
  await until(what + ": something comes of it", () => /State\.(Ready|Newest|Refused|Failed)/.test(log(m)), m)
  holds(what + " is not taken, with a reason", !log(m).includes("State.Ready") && log(m).includes(why), log(m))
  if (!fetched) same(what + ": nothing it names is asked for", imageAsks(), [])
  await quit(m)
  untouched(what, m)
}

// ---- From 0.1.0 to 0.1.1 by itself, and back

{
  served = { ...second }
  const m = box()
  open(m, { STAND_FIRST_MS: "300" })
  await says(m, "Version 0.1.1 is ready. Restart to use it.", "an update is found, fetched and proved with nobody asking")
  holds("nothing is said before there is something to do", !log(m).includes("Checking") && !log(m).includes("Downloading"), log(m))
  holds("the maker's words come with it", log(m).includes('And "quieter".'), log(m))
  same("until it restarts the app is as it was", buildOf(m), "41")
  tell(m, "restart")
  await says(m, "0.1.1 starts", "the new build starts in its place")
  same("it stands where the old one stood, and is one that opens", [buildOf(m), statSync(m.app).mode & 0o777], ["42", 0o755])
  await until("once it is well the old one goes", () => left(m).length === 0, m)
  await quit(m)

  must("rollback", "42", "--to", join(one, FEED), "--from", join(two, FEED), "--dist", join(tmp, "back"))
  served = { ...first, ...files(join(tmp, "back")) }
  // As of an app that ended in the middle of a proof: no process has this number.
  mkdirSync(join(m.up, "proof-99999999"))
  const half = join(m.up, ".kept.blood-tmp-1-1")
  writeFileSync(half, "{")
  open(m)
  await sleep(300)
  tell(m, "check")
  await says(m, "Version 0.1.0 is back in place of this one. Restart to use it.", "a build taken back goes to the one before it")
  same("what a stopped fetch had half written is taken away", existsSync(half), false)
  tell(m, "restart")
  await until("the older build starts", () => log(m).split("0.1.0 starts").length === 3, m)
  same("and stands there", buildOf(m), "41")
  await until("and is well too", () => left(m).length === 0, m)
  await quit(m)
  same("and nothing is left over", left(m), [])
}
{
  const theirs = join(tmp, "theirs.json")
  writeFileSync(theirs, first[FEED])
  writeFileSync(theirs + ".sig", signWith(null, Buffer.from("marrow feed 1\n" + ID + "\n" + sum(first[FEED]) + "\n"), other).toString("base64"))
  const r = marrow("rollback", "42", "--to", theirs, "--from", join(two, FEED), "--dist", join(tmp, "none"))
  holds("a withdrawal to a feed another signed is refused", r.code === 2 && r.out.includes("not signed with the key"), r.out)
}

// ---- An app whose maker gave it another name

{
  const said = read(join(app, "marrow.json"))
  writeFileSync(join(app, "marrow.json"), said.replace('"name": "Stand In"', '"name": "Notes 2"'))
  const named = release("45", "0.1.4")
  served = files(named)
  const image = Object.keys(served).find((f) => f.endsWith(".AppImage"))
  same("the release has the new name", image, "Notes-2-0.1.4-" + FEED_ARCH + ".AppImage")
  const m = box()
  open(m)
  await says(m, "0.1.0 starts")
  tell(m, "check")
  await says(m, "Version 0.1.4 is ready", "an app with another name is taken for the same app")
  tell(m, "restart")
  await says(m, "0.1.4 starts", "and starts in its place")
  same("under the file name the person has, and it is the new one byte for byte", [readdirSync(join(m.dir, "apps")), sum(readFileSync(m.app))], [["Stand In.AppImage"], sum(served[image!])])
  await until("nothing of the old one stays behind", () => left(m).length === 0, m)
  await quit(m)
  same("its data is where it was, and nowhere else", readdirSync(join(m.home, ".local/share")), [ID])
  open(m)
  await until("it opens again", () => log(m).split("0.1.4 starts").length === 3, m)
  await quit(m)
  writeFileSync(join(app, "marrow.json"), said)
}

// ---- What is not the maker's

const good = build({ build: "42", heavy: true })
const NEWS = "The news of updates is not signed by this app's maker", NOT_SIGNED = "The download is not signed by this app's maker"
announce(good); served[FEED] = Buffer.from(String(served[FEED]).replace('"rollout":100', '"rollout":101')); await refused("a feed changed on the way", NEWS)
announce(good, {}, other); await refused("a feed another signed", NEWS)
announce(good, {}, maker, (_id, s) => "marrow feed 1\ncom.example.other\n" + s + "\n"); await refused("a feed signed for another app", NEWS)
announce(good, {}, maker, (id, s) => "marrow app 1\n" + [id, "0.1.1", "42", s].join("\n") + "\n"); await refused("a feed signed as an app is", NEWS)
announce(good); served[FEED + ".sig"] = Buffer.from("x"); await refused("a feed with no signature", NEWS)
announce(good); delete served[FEED + ".sig"]; await refused("a feed whose signature is not there", "could not be reached")
announce(good, { id: "com.example.other" }); await refused("a signed feed for another app's id", "The feed is for another app.")
announce(good, { os: "mac" }); await refused("a feed for another system", "another kind of computer")
announce(good, { arch: "riscv64" }); await refused("a feed for another processor", "another kind of computer")
announce(good, { min_os: "9.99" }); await refused("a release for a newer system", "needs a system with glibc 9.99 or newer")
announce(good, { files: [{ url: base + "S.deb", size: 9, sha256: sum(Buffer.from("x")) }] }); await refused("a release with a .deb alone", "nothing for this app to take")
announce(build({ build: "40", version: "0.0.9" })); await refused("an older build", "This is the newest version.")
for (const [what, o] of [
  ["an app with no seal", { build: "42", by: null }],
  ["an app another sealed", { build: "42", by: other }],
  ["an app sealed for another id", { build: "42", id: "com.example.other" }],
  ["an older app given out as a newer", { build: "43", sealed: { version: "0.1.0", build: "41" } }],
] as const) { announce(build(o)); await refused(what, NOT_SIGNED, true) }
{
  const m = build({ build: "42" })
  const b = Buffer.from(served[m.name])
  b[b.length - 5000] ^= 1
  served[m.name] = b
  announce(m)
  await refused("an app changed after it was sealed", NOT_SIGNED, true)
  announce(good)
  served[good.name] = Buffer.concat([served[good.name].subarray(0, -1), Buffer.from("x")])
  await refused("a download that is not what the feed names", "", true)
}

// ---- A new build that does not start well

for (const behaviour of ["crash", "mute"]) {
  announce(build({ build: "43", behaviour }))
  const m = box()
  open(m)
  await says(m, "starts", "the app runs")
  tell(m, "check")
  await says(m, "is ready", "a build that will " + behaviour + " is fetched like any")
  tell(m, "restart")
  await says(m, "0.1.2 starts", "it starts")
  if (behaviour === "mute") { await sleep(3000); same("one that runs on is on trial still", [buildOf(m), existsSync(join(m.up, "trial"))], ["43", true]); kill(window(m)) }
  await says(m, "Version 0.1.2 did not start well, so this one is back.", "the one before is back, and says so")
  untouched("a build that did not start well", m)
  asks = []
  tell(m, "check")
  await says(m, "it is not tried again", "it is not tried again")
  same("nor asked for", imageAsks(), [])
  await quit(m)
}
{
  // The power goes while a new build is on trial: its next start is followed.
  announce(build({ build: "43", behaviour: "mute" }))
  const m = box()
  open(m)
  await says(m, "starts", "the app runs")
  tell(m, "check")
  await says(m, "is ready", "a release waits before the power goes")
  tell(m, "restart")
  await says(m, "0.1.2 starts", "it is on trial")
  kill(running(m))
  await until("all is dead", () => running(m).length === 0, m)
  same("the new build stands there, unproved by use", [buildOf(m), existsSync(join(m.up, "journal"))], ["43", true])
  open(m)
  await until("its next start is followed", () => running(m, "look").length > 0, m)
  await sleep(700)
  kill(window(m))
  await says(m, "Version 0.1.2 did not start well", "one that falls then is swapped back")
  await quit(m)
  untouched("a build that fell after the power went", m)
}

// ---- An app that is quit starts the next time as the new version

for (const behaviour of ["", "fall", "crash"]) {
  announce(build({ build: "43", behaviour }))
  const m = box()
  // Nothing on Linux says whether anybody uses an app, so there it is never restarted by itself.
  open(m, { STAND_UNUSED_MS: "500" })
  await says(m, "starts", "the app runs")
  tell(m, "check")
  await says(m, "is ready", "a release waits for an app that will be quit")
  await sleep(3000)
  same("it is not restarted while it is open", [buildOf(m), log(m).includes("by itself")], ["41", false])
  await quit(m)
  same("quit, it is the new version, and nothing was started", [buildOf(m), log(m).includes("0.1.2 starts")], ["43", false])
  open(m)
  if (behaviour === "") {
    await says(m, "0.1.2 starts", "the next start is the new version")
    await until("which is well, and the old one goes", () => left(m).length === 0, m)
  } else {
    await says(m, "Version 0.1.2 did not start well", "one that falls then is swapped back")
    untouched("a build that fell after a quit", m)
  }
  await quit(m)
}

// ---- Where an app cannot update itself

const cannot = async (what: string, why: string, m: Box, program?: string) => {
  asks = []
  const k = open(m, {}, program)
  await says(m, "starts", what + ": it runs")
  tell(m, "check")
  await says(m, why, what + ": it says why")
  if (program) { tell(m, "quit"); await until("it is gone", () => k.exitCode !== null, m) }
  await quit(m)
  same(what + ": nothing was asked of the network", asks, [])
}
announce(build({ build: "42" }))
await cannot("an app that was changed", "was changed after its maker signed it", box((() => { const b = Buffer.from(first[imageName("0.1.0")]); b[b.length - 700] ^= 1; return b })()))
await cannot("an app with no seal", "was changed after its maker signed it", box(served[build({ build: "41", by: null }).name]))
await cannot("an app with no key in it", "made without its maker's key", box(served[build({ build: "41", about: { key: "" } }).name]))
{ const m = box(); chmodSync(join(m.dir, "apps"), 0o555); await cannot("a person with no right to the folder", "You have no right to change the folder", m); chmodSync(join(m.dir, "apps"), 0o755); untouched("no right", m) }
{ const m = box(undefined, "/other-disk"); await cannot("an app on another disk", "Move the app to a folder of yours", m); rmSync(m.app) }
await cannot("one the system installed", "installed as a package of the system, which updates it", box(), join(tmp, "deb/usr/lib/stand/start"))

// ---- What the start says when there is nothing to draw with

{
  const m = box()
  const start = (more: Record<string, string>) => new Promise<{ code: number | null; said: string }>((r) => { const k = spawn(m.app, [], { env: env(m, more), cwd: "/" }); let said = ""; k.stderr.on("data", (d) => { said += d }); k.on("exit", (code) => r({ code, said })) })
  const none = await start({ VK_DRIVER_FILES: "/nowhere.json", VK_ICD_FILENAMES: "/nowhere.json" })
  holds("with no Vulkan driver it ends, and says what to install", none.code === 1 && none.said.includes("no Vulkan driver") && none.said.includes("mesa-vulkan-drivers"), JSON.stringify(none))
  holds("in a dialog too", read(join(m.home, "stand/dialog")).includes("mesa-vulkan-drivers"))
  const bare = await start({ DISPLAY: "", WAYLAND_DISPLAY: "" })
  holds("with no desktop it says so", bare.code === 1 && bare.said.includes("needs a desktop"), JSON.stringify(bare))
  same("the app itself never ran", log(m), "")
}

server.closeAllConnections()
server.close()
done("a Linux package that updates itself")
process.exit(0)