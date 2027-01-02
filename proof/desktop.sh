#!/bin/sh
# Proves what `native`, `hotkeys` and `prim` do on Linux, on a stand-in for a desktop in Docker: a bus for the person and one
# for the machine, the notifications, panels, tray, shortcuts and settings played by proof/desktop/desktop.py,
# GNOME's own keyring for the secrets, with its own dialog, and a window manager; then `examples/everything`
# in a window, whose title bar is dragged and pressed. Nothing of this computer is asked. Apart from the gate:
#
#   sh proof/desktop.sh
set -eu
cd "$(dirname "$0")/.."
docker image inspect marrow-proof-linux >/dev/null 2>&1 || { echo 'desktop: it stands on the image sh proof/linux.sh makes: run that first' >&2; exit 1; }
docker build -q -t marrow-proof-desktop proof/desktop >/dev/null
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
git ls-files -co --exclude-standard | grep -v '^site/' | COPYFILE_DISABLE=1 tar --no-xattrs -cf "$tmp/tree.tar" -T -
docker run --rm -v "$tmp/tree.tar:/work/tree.tar:ro" marrow-proof-desktop sh -euc '
mkdir -p ~/tree && cd ~/tree && tar -xf /work/tree.tar
export XDG_RUNTIME_DIR=$(mktemp -d)
export DBUS_SESSION_BUS_ADDRESS="unix:path=$XDG_RUNTIME_DIR/bus" DBUS_SYSTEM_BUS_ADDRESS="unix:path=$XDG_RUNTIME_DIR/machine"
# One display for all of it, which the programs the buses start find too.
export DISPLAY=:99
Xvfb :99 -screen 0 1600x1200x24 >/dev/null 2>&1 &
for _ in $(seq 100); do xdpyinfo >/dev/null 2>&1 && break; sleep 0.05; done
openbox >/dev/null 2>&1 &
# The third is a desktop with nothing on it.
for bus in "$DBUS_SESSION_BUS_ADDRESS" "$DBUS_SYSTEM_BUS_ADDRESS" "unix:path=$XDG_RUNTIME_DIR/bare"; do dbus-daemon --session --fork --address="$bus" >/dev/null; done
printf test | gnome-keyring-daemon --unlock --components=secrets --daemonize >/dev/null 2>&1
export NATIVE_DESKTOP=$XDG_RUNTIME_DIR/heard
python3 proof/desktop/desktop.py "$NATIVE_DESKTOP" >"$XDG_RUNTIME_DIR/ready" &
for _ in $(seq 100); do grep -q ready "$XDG_RUNTIME_DIR/ready" && break; sleep 0.05; done
grep -q ready "$XDG_RUNTIME_DIR/ready"
# The person at the keyring: they type its password when its dialog comes up, and twice for a keyring that is new.
(while :; do w=$(xdotool search --onlyvisible --class gcr-prompter 2>/dev/null | tail -1); [ -n "$w" ] && sleep 0.5 && xdotool windowfocus --sync "$w" type test && { xdotool getwindowname "$w" | grep -q Unlock || xdotool key Tab type test; } && xdotool key Return && sleep 2; sleep 0.2; done) 2>/dev/null &
hands=$!
blood test prim -k desktop
blood test native --timeout=120
kill "$hands"
blood test hotkeys
# The example in a real window. It is handed a file as a second copy would, which only its own turn can answer.
blood pkg fetch >/dev/null
blood build examples/everything -o "$XDG_RUNTIME_DIR/everything" >/dev/null
"$XDG_RUNTIME_DIR/everything" &
app=$!
for _ in $(seq 100); do gdbus call --session -d org.freedesktop.DBus -o /org/freedesktop/DBus -m org.freedesktop.DBus.NameHasOwner com.example.marrowkit-everything | grep -q true && break; sleep 0.1; done
sleep 1
# proved <what> <command...>: the command holds within ten seconds.
proved() { what=$1; shift; for _ in $(seq 50); do if "$@" 2>/dev/null; then echo "desktop: $what"; return; fi; sleep 0.2; done; echo "desktop: not so: $what" >&2; exit 1; }
taken() { [ "$(gdbus call --session --timeout 2 -d com.example.marrowkit-everything -o /com/example/marrowkit_everything -m org.freedesktop.Application.Open "[\"file:///tmp/a.md\"]" "{}")" = "()" ]; }
proved "the window took a file from another copy" taken
proved "the window is kept as it was" grep -q "^0 - - 1100 760" ~/.local/share/com.example.marrowkit-everything/windows
sh proof/desktop/title_bar.sh "$app"
'
