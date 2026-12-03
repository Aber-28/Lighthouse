# Update Lighthouse

One command, as your normal user:

```sh
curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/update-fork.sh | bash
```

Right after a change, use the commit-pinned link (GitHub caches `master` for about 5 minutes):
`https://raw.githubusercontent.com/Aber-28/Lighthouse/<commit>/scripts/update-fork.sh`.

No questions are asked. Your data, settings, sign-ins and allowed host names are kept.

## What it does

1. Downloads the current installer and runs it in `--update` mode (the cache is bypassed, so you always get the newest one).
2. **Re-checks every prerequisite** and installs what is missing: tools, C toolchain, cmake, disk space, Node 24, Rust,
   Claude Code and Codex. (A new version may need something the old one did not. A missing `cargo` in the shell was a
   likely reason for a failed build.)
3. Runs `paperclipai update --check`:
   - **Up to date:** says so and stops.
   - **Newer commit:** runs `paperclipai update --yes`, which backs up the database, builds the new commit, restarts
     the service, checks that it starts, and **goes back to the old version by itself** if it does not.
   - **Install not tracked by `update`:** reinstalls from `Aber-28/Lighthouse` (`master`) and restarts the service.
4. Prints the service status.

## Options

Passed to the installer: `--repo owner/name`, `--ref name`, `--no-ai-apps`, `--no-service`, `--min-free-gb N`.
Example: `curl ... | bash -s -- --no-ai-apps`.

## From inside Lighthouse (Check for update)

Open the account menu (bottom left, your name) and click **Check for update**. Only an instance admin sees it.

1. Lighthouse asks GitHub whether your installed commit is behind the update branch (`Aber-28/Lighthouse`, branch `master`).
2. If there is one, you see the version change and the **change list** (the commit titles, newest first).
3. It asks: **go into maintenance mode and update now?**
   - **No** closes the box. Nothing changes.
   - **Yes** switches maintenance mode on (no new task starts, scheduled runs pause) and waits until every running task has
     finished. You can press **Cancel update**; maintenance mode then stays on until you switch it off.
4. When nothing is running, Lighthouse runs the same update as the command line (database backup, build, switch, restart,
   automatic rollback if the new version does not start). The page shows "Updating" and reconnects by itself.
5. When Lighthouse is back, the **change log** appears. **OK** then asks **Leave maintenance mode?** Yes switches it off, No keeps it on.
   While maintenance mode is on a small notice shows at the bottom of every page, with a **Switch off** link.

Details worth knowing:

- Maintenance mode is saved in `~/.paperclip/maintenance.json` and survives the restart. A server that starts while it is on stays closed to new tasks.
- It uses the server's existing task drain (the same switch the cloud tooling uses), so it blocks heartbeats, routines and new runs alike.
- "Download" is the update information and change list. The code itself is downloaded and built by the update step,
  which runs inside maintenance mode.
- If the update fails, or ends without restarting the service, the box says so and shows the end of the log
  (`~/.paperclip/logs/lighthouse-update.log`). The old version keeps running.
- It only works for installs made by the one-line installer (it needs the install record). Other installs get a message saying to re-run the installer.
- Status and controls are also available as an API for admins: `GET /api/instance/maintenance`, `POST .../check`,
  `.../start-update`, `.../cancel`, `.../acknowledge`, `.../mode` (`{"on": true|false}`).

## By hand

```sh
paperclipai update --check     # is there a newer version?
paperclipai update --yes       # update (database backup first)
paperclipai update --rollback  # back to the previous version
```

Never run `paperclipai update --latest`: it switches to Paperclip's own releases and drops the Lighthouse changes.

## If it fails

The old version keeps running. Send the lines above the error, and the output of `df -h ~ /tmp`, `free -m` and
`paperclipai service status`. See [TROUBLESHOOTING.md](TROUBLESHOOTING.md).
