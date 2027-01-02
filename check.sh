#!/bin/sh
# The one gate of the repository.
#
#   sh check.sh             every part, in the order below
#   sh check.sh desktop     one part; several may be named
#
#   private    nothing of another application, no person's path or address, no maker's logo; one version
#   desktop    the packages and the kit in a tree of their own, as a stranger's clone would be: they
#              lock, check, test and lint with no finding; every blood block of every README compiles,
#              and one with a main and no window is run; an app in another folder, made as the READMEs
#              say, fetches the packages from a Git repository made of that tree, runs, names each
#              and builds
#   example    each example with a package.blood (examples/path is the site's path, which ship follows): its copy of the kit is the kit, every component that acts stands on its bench (the table of
#              behaviours in testing), it checks, tests, lints and builds, writes
#              its pages as static HTML; an app made by marrow new checks and tests, before and after marrow add, and so does each template
#   ship       the tasks example built, packaged and signed ad hoc as an application, and what was made read
#              back with the system's own tools; the path of site/pages is followed step by step, from an empty folder to an application; a
#              Blood app with nothing of the kit is built, packaged, signed ad hoc and opened; then
#              proof/: a stand-in with every field of the description, each read back, and each mistake told;
#              and one that updates itself, against a host, an archive, a disk and a maker that do it harm
#   site       the documentation: the drawings committed for it are what the kit draws now, and it is
#              built from the repository: what has no page, a sample whose text has moved, a link that
#              leads nowhere or a page over its weight fails its build; then the browser tests of what
#              was built, on the server it has in production
#
# Everything is written to a temporary folder or to one .gitignore names, and the site is served on a
# free port, so two worktrees can run this at once. It needs git, Blood (install.sh brings the version
# workspace.blood pins), Node and, for the site, "pnpm install" run once in site/.
# MK_BROWSERS=all fails when a browser is missing, instead of leaving it out by name.
set -eu
LC_ALL=C
export LC_ALL
root=$(cd "$(dirname "$0")" && pwd -P)
cd "$root"
tmp=$(cd "$(mktemp -d)" && pwd -P)
mounted=""
trap '[ -z "$mounted" ] || hdiutil detach -quiet "$mounted" || true; rm -rf "$tmp"' EXIT
trap 'exit 1' HUP INT TERM
: > "$tmp/skipped"

step=start
say() { step=$*; printf 'check: %s\n' "$*"; }
skip() { printf 'check: skip: %s\n' "$*"; printf '%s\n' "$*" >> "$tmp/skipped"; }
die() { printf 'check: %s\ncheck: FAILED at: %s\n' "$*" "$step" >&2; exit 1; }
# A command whose output matters only when it fails.
run() { "$@" > "$tmp/log" 2>&1 || { cat "$tmp/log" >&2; die "did not pass: $*"; }; }

toolchain=$(sed -n 's/.*toolchain: *"\([^"]*\)".*/\1/p' workspace.blood)
version=$(sed -n 's/^pub const VERSION: str = "\([^"]*\)".*/\1/p' all/marrowkit.blood)
[ -n "$toolchain" ] && [ -n "$version" ] || die "no toolchain pin or VERSION found"
name_of() { sed -n 's/^ *name: *"\([^"]*\)".*/\1/p' "$1/package.blood" | head -1; }

