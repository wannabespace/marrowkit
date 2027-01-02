import { execFileSync } from "node:child_process"
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { contents } from "./archive.ts"
import { SHARED, templates } from "./templates.ts"

// Makes each template of `marrow new` an app in a folder, in a workspace with this tree's packages, to check, test and
// run while you work:
//   node release/apps.ts <folder> && blood test <folder>/chat

const root = fileURLToPath(new URL("..", import.meta.url))
const read = (path: string) => readFileSync(join(root, path), "utf8")
/** The templates as apps in the folder `to`, and beside this tree's packages those of `more`. */
export function apps(to: string, ...more: string[]) {
  const all = contents(), index = all.get("index")!.toString().split("\n").map((l) => l.split(" "))
  const packages = [...read("workspace.blood").split("grants:")[0].matchAll(/"(\w+)"/g)].map((m) => m[1]).filter((p) => p !== "all" && p !== "seal").concat(more)
  for (const p of packages) cpSync(join(root, p), join(to, p), { recursive: true, filter: (f) => !f.endsWith("_tests.blood") && !f.endsWith("/.blood") })
  const put = (path: string, text: string) => { mkdirSync(dirname(join(to, path)), { recursive: true }); writeFileSync(join(to, path), text) }
  for (const { name, title } of templates) {
    const pkg = name.replaceAll("-", "_")
    const filled = (path: string) => all.get(path)!.toString().replaceAll("@@pkg@@", pkg).replaceAll("@@title@@", title).replaceAll("@@id@@", "com.example." + name).replace(/, source: \.Git \{[^}]*\}/g, "")
    for (const f of SHARED) put(`${name}/${f}`, filled("templates/" + f))
    put(`${name}/main.blood`, filled(`templates/${name}.blood`))
    put(`${name}/package.blood`, filled(`templates/${name}.package`).replace(/ *toolchain: .*\n/, "").replace(/^(?!.*\.Blood)(.*), allow_callbacks: \[.*?\]/gm, "$1"))
    for (const f of index.find((l) => l[0] === "template" && l[1] === name)![2].split(",")) put(`${name}/kit/${f}`, all.get("kit/" + f)!.toString().replace(/^namespace \w+/, "namespace " + pkg))
  }
  put("workspace.blood", `Workspace {\n    members: ${JSON.stringify([...packages, ...templates.map((t) => t.name)])}\n    ${/toolchain: "[^"]+"/.exec(read("workspace.blood"))![0]}\n}\n`)
  // Its lock is the repository's, less what no package here names.
  cpSync(join(root, "package.lock"), join(to, "package.lock"))
  execFileSync("blood", ["pkg", "lock", "--offline"], { cwd: to, stdio: ["ignore", "ignore", "inherit"] })
}

if (process.argv[1] === import.meta.filename) {
  if (!process.argv[2]) throw new Error("node release/apps.ts <folder>")
  apps(process.argv[2])
}
