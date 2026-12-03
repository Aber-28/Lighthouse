# What is different from Paperclip

Lighthouse is a fork of [paperclipai/paperclip](https://github.com/paperclipai/paperclip) (MIT). The fork point is
upstream commit `0208bbfb`. Compared with it, exactly these files differ:

| File | Change |
| --- | --- |
| `server/src/onboarding-assets/default/AGENTS.md` | Added the plain-English and "ask, don't give up" rules. The first line is unchanged (upstream tests look for it) |
| `server/src/onboarding-assets/ceo/AGENTS.md` | The same rules, for the CEO agent |
| `ui/index.html` | Browser tab title and the app-name meta tag say "Lighthouse" |
| `ui/public/site.webmanifest` | App name and short name say "Lighthouse" |
| `README.md` | Replaced by a short Lighthouse README (Paperclip's long README and its images were removed) |
| `scripts/build-npm.sh`, `scripts/prepare-bundled-package.mjs` | GitHub-install fixes: copy skills, build the UI, drop pack-time scripts, use each workspace package's real version |
| `ui/src/lib/agent-name-suggestions.ts` (+ test), `ui/src/components/onboarding/AgentNameSuggester.tsx`, `ui/src/components/OnboardingWizard.tsx`, `ui/src/components/new-agent/AgentBasicsDialog.tsx` | New: name ideas in the setup wizard and in the **New agent** dialog (a few added lines in each) |
| `package.json` | Removed the `docs:dev` script (its `docs/` site is gone) |
| `scripts/install-fork.sh` | New: the one-line installer |
| `scripts/uninstall-fork.sh` | New: the one-line uninstaller |
| `scripts/update-fork.sh` | New: the one-line updater (runs `install-fork.sh --update`) |
| `lighthouse-docs/` | New: these pages |

**Removed from upstream:** the manual (`docs/`), the design and plan notes (`doc/`), all PR screenshots
(`screenshots/`, `docs/pr-screenshots`, `doc/screenshots`, `doc/assets`), `ROADMAP.md`, `CONTRIBUTING.md` and
`adapter-plugin.md`. Kept because code or tests read them: `doc/connections/*.json`,
`doc/plans/2026-11-02-sleep-blocker-inventory.md`, `doc/benchmarks/`, `docs/api/issues.md`. App images under
`ui/public` are part of the app and stay. When merging upstream, expect conflicts on the removed files; keep them removed.

**Rebrand (visible text only):** about 1,100 files changed. Every visible "Paperclip" in screens, messages, agent
instructions, skills, the CLI and the docs now says "Lighthouse". `scripts/lighthouse-rebrand.py` does it and can be run again
after an upstream merge. See [REBRAND.md](REBRAND.md).

Otherwise nothing else was changed. Package names, the `paperclipai` command, the database and the in-app text are all
still Paperclip's. That is on purpose (see [DECISIONS.md](DECISIONS.md)).

## The plain-English rules

Added to the instructions every new agent starts with:

- Plain, simple English; short sentences; the answer first, then details.
- Easy to read: short paragraphs, bullets for lists, bold for the one thing that matters.
- No unexplained jargon; say what was done, found and what happens next.
- If something failed, say what and what was tried, briefly. Do not hide it or guess.
- **Ask, don't give up:** look in the task, docs, vault and files first. If something cannot be found, ask for exactly
  that, with numbered questions and an example answer. Never ask for a screenshot of something a command could get.
  Say "done" only when it is done and checked.

**Known gaps:**

- It only applies to agents created after the change. Agents hired before keep their old instructions until
  you paste the new text into them.
- Paperclip also keeps a copy of the CEO template at
  `packages/teams-catalog/catalog/bundled/company-defaults/core-exec-team/agents/ceo/AGENTS.md`. It was **not**
  changed, so a CEO hired from that team template does not get the rules yet.

## Pulling in Paperclip updates

```sh
git remote add upstream https://github.com/paperclipai/paperclip.git   # once
git fetch upstream
git merge upstream/master
```

Our changes are few and mostly in new files, so conflicts should be rare. The likeliest places are `README.md`,
`ui/index.html`, `ui/public/site.webmanifest` and the two `AGENTS.md` files. After a merge, run Paperclip's own
tests, and re-check that `server/src/onboarding-assets/*/AGENTS.md` still begins with the line the tests expect.

Paperclip's installer also has a pinned Rust version (`packages/paperclip-runner/rust-toolchain.toml`) and a minimum
Node (24.11). `install-fork.sh` carries copies of those numbers (`RUST_MIN`, the Node check). If upstream raises them,
update the script.

## Licence

Paperclip is © Paperclip Labs, Inc. under the MIT licence (`LICENSE`). Keep that notice if you share this fork.
Do not publish it under the Paperclip name or logo. The logo files are still Paperclip's.

## Name suggestions (setup wizard and New agent)

The same **Need a name?** row appears in two places: the setup wizard, and the **New agent** dialog in the main app (under
"Agent name"). In the wizard the first agent is the CEO. In the New agent dialog, the first agent of a company also gets CEO-style names;
for later agents no role is chosen yet, so names of any role are offered. Under the name field, a **Need a name?** row shows 22 worlds
you can tick, **several at once**, plus **Other**. Click a name to fill the field; the shuffle button shows others.

- **Worlds:** Marvel, DC, Disney, Pixar, Star Wars, Star Trek, The Lord of the Rings, Harry Potter, Game of Thrones,
  Greek gods, Norse gods, Egyptian gods, Studio Ghibli, The Matrix, The Godfather, Back to the Future, One Piece, Naruto,
  Dragon Ball, Fullmetal Alchemist, Death Note, Attack on Titan.
- **Several worlds:** names take turns between the ticked worlds, so one world does not fill the list.
- **Other:** type titles separated by commas, for example `Sherlock Holmes, Star Trek`. A title we have names for is added to the
  ticked worlds. A title we do not have is reported ("We do not have names for ...") and you type a name yourself.
- **Role:** names that fit the agent's role come first (the first agent counts as CEO). The same list gives engineers,
  security, designers and so on, so it can serve later agents.
- Built in, no network and no API key. To add a world or character, edit `ui/src/lib/agent-name-suggestions.ts`
  (its test checks that every world has CEO names).
- Both screens use one component (`AgentNameSuggester`), so a change to the list or the buttons applies to both.

## Check for update and maintenance mode

- **Menu item:** account menu -> **Check for update** (admins only), in both menu files (`SidebarAccountMenu.tsx` and `.production.tsx`).
- **UI:** `ui/src/components/MaintenanceUpdate.tsx` (dialogs and the maintenance notice, mounted once in both layouts),
  `ui/src/lib/maintenance-view.ts` (which box to show), `ui/src/api/maintenance.ts`.
- **Server:** `server/src/services/maintenance-mode-core.ts` (pure rules: state, change list, what to believe after a restart),
  `maintenance-mode.ts` (state file, GitHub check, starting the update), `server/src/routes/maintenance.ts`.
- **Maintenance mode = the existing task drain** (`services/task-admission.ts`), re-applied at boot from `~/.paperclip/maintenance.json`.
- The update runs `paperclipai update --yes` through the installed command, in a separate systemd unit when `systemd-run` is
  available (so the restart cannot kill it), and records its exit code so a failed update is reported instead of waiting forever.