private() {
    say "private: names, paths, addresses, logos"
    # Each pattern has one letter in brackets, so this file does not match itself.
    apps='(^|[^A-Za-z])Fina[l]([^A-Za-z]|$)|fina[l]-ui|Fina[l]Marks|~/\.fina[l]|^namespace fina[l]$|[b]loomkit|[-]-bk-'
    makers='claud[e]|code[x]|opena[i]|antigravit[y]|gro[k]|anthropi[c]|postho[g]'
    person='/Users/[A-Za-z]|[/]private/tmp|[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z][A-Za-z]+'
    # Every file Git has or would take. The installer is another's text, and so are the skills an
    # agent reads to work here (THIRD_PARTY_NOTICES.md): they name whom they like, and no app gets them.
    git ls-files -co --exclude-standard | grep -v '^\.agents/skills/' | while IFS= read -r f; do [ ! -f "$f" ] || printf '%s\n' "$f"; done > "$tmp/files"
    grep -vxE 'install\.sh' "$tmp/files" > "$tmp/ours"
    found() { # <list> <what> <grep flags...>
        list=$1; what=$2; shift 2
        if tr '\n' '\0' < "$list" | xargs -0 grep -n "$@" /dev/null >&2; then die "$what (above)"; fi
    }
    # The README, the site's card beside a page and the page with that app's own marrow.json alone name the app that shows what all this is for.
    grep -vxE 'README\.md|site/src/routes/\$\.tsx|site/pages/marrow\.md' "$tmp/files" > "$tmp/unnamed"
    found "$tmp/unnamed" "another application's name" -IE -e "$apps"
    # The site counts its page views with one of them, its headers let the browser ask it, and a page says that marrow does too.
    grep -vxE 'site/(src/count\.ts|host\.ts|vercel\.json|pages/statistics\.md)' "$tmp/files" > "$tmp/unmade"
    found "$tmp/unmade" "a maker's name" -IiE -e "$makers"
    found "$tmp/ours" "a person's folder or address" -IE -e "$person"
    # Fonts and pictures too: a build can leave its folder in them.
    found "$tmp/ours" "a person's folder in a binary file" -aE -e '/Users/[A-Za-z]'
    if grep -iE "$makers" "$tmp/files" >&2 || grep -E 'Marks|(^|/)marks\.(json|py)$' "$tmp/files" >&2; then die "a file named as a maker's logo (above)"; fi

    # A look is the theme's: elsewhere in the kit a colour, a face or a corner in numbers is a constant with a name.
    ls kit/*.blood | grep -vE '_tests\.blood$|/theme\.blood$' > "$tmp/looks"
    if tr '\n' '\0' < "$tmp/looks" | xargs -0 grep -nE 'from_rgb\((0x|[0-9])[^)]*\)|Color \{ *r:|ui\.FACE_[A-Z]|radius: *[0-9.]*[1-9]' | grep -vE '^[^:]*:[0-9]+: *//|(priv|pub) const ' >&2; then die "a component has a look of its own (above): take it from the theme, or give it a name"; fi

    # A key is written by `prim.chord`, as the system it is shown on writes it.
    if grep -rnE '"[^"]*(⌘|⌥|⇧|⌃)[^"]*"' --include='*.blood' kit examples | grep -vE '_tests\.blood:|^[^:]*:[0-9]+: *//' >&2; then die "a key written for a Mac alone (above): prim.chord writes it"; fi

    # What an app's author calls is marked pub, and is what the documentation lists. All else can be named by the kit, by a test
    # or by an app with a loop of its own, and may change without a word. A number that moves here is meant.
    say "private: the names each library offers"
    for said in hotkeys:18 chrome:0 prim:140 router:30 async:21 form:16 updater:14 testing:57 native:66 marrow:4 edit:0 snap:0 devtools:0 kit:370; do
        p=${said%:*}
        n=$(ls "$p"/*.blood | grep -v '_tests\.blood$' | xargs cat | grep -cE '^pub (linear )?(fn|struct|enum|const|trait|type) ' || true)
        [ "$n" = "${said#*:}" ] || die "$p offers $n names, and ${said#*:} are meant: take pub off what only the others need, or change the number in check.sh"
    done

    say "private: one version ($version)"
    for m in */package.blood examples/*/package.blood; do
        grep -q "^ *version: \"$version\"" "$m" || die "$m is not at version $version"
    done
    grep -q "^## $version" CHANGELOG.md || die "CHANGELOG.md has no section for $version"
}

kit_into() { # <folder> <namespace>: the kit as an app copies it
    mkdir -p "$1"
    for f in "$root"/kit/*.blood; do sed "1s/^namespace .*/namespace $2/" "$f" > "$1/$(basename "$f")"; done
}
# Lint, silent but for its findings, where it stands. The kit copied into an app is the kit, whose looks are answered there.
lint() {
    out=$(blood lint "$@" 2>&1 | grep -E '((advice|warning|error) lint\[|^error)' | grep -v '/kit/' || true)
    [ -z "$out" ] || { printf '%s\n' "$out" >&2; die "lint has findings (above); blood-lint.json holds the answered ones"; }
}

# The manifest README.md says an app has, fetching the packages from a Git repository made of the
# packages as they are here: $tmp/app/package.blood, whose app is $app.
consumer() {
    [ -z "${app:-}" ] || return 0
    mkdir "$tmp/repo" "$tmp/app"
    members=""
    for m in */package.blood; do
        p=$(dirname "$m")
        mkdir "$tmp/repo/$p"
        cp "$p"/*.blood "$tmp/repo/$p/"
        members="$members\"$p\", "
    done
    printf 'Workspace { members: [%s], toolchain: "%s" }\n' "${members%, }" "$toolchain" > "$tmp/repo/workspace.blood"
    (
        cd "$tmp/repo"
        git init -q .
        git add -A
        git -c user.name=check -c user.email=check@localhost commit -qm tree
    )
    rev=$(cd "$tmp/repo" && git rev-parse HEAD)
    awk '/^```blood$/ { on = 1; next } /^```$/ { on = 0 } on && /^Package \{/ { it = 1 } on && it' docs/PACKAGES.md > "$tmp/consumer.blood"
    [ -s "$tmp/consumer.blood" ] || die "docs/PACKAGES.md has no blood block that is the consumer's manifest"
    sed "s|source: \.Git { url: \"[^\"]*\", [a-z]*: \"[^\"]*\", path: \"\([a-z]*\)\" }|source: .Git { url: \"file://$tmp/repo\", rev: \"$rev\", path: \"\1\" }|" "$tmp/consumer.blood" > "$tmp/app/package.blood"
    grep -q "file://$tmp/repo" "$tmp/app/package.blood" || die "that manifest has no .Git source to point at this tree"
    grep -q "toolchain: \"$toolchain\"" "$tmp/app/package.blood" || die "that manifest does not pin Blood $toolchain"
    app=$(name_of "$tmp/app")
    # The package cache is a copy, so the person's own is not written. Its hidden files, and those that
    # end in .blood-tmp-, are what a fetch running beside this has half made.
    cache=${BLOOD_PKG_CACHE:-$HOME/.cache/blood/v1/pkgs}
    mkdir "$tmp/cache"
    [ ! -d "$cache" ] || rsync -a --exclude='*.blood-tmp-*' "$cache"/* "$tmp/cache/"
}
# Blood in an app made from that manifest.
as_app() { (export BLOOD_PKG_CACHE="$tmp/cache" BLOOD_PKG_ALLOW_LOCAL=1; run "$@"); }

desktop() {
    # Docking's model is for any platform, as docs/PRIM.md says: only dock_ui.blood is of a window.
    if grep -nE '(^|[^A-Za-z_."])ui\.[A-Za-z]' prim/tiles.blood prim/strip.blood prim/pan.blood prim/dock.blood prim/flight.blood | grep -vE '^[^:]*:[0-9]+: *//' >&2; then die "docking's model names ui (above)"; fi
    # The tree: every package, and a package for each README block that is an app of its own.
    #   "namespace x"  a file of an app: package d<n>, with the kit when it is the kit's README;
    #   "Package {"    the consumer's manifest;
    #   marrow's has none: it is a command, and an app has marrow.json of it;
    #   anything else  a test file of that README's own package, in place of its readme_tests.blood; docs/PRIM.md is prim's too.
    deps='Dep { name: "router" }, Dep { name: "async" }, Dep { name: "form" }, Dep { name: "edit" }, Dep { name: "hotkeys", allow_ffi: true }, Dep { name: "chrome", allow_ffi: true }, Dep { name: "prim" }, Dep { name: "testing" }, Dep { name: "snap" }, Dep { name: "devtools", allow_ffi: true }, Dep { name: "native", allow_ffi: true }, Dep { name: "marrow", caps: [.Fs, .Process, .Env, .Clock, .Random, .Stdio] }, Dep { name: "updater", caps: [.Fs, .Process, .Env, .Clock, .Random, .Stdio] }, Dep { name: "ui", source: .Blood, allow_ffi: true, allow_callbacks: ["blood_ui_live_relayout_cb"] }, Dep { name: "ui.app", source: .Blood, allow_ffi: true }, Dep { name: "motion", source: .Blood }, Dep { name: "html", source: .Blood }, Dep { name: "md", source: .Blood }'
    tree=$tmp/tree
    mkdir "$tree" "$tree/docs" "$tmp/blocks"
    members=""
    for m in */package.blood; do
        p=$(dirname "$m")
        mkdir "$tree/$p"
        cp "$p"/*.blood "$tree/$p/"
        members="$members\"$p\", "
    done
    cp blood-lint.json "$tree/"
    n=0
    runs=""
    for readme in */README.md docs/*.md; do
        rm -f "$tmp"/blocks/*
        awk -v dir="$tmp/blocks" '/^```blood$/ { k++; on = 1; next } /^```$/ { on = 0 } on { print > (dir "/" k ".blood") }' "$readme"
        case $readme in
            docs/*) p=$(basename "$readme" .md | tr '[:upper:]' '[:lower:]') says=docs_tests ;;
            *) p=$(dirname "$readme") says=readme_tests; [ "$p" = marrow ] || [ -f "$tmp/blocks/1.blood" ] || die "$readme has no blood block: each README shows its package in use" ;;
        esac
        for b in "$tmp"/blocks/*.blood; do
            [ -f "$b" ] || continue
            case $(sed -n 1p "$b") in
                "namespace "*)
                    n=$((n + 1))
                    d=$tree/docs/d$n
                    mkdir "$d"
                    sed "1s/.*/namespace d$n/" "$b" > "$d/main.blood"
                    [ "$p" != kit ] || kit_into "$d/kit" "d$n"
                    entry=""
                    if grep -q '^pub fn main()' "$b"; then
                        entry="entry: \"d$n.main\", "
                        grep -qE 'ui\.WindowHost|provide \{ Desktop' "$b" || runs="$runs d$n"
                    fi
                    printf 'Package {\n    name: "d%s"\n    %sdeps: [%s]\n}\n' "$n" "$entry" "$deps" > "$d/package.blood"
                    ;;
                "Package {"*) ;;
                *)
                    [ -f "$tree/$p/package.blood" ] || die "$readme: a blood block that is not a package's test must begin with a namespace line or Package {"
                    { printf 'namespace %s\n\n' "$p"; cat "$b"; } > "$tree/$p/$says.blood"
                    ;;
            esac
        done
    done
    [ "$n" -gt 0 ] || die "no README block was found"
    printf 'Workspace { members: [%s"docs/*"], toolchain: "%s" }\n' "$members" "$toolchain" > "$tree/workspace.blood"

    say "desktop: the packages, the kit and $n programs of the READMEs and docs: lock, check, test, lint"
    (
        cd "$tree"
        run blood pkg lock
        run blood check
        run blood test
        tail -1 "$tmp/log"
        lint
        for d in $runs; do run blood run "$d.main"; done
    )

    say "desktop: an app of its own, as the READMEs say"
    consumer
    cd "$tmp/app"
    # async's own example beside that manifest, in the namespace of its package.
    as_app blood pkg lock
    awk '/^```blood$/ { k++; on = k == 1; next } /^```$/ { on = 0 } on' "$root/async/README.md" | sed "1s/^namespace .*/namespace $app/" > main.blood
    as_app blood run
    # The kit README's steps: the kit in the app's namespace, motion after ui.app, its program.
    mkdir "$tmp/kitted" && cp package.blood "$tmp/kitted/" && cd "$tmp/kitted"
    kit_into kit "$app"
    with motion ui.app
    with md motion
    awk '/^```blood$/ { on = 1; next } /^```$/ { on = 0 } on' "$root/kit/README.md" > main.blood
    grep -q "^namespace $app$" main.blood || die "the kit README's program is not in the namespace of the README's manifest"
    cat > names_tests.blood <<EOF
