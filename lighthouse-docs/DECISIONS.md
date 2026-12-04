# Decisions, and what is still open

## Why this exists

The first Lighthouse was a small Python program (Python standard library only, no build step). It was simple, but it
blocked and failed too often for daily use. Paperclip is much more mature and was already liked, but too complicated.
So: use Paperclip as the base, keep the parts that made Lighthouse feel right (plain-English agents), and add a
one-line install. The old code is kept in the repository `lighthouse-old`.

## Decisions

| Decision | Why |
| --- | --- |
| Fork Paperclip, do not rewrite | About 1.8 million lines of TypeScript and a large database layer; reliability matters more than a small codebase |
| Keep internal names (`paperclip`, `paperclipai`) | Renaming 265+ UI files and packages would make every upstream update a painful merge, and would break tests that check the text |
| Rename only what is visible (tab title, app name, README) | Cheap, and keeps merges easy |
| Drop the old Dungeon Keeper vault | Paperclip has its own secrets handling, judged better |
| Keep the plain-English agent rules | The one Lighthouse idea worth carrying over. Kept as small edits to two small files |
| Rename the repos on GitHub instead of copying files | Nothing is deleted, the new repo is clean, and it stays linked to upstream. Old: `lighthouse-old`; new: `Lighthouse` |
| Install Node into `~/.local` ourselves | Paperclip's installer refuses to install Node through `curl \| bash`; no admin rights needed this way |
| Run everything in `main()` and give programs `</dev/null` | Through `curl \| bash` a program that reads its input swallows the rest of the script |
| Download the rustup script to a file, then run it | `curl ... \| sh -s -- ... </dev/null` gives `sh` an empty script (the redirect replaces the pipe) |
| `umask 022` | Ubuntu's 0002 makes npm unpack executables as 775; Paperclip's Copilot postinstall rejects those |
| Home folder needs 15 GB, `/tmp` only 2 GB | The build is staged under `~/.paperclip`; `/tmp` holds small downloads and is often a small disk |
| An install record and an uninstaller that removes only recorded items | So uninstall is complete without touching things that were already on the machine |
| apt removal is simulated first | `apt-get remove` can also remove packages that depend on the removed ones |
| Memory: only a warning below 2 GB | An earlier version blocked below 14 GB. That number did not come from Paperclip's documentation (which says 1 vCPU and 2 GB to get started) and was never measured here, so it was removed |
| GitHub installs drop the pack-time scripts from the staged server package | The published CLI runs a plain `npm pack` on a temporary copy; the server's `prepack` script then looks for `../scripts/prepare-server-ui-dist.sh`, which is not there (exit 127). Paperclip's own release script avoids this with `--ignore-scripts` |
| GitHub installs build the UI and copy the skills themselves | `paperclipai install --repo` skips `scripts/release.sh`, so `server/ui-dist` and the skills folders were never created and packing failed with ENOENT. `build-npm.sh` now copies the skills and `prepare-bundled-package.mjs` builds `ui-dist` when it is missing |
| GitHub installs look up each workspace package's real version | `materializePublishManifest` turned every `workspace:*` dependency into the server's own version (0.3.1), but `plugin-sdk` is 1.0.0, so npm failed with `notarget`. `release.sh` hides this by setting one version first; GitHub installs skip it |
| Installer asks about network access and the domain name | Paperclip rejects host names it does not know ("This hostname is not allowed"), so the installer allows this machine's IPs and names and the domain, then prints the full address |
| Remove upstream docs and screenshots | Smaller, clearer fork. Files that code or tests read were kept. Upstream docs stay online |
| Not exposing port 3100 to the internet | The login is the only protection and agents can run commands. Tailscale or a protected reverse proxy instead (see ACCESS.md) |
| Name suggestions come from a built-in list, not from an AI | Works offline and needs no key, and the wizard runs before any model is connected. The cost: only worlds and titles in the list are understood. Worlds are multi-select so a user can mix them |
| The updater is the installer in `--update` mode | One set of prerequisite checks to maintain. The actual update is Paperclip's own `paperclipai update`, which backs up, restarts and rolls back by itself |
| No API keys; Claude Code and Codex sign in through the browser | Standing requirement: subscriptions only |

## Open questions

- Name suggestions: should unknown titles in "Other" be answered by an AI once a model is connected? Not built.
- Has a clean uninstall + fresh install been run with the latest scripts? Not yet.
- Tailscale choice in the installer, and wildcard host names (`192.168.*`)? Offered, not built.
- Does Codex run commands on the target machine? Unknown (the old Lighthouse could not).
- Add the plain-English rules to the team-catalog CEO template too?
- A Lighthouse logo to replace the paperclip images.
- Rename the in-app text ("Unable to load Paperclip" and so on)? It would need the upstream tests changed too.
- How much memory does building from GitHub really need? Not measured.
- Only installs made with the current script have an install record; older installs need manual clean-up of
  packages, linger and caches.
- Check for update / maintenance mode is built on the existing task drain, not a second gate. Not yet tried on a real
  machine: the systemd-run path and the restart-and-reconnect flow.
- Running tasks are counted by this server process only. A task left over from an earlier process is not counted.

- 2026-12-04: the visible-text rebrand (Paperclip -> Lighthouse) was reverted. A plain text rename also changes text that other code matches word for word (it already broke the runner capability contract), and an update with it failed service validation. The product keeps the Paperclip name in the app. "Lighthouse" remains the name of this fork, its installer and these docs.
