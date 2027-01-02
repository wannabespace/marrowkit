# native

What an app has of the Mac or the Linux it runs on: windows kept where they were, the menu bar, the tray, notifications,
secrets, files, links, start at login, shortcuts, and facts about the system. Depends on nothing but `std`.

The app's state holds a `native.System`. `update` asks it for things and names the message to send when there is an answer;
once a turn `native.turn` does what was asked and gives back the messages that came. Answers with something in them leave it
in `system.files`, `system.picture`, `system.reply` or `system.secret_answer` while their message is in `update`. Nothing waits, and an app
that calls nothing loads nothing.

| | |
|---|---|
| windows | `frame`, `window`, `act`, `look` |
| menus, tray | `menus`, `popup`, `tray`, made of `item`, `check`, `rule` |
| notifications, Dock | `notify`, `ask_notes`, `take_back`, `note_settings`, `badge`, `progress`, `attention` |
| secrets | `secret`, `keep_secret`, `drop_secret` |
| files | `open_files`, `save_file`, `reveal`, `open_file`, `trash`, `browse` |
| clipboard | `copy_files`, `copy_picture`, `paste_files`, `paste_picture` |
| the app | `first`, `at_login`, `awake`, `shortcut` |
| facts | `System.facts` |

[examples/everything](../examples/everything) calls each of them, a button each (`calls.blood`), with the loop in its `main.blood`.

## Its own files

A program run from its source finds its files in the folder it was started in. In a Mac's bundle its files are in
`Contents/Resources`, in a Linux package beside it in `resources`, and it may write in neither. A path that begins with
`resources()` is right every way:

```blood
namespace myapp

// Where this app's sounds are and where it keeps its notes, run bare or from its bundle.
pub fn main() -> u8 {
    provide { std.sys.Host } {
        let sound = "${native.resources()}sounds/done.wav"
        let notes = if native.bundled() { native.support("com.example.notes") } else { ".notes" }
        if !native.bundled() && sound == "sounds/done.wav" && notes == ".notes" { 0 } else { 1 } // the exit code: 0 is no error
    }
}
```

- `resources()` ends in `/`, or is empty when the program is in no application.
- `support(id)` is `Library/Application Support/<id>` in the person's home folder on a Mac, and `<id>` in `XDG_DATA_HOME` or
  `~/.local/share` on Linux. It names the folder and does not make it: `std.sys.Fs.make_dir_all` does. With no home folder,
  and on any other system, it is empty.

It knows an application by its shape, as `marrow` packs it: a program in `Contents/MacOS`, or in a folder of its own name in
`lib`. A helper beside the program finds the same `Resources`.

## Secrets

The system's own store keeps them: the login keychain on a Mac, never synchronised to other devices, and the desktop's keyring
on Linux. It protects a secret from other people who use the computer, from someone who takes the disk or a backup, and from
a file left where it should not be. On a Mac another program that asks for it has to be allowed by the person first. It does
not protect it from a program that runs as the person on Linux, where any may ask the keyring for anything once it is open;
nor, on either, from one that reads your app's memory or its screen, nor from the person. The name an item is under is not secret.
`native` puts the text in no log, error or argument of a program, and where there is no store it keeps nothing.

On Linux there are two ways to more:

- `Store.Own` keeps a secret in a keyring of your app's own, whose password the person types each time it is used. Another
  program cannot read it but in the instant your app does, or by having the person type the password for it: the dialog does not
  say who asks. One that is ticked to open by itself protects no more than the shared one.
- In Flatpak and Snap nothing has to be chosen: each secret is a file of your app's, sealed with a key the Secret portal gives
  to that app alone. No other app in a sandbox gets either. A program outside one can still get both.

KWallet can also ask which app may open a wallet, but believes whatever name a program gives, so it is not used.

## Limits

- What the system lacks is said once, as `Event.Unavailable`, and the app goes on. On Linux that is the menu bar and `popup`.
- On Linux files and pictures on the clipboard, and files let go over a window, go through X11 as the next line has it. What an app
  copied goes with the app when it ends, unless the desktop keeps the clipboard. A picture is taken as PNG alone.
- On Linux a window is moved, minimised, zoomed, kept on top, marked and read through X11, which `open` chooses where it is needed
  and there: under Wayland that is XWayland. With Wayland alone these are `Unavailable`, since `ui` 0.0.30 asks none of them of the
  desktop. Full screen and closing are `ui`'s there, `cmds.fullscreen` and `cmds.quit`.
- On Linux a notification with `after_s` comes only while the app runs.
- On a Mac notifications, links, files that open the app and starting at login need the packaged app.
- Its tests stand in for the system, and on Linux for the desktop. How a menu, a panel or a notification looks is for your eye.
- Windows is early. There the menu bar is `Unavailable`: use the components. A notification needs the installed app. A secret is at most 2560 bytes, in
  the Credential Manager, where any program of the person's can read it. A title bar of the app's own is there with Windows' own three buttons.
- Not made, and not planned: the Touch Bar, screen capture, crash reports, printing, Bluetooth, media keys, a spell checker,
  control of other people's pages, and web pages inside a window, which could not be the same on Linux.

## What it would take from Blood

On a Mac it calls AppKit through C declarations of its own. It would stop doing so with these:

- `objc`: a class with methods, and a block, made in Blood. `objc` calls but cannot be called.
- `ui.app`: a file dropped on a window, as a message, on both systems.
- `ui`: files and a picture on the clipboard beside its text.
- `ui.app.Runner.window_handle` on Linux, with which kind of window it is, and there to drag, minimise, zoom and read a window: it
  would take the place of `x11.blood`, and work under Wayland.