namespace $app

test "every package of the manifest goes by its own name" {
    assert router.Pattern.new("/a/:b") is .Some(_)
    assert native.Kept { dir: "a" }.known.is_empty()
    assert async.Cache<u8, u8> {}.state(1).pending
    assert form.why([(1u8, "no")], 1) == "no"
    assert hotkeys.text([hotkeys.ch('k', cmd: true)]) == "cmd+k"
    assert prim.Root {}.caret_on()
    assert native.idle<u8>("com.example.a").id == "com.example.a"
    assert updater.earlier("2026-01-01T00:00:00Z", "2026-01-02T00:00:00Z")
    assert marrow.VERSION == "$version"
}
EOF
    as_app blood pkg lock
    as_app blood check
    as_app blood test names_tests.blood
    as_app blood build
    cd "$root"
}
# One of Blood's own packages more in ./package.blood, after another there.
with() { sed "/name: \"$2\"/a\\
        Dep { name: \"$1\", source: .Blood }
" package.blood > package.with && mv package.with package.blood; }

example() {
    # A machine that has not built this yet has none of the packages package.lock names; one that has fetches nothing.
    run blood pkg fetch
    if grep -nE '(^|[^A-Za-z_."])(ui|prim|native|async|snap)\.[A-Za-z]' examples/tasks/core.blood | grep -vE '^[0-9]+: *//' >&2; then die "examples/tasks/core.blood names what only a window has (above)"; fi
    for m in examples/*/package.blood; do
        e=$(dirname "$m")
        name=$(name_of "$e")
        say "example: $e"
        # Pieces the site shows, and an app of plain ui: neither has the kit, nor a page to write.
        if [ ! -d "$e/kit" ]; then
            run blood check "$e"
            run blood test "$e"
            lint "$e"
            [ ! -f "$e/main.blood" ] || run blood build "$e" -o "$tmp/$name"
            continue
        fi
        kit_into "$tmp/kit-$name" "$name"
        diff -r "$e/kit" "$tmp/kit-$name" >&2 || die "$e/kit is not the kit: copy kit/*.blood over it, in the namespace $name"
        run blood check "$e"
        run blood test "$e"
        lint "$e"
        if [ -f "$e/specimens_tests.blood" ]; then
            # A signature may run over several lines: each is read as one.
            for c in $(awk '/^(pub )?fn /{s=$0; while (s ~ /[(,]$/ && (getline l) > 0) s = s " " l; print s}' kit/*.blood | sed -nE 's/^(pub )?fn ([a-z_]+)<.*(: Msg[,)]|Option<Msg>|Ask<Msg>|-> Msg[,)]).*/\2/p'); do
                grep -qE "(^|[^a-z_])$c([^a-z_]|$)" "$e/specimens_tests.blood" || die "kit/: $c takes a message and does not stand on the bench of $e/specimens_tests.blood"
            done
        fi
        if [ -f "$e/sections.blood" ]; then
            # The screen that shows the whole kit: a file of the kit is shown there, or said not to be.
            for f in kit/*.blood; do
                c=$(basename "$f" .blood)
                case $c in *_tests) continue ;; esac
                grep -qE "(file: \"$c\"|^    \(\"$c\",)" "$e"/*.blood || die "kit/$c.blood has no section in $e, and no line in its NOT_SHOWN saying why"
            done
        fi
        run blood build "$e" -o "$tmp/$name"
        run blood run "$name.main" -- --site "$tmp/site-$name"
        [ -s "$tmp/site-$name/index.html" ] || die "$e wrote no index.html"
        if grep -q '<script' "$tmp/site-$name/index.html"; then die "a static page holds a script"; fi
    done
    say "kit: every public thing says what it is, every component takes its parameters in one order, and every control's height is held"
    run node release/said.ts
    for f in $(grep -lE 'H_(XS|SM|CONTROL|LG)([^A-Z_]|$)|size\.h\(\)|\.metrics\(|toggle_h\(' kit/*.blood); do
        c=$(basename "$f" .blood)
        case $c in *_tests | theme) continue ;; esac
        grep -qE "(file: \"$c\"|^    \(\"$c\",)" kit/level_tests.blood || die "kit/$c.blood names a control's height, and kit/level_tests.blood neither draws it in its row nor says why not"
    done
    say "example: an app made by marrow new, and components copied into it by marrow add"
    run node release/archive.ts --check
    consumer
    export BLOOD_PKG_CACHE="$tmp/cache"
    run node proof/new.ts "file://$tmp/repo" "$rev"
    tail -1 "$tmp/log"
    run node proof/templates.ts "file://$tmp/repo" "$rev"
    tail -1 "$tmp/log"
    unset BLOOD_PKG_CACHE
}

ship() {
    [ "$(uname)" = Darwin ] || die "an application is built on a Mac"
    say "ship: the tasks example as an application, signed ad hoc"
    run blood pkg fetch
    dist=$tmp/dist
    run examples/tasks/marrow build --dist "$dist"
    made=$dist/Tasks.app
    run codesign --verify --strict --deep "$made"
    codesign --display --verbose=4 "$made" 2>&1 | grep -q 'flags=.*runtime' || die "the bundle is not under the hardened runtime"
    [ "$(plutil -extract CFBundleShortVersionString raw "$made/Contents/Info.plist")" = "$version" ] || die "the bundle is not version $version"
    # The screen of everything, which shows what only an application can do, is one too.
    run examples/everything/marrow build --app --dist "$tmp/dist-everything"
    # Out of its folder it still knows where what it carries is.
    (cd / && "$tmp/dist-everything/Everything.app/Contents/MacOS/everything" --where) | grep -q "^bundled=true resources=$tmp/dist-everything/Everything.app/Contents/Resources/$" || die "the bundle of examples/everything does not find its resources"
    # Opened as `update` opens an app nobody asked for, it stays behind the one in front; opened by a person it does not.
    # It shows a window and takes the keyboard, so only on a machine of GitHub's.
    if [ "${GITHUB_ACTIONS:-}" = true ]; then
        everything=$tmp/dist-everything/Everything.app
        in_front() { lsappinfo info -only pid "$(lsappinfo front)" | grep -oE '[0-9]+' | tail -1; }
        for how in behind front; do
            open -a TextEdit; sleep 4
            before=$(in_front)
            if [ $how = behind ]; then run open -n -g --env MARROW_BEHIND=1 "$everything"; else run open -n "$everything"; fi
            sleep 8
            pid=$(pgrep -f "$everything/Contents/MacOS/everything" | head -1)
            [ -n "$pid" ] || die "examples/everything did not open"
            now=$(in_front)
            kill "$pid"; sleep 2
            say "ship: $how: $before was in front, then $now, and the app is $pid"
            if [ $how = behind ]; then [ "$now" = "$before" ] || die "an app nobody asked for came to the front"; else [ "$now" = "$pid" ] || die "an app a person opened did not come to the front"; fi
        done
        pkill -x TextEdit || true
    fi
    # What people download holds that same bundle: the zip, and the disk image with its layout.
    (cd "$dist" && run shasum -a 256 -c SHA256SUMS.txt)
    mkdir "$tmp/unzipped"
    run ditto -x -k "$dist/Tasks-$version-arm64.zip" "$tmp/unzipped"
    run diff -r "$made" "$tmp/unzipped/Tasks.app"
    mkdir "$tmp/image"
    run hdiutil attach -nobrowse -readonly -noautoopen -mountpoint "$tmp/image" "$dist/Tasks-$version-arm64.dmg"
    mounted=$tmp/image
    run diff -r "$made" "$tmp/image/Tasks.app"
    [ "$(readlink "$tmp/image/Applications")" = /Applications ] && [ -s "$tmp/image/.DS_Store" ] || die "the disk image lacks its Applications link or its layout"
    run hdiutil detach "$mounted"
    mounted=""
    # The feed says of the zip what is true of it.
    sum=$(sed -n "s/  Tasks-$version-arm64.zip$//p" "$dist/SHA256SUMS.txt")
    [ "$(plutil -extract files.0.sha256 raw "$dist/latest-mac-arm64.json")" = "$sum" ] || die "the feed does not hold the zip's checksum"

    say "ship: the path of the site, every step of it that needs no account"
    consumer
    export BLOOD_PKG_CACHE="$tmp/cache"
    run blood pkg fetch
    run node proof/install.ts "file://$tmp/repo" "$rev"
    tail -1 "$tmp/log"
    say "ship: a Blood app on ui alone, with marrow and nothing of the kit"
    run node proof/bare.ts "file://$tmp/repo" "$rev"
    tail -1 "$tmp/log"
    unset BLOOD_PKG_CACHE

    say "ship: every field of the description, and every mistake in it"
    run node proof/ship.ts
    tail -1 "$tmp/log"
    run node proof/sign.ts
    tail -1 "$tmp/log"

    say "ship: an application that updates itself, and all that is done to stop it or to fool it"
    run node proof/update.ts
    tail -1 "$tmp/log"
}

site() {
    [ -d site/node_modules ] || die "run \"pnpm install\" once in site/"
    run blood pkg fetch
    cd site
    say "site: what is committed is what the kit draws now"
    run node gen/desk.ts --check
    tail -1 "$tmp/log"
    say "site: vite build, tsc"
    run pnpm run build
    run pnpm run typecheck
    say "site: browser tests"
    run pnpm run test
    grep '^skip: ' "$tmp/log" | sed 's/^skip: //' | sort -u > "$tmp/without"
    while IFS= read -r l; do skip "the site in $l"; done < "$tmp/without"
    cd "$root"
}

all="private desktop example ship site"
[ $# -gt 0 ] || set -- $all
for part in "$@"; do
    case $part in private | desktop | example | ship | site) ;; *) die "no part named $part: $all" ;; esac
done
for part in "$@"; do "$part"; done

if [ -s "$tmp/skipped" ]; then
    printf 'check: ok, with these skipped:\n'
    sed 's/^/check:   /' "$tmp/skipped"
else printf 'check: ok\n'; fi
