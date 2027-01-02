---
title: Release it
line: At the end people can download the app and open it with no warning. You release from your computer or from your CI.
section: Ship
order: 11
step: yes
---

You build the app, and MarrowKit Release does the rest. It never runs your code. It is free to begin: [prices](https://release.marrowkit.com/pricing).

{{way}}

{{open release}}

## From your computer

In your app's folder:

```sh typed=once
marrow release
```

The first time it asks for what is missing: it signs you in, adds the app, and asks for what the app is signed with. For a Mac that is a Developer ID certificate from Apple, and its page says where to get one; for Linux and Windows no certificate is needed. What you have to confirm opens in the browser, and the command goes on by itself.

Then it builds the app, has it signed, and puts the signed files into `dist`. Nobody else has it yet: it ends with the address of the app's page, where you press Release. The next version is the same command: raise `version` in `package.blood` first.

## From your CI

Have `marrow` write the file your CI reads. For GitHub Actions, or for GitLab:

```sh typed=once
marrow ci
marrow ci gitlab
```

For another CI the app's page at MarrowKit Release has the file, ready to copy. Then:

1. On that page make a token, and put it in your CI as a secret named `MARROW_TOKEN`.
2. Commit the file and start the run. The signed build comes to the app's page.
3. Press Release there.

## Release to a few first

{{share}}

## What you get

- **A signed app.** It is signed as yours and checked by Apple, so it opens on other people's Macs.
- **One link for your site.** `https://dl.marrowkit.com/d/<app>/latest` gives each visitor the file for their system, or a page to choose. Exact links stay beside it: `…/latest/mac-arm64/dmg`, and so on.
- **Updates.** Installed copies fetch the next version from the same place: [the next page](/start/updates).
- **Your certificate stays safe.** It is kept encrypted and never shown again. What it may sign, you confirm with a passkey, such as Touch ID.

## What works today

| For | Today |
|---|---|
| Macs with Apple silicon, macOS {{figure macos}} or newer | Yes |
| Linux | Yes |
| Windows | Yes |
| Intel Macs | Not yet |
| Programs without a window | Not yet |

The app has to be written in Blood. It may be made without MarrowKit's components.

Want no service of ours? [Sign it yourself](/guides/release), and give it out [with GitHub](/guides/github) or from your own site.
