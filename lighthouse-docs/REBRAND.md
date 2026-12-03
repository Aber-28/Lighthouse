# The rebrand: what says Lighthouse, and what still says Paperclip

**Rule:** people see Lighthouse. Code, settings and outside names stay as they are, so the installer, the updater and
upstream merges keep working.

## Now says Lighthouse

- All screens, buttons, messages, tooltips and page titles in the web app.
- Messages from the server and the `paperclipai` command (what it prints).
- Instructions that agents receive (onboarding, the skills text, team templates).
- The setup wizard, the browser tab, the app name, the README and these docs.
- Names shown for the app inside the product: activity "actor" names, git author name for restore points,
  skill source labels, the tool label for Lighthouse operations.

## Still says Paperclip, on purpose

| What | Why |
| --- | --- |
| Package names (`@paperclipai/*`), the `paperclipai` command, the npm package | Paperclip's published command builds and installs us by these names |
| Settings and folders: `PAPERCLIP_*`, `~/.paperclip`, `paperclip_runner`, the `paperclip` skill key, `paperclip_*` tool names | Code names. Renaming breaks the installer, updater, existing data and agents |
| `Paperclip Cloud`, `Paperclip Labs`, `Paperclip, Inc.`, the **Paperclip for GitHub** app | Real outside services and a registered GitHub app with that name |
| OpenRouter titles, user agents, 1Password integration name, plugin manifest authors | Names registered with, or sent to, other services |
| The licence (`LICENSE`) | MIT requires the notice |
| The `paperclip-runner` package (Rust and TypeScript) and code comments | Internal; not shown to people |
| **Logo and icons** (the paperclip images, favicons, `PaperclipLockup`) | Not done: needs a new logo. The attachment button icon is a real paperclip and should stay |

## How it was done, and how to repeat it

`scripts/lighthouse-rebrand.py` changes only the whole word "Paperclip" in text, skips code names and comments, and puts the
paperclip attachment icon back. After merging upstream:

```sh
python3 scripts/lighthouse-rebrand.py            # preview
python3 scripts/lighthouse-rebrand.py --apply
cd ui && pnpm exec tsc --noEmit -p . && pnpm exec vitest run
```

Fix what the tests report. In this first pass the tests found: a lucide icon renamed by mistake (restored), a tool
label that comes from the tool namespace (now mapped), and the external "Paperclip for GitHub" app name (restored).

## Checked, and not checked

- Web app: type-check clean; test suite run (see the commit message for the final numbers).
- Not run here: the server tests (they need a database) and the Rust runner tests. Messages in the server were changed
  together with the tests that check them, but a mismatch is possible. If a server test fails on a word, the fix is
  to make the test and the message say the same thing.
