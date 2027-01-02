# The packages

What each gives and stands on, how an app takes them, and what is known to be missing.

## In an app that exists

In its folder, with nothing to set up first:

```text
marrow add button dialog    # any Blood app with a window
marrow new .                # to build and release it too
```

What that comes to in `package.blood`, for who writes it by hand:

```blood
Package {
    name: "myapp"
    entry: "myapp.main"
    toolchain: "0.0.30"
    deps: [
        Dep { name: "router", source: .Git { url: "https://github.com/wannabespace/marrowkit.git", branch: "main", path: "router" } }
        Dep { name: "async", source: .Git { url: "https://github.com/wannabespace/marrowkit.git", branch: "main", path: "async" }, caps: [.Process, .Net, .Scheduler] }
        Dep { name: "form", source: .Git { url: "https://github.com/wannabespace/marrowkit.git", branch: "main", path: "form" } }
        Dep { name: "hotkeys", source: .Git { url: "https://github.com/wannabespace/marrowkit.git", branch: "main", path: "hotkeys" }, allow_ffi: true, allow_callbacks: ["hotkeys_named"] }
        Dep { name: "prim", source: .Git { url: "https://github.com/wannabespace/marrowkit.git", branch: "main", path: "prim" }, allow_ffi: true, allow_callbacks: ["prim_look_changed"] }
        Dep { name: "devtools", source: .Git { url: "https://github.com/wannabespace/marrowkit.git", branch: "main", path: "devtools" }, allow_ffi: true }
        Dep { name: "native", source: .Git { url: "https://github.com/wannabespace/marrowkit.git", branch: "main", path: "native" }, caps: [.Fs, .Process, .Env, .Net, .Clock, .Random], allow_ffi: true, allow_callbacks: ["native_told", "native_answered", "native_news", "native_hotkey", "native_win_hub", "native_win_frame", "native_win_drop"] }
        Dep { name: "updater", source: .Git { url: "https://github.com/wannabespace/marrowkit.git", branch: "main", path: "updater" }, caps: [.Fs, .Process, .Env, .Clock, .Random, .Stdio] }
        Dep { name: "marrow", source: .Git { url: "https://github.com/wannabespace/marrowkit.git", branch: "main", path: "marrow" }, caps: [.Fs, .Process, .Env, .Clock, .Random, .Stdio] }
        Dep { name: "ui", source: .Blood, allow_ffi: true, allow_callbacks: ["blood_ui_live_relayout_cb"] }
        Dep { name: "ui.app", source: .Blood, allow_ffi: true }
    ]
    test_deps: [Dep { name: "testing", source: .Git { url: "https://github.com/wannabespace/marrowkit.git", branch: "main", path: "testing" }, allow_ffi: true }]
}
```

Then `blood pkg lock`. Blood lets a program name only what its `deps` list, so each package your code names has its line, and the rest can
go. `caps` is what the app lets a package touch, and `allow_ffi` that it, or what it stands on, calls C.

| To | Do |
|---|---|
| use the components | `marrow add <name>…`; how they are called: [kit/README.md](KIT.md) |
| take another package, or one alone | `blood pkg add`, whole: `marrow add <package>` adds nothing and prints it. By hand, put its folder in `path` and its name in `name`; keep `ui` for `hotkeys`, `prim` and `testing` |
| build and sign the app | `marrow new .`, once: [marrow](MARROW.md#adding-it-to-an-app) |
| build it on GitHub | [docs/GITHUB.md](GITHUB.md) |
| have no window | leave out `hotkeys`, `prim`, `ui` and `ui.app` |
| fetch from a clone | `url: "file:///path/to/marrowkit", rev: "<commit>"`, and `BLOOD_PKG_ALLOW_LOCAL=1` before each `blood` |

## The packages

| Package | What it gives | Depends on |
| --- | --- | --- |
| [router](../router) | typed routes, params, guards, history | `std` |
| [async](../async) | what an app loads: kept, asked again, answered on threads | `std` |
| [form](../form) | when each error of a form shows, and how its submit stands | `std` |
| [hotkeys](../hotkeys) | shortcuts on every keyboard layout, a table of them, the person's own | `ui` |
| [prim](../prim) | behaviour with no look: focus, layers, selection, scrolling, docking | `ui`, `edit`, `hotkeys` |
| [testing](../testing) | tests of a view with no window | `ui`, `prim` |
| [devtools](../devtools) | what a window shows, read while you work on the app | `ui`, `prim` |
| [native](../native) | menus, notifications, secrets, files and the rest an app has of the system | `std` |
| [updater](../updater) | an app that updates itself | `std` |
| [marrow](../marrow) | an app built, signed, notarized and packaged | `std`, `updater`, `binfmt`, `tar` |
| [kit](../kit), copied | the components, in two themes | `ui`, `motion`, `md`, `async`, `prim`, `edit`, `hotkeys`, and native for a context menu |

`edit`, `chrome` and `devtools` are not for picking: they come with the components. Nor is `snap`, which draws MarrowKit's own pictures.

A package names only what its row lists. `router`, `async` and `form` run on a server or in a terminal program as they are.

## Known limits

- **Young.** Blood changes quickly and MarrowKit changes with it: until both reach 1.0, any release may break an API. An app keeps the versions it pins until you update them; [CHANGELOG.md](../CHANGELOG.md) says what to edit.
- **What has been used for real.** One application runs on `edit`, `prim`, part of the kit and one-entry `router.History`, and
  is released and updated with `marrow` and `updater`. Route patterns, guards, `async`, `form`, `hotkeys`, `snap` and the
  kit's newer components have been used by tests and the examples only.
- **Looks are not tested.** Tests open no window: how a component looks on a screen is for your eye.
- **`hotkeys`, `prim`, `testing`, `snap` and `devtools` read parts of `ui` that it does not promise.** An upgrade of Blood can break them; each package's document says
  what is read.
- **The kit's `run` owns the window's loop.** An app with a loop of its own connects `prim` by hand: a value, a call in `draw`, one
  after each frame, one in `updater`. [How](PRIM.md).
- **Package names are short.** An app cannot also depend on another package called `router`, `async`, `form`, `edit`, `hotkeys`, `prim`,
  `testing`, `snap`, `devtools`, `native`, `updater` or `marrow`.
- **`snap`'s frame is a picture**: nothing on it presses. [What it cannot show](SNAP.md).
