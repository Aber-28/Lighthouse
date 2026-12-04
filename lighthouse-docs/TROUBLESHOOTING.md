# Troubleshooting

Problems we actually hit while building the installer. Start with `--check`: it names most of them.

| What you see | Cause | Fix |
| --- | --- | --- |
| `curl: (22) ... 404` on the install link | GitHub caches files for about 5 minutes after a change, or the repo was renamed | Wait, or use the commit-pinned link: `https://raw.githubusercontent.com/Aber-28/Lighthouse/<commit>/scripts/install-fork.sh` |
| The output looks like an older version of the script (for example no `claude works:` line after step 3) | You got a cached copy | Use the commit-pinned link |
| `npm warn tar TAR_ENTRY_ERROR ENOSPC: no space left on device` | The disk is full | Run `df -h /`. Free space or enlarge the disk (Proxmox: resize the disk, then grow the file system). Then clear the failed attempt (below) |
| `only N GB free for temporary files` (older script) | The disk check wrongly asked for the full amount on `/tmp` | Fixed: only 2 GB is needed in `/tmp`; the full 15 GB is for your home folder |
| `only N GB free for your home folder` | Not enough room to build | Free space or enlarge the disk. `--min-free-gb 0` skips the check, but the build may then fail halfway |
| `EBADENGINE Unsupported engine ... required: node >=24.11.0 ... current: v22...` | Node is too old | The installer now installs Node 24 into `~/.local` itself. Make sure `~/.local/bin` comes first in `PATH` (open a new shell) |
| `Node.js bootstrap is disabled for piped installs` | Paperclip's own `install.sh` refuses to install Node through `curl \| bash` | Not an issue with our installer: it installs Node itself |
| The script stops silently after "installing Aber-28/Lighthouse" | Through `curl \| bash` the script arrives on the program's input, and a program that reads its input swallowed the rest of it | Fixed: everything runs inside `main()` and programs get `</dev/null` |
| `Copilot executable has unsafe permissions` | On Ubuntu the default umask is 0002, so npm unpacked a binary as 775 and Paperclip's postinstall rejects group-writable executables | Fixed: the installer sets `umask 022`. Clear the failed attempt (below), then run again |
| `npm warn install-scripts ... @anthropic-ai/claude-code (postinstall: node install.cjs)` | npm skipped Claude Code's setup step | Fixed: the installer passes `--allow-scripts=@anthropic-ai/claude-code` |
| `Warning: ... .paperclip already exists (an older Paperclip)` | An earlier Paperclip left data there | It will be reused (old companies and agents come back). To start clean, run the uninstaller first with `--keep-ai-config --keep-node --keep-rust` |
| `Warning: something is already listening on port 3100` | An older Paperclip is still running | Stop it (`paperclipai service stop`, or stop the old process) before installing |
| `cannot reach https://...` in `--check` | Internet, DNS, proxy or firewall | Fix the network access to the named host |
| `no per-user systemd session` | You are in a shell without a systemd user session (for example `su`) | Log in with ssh or a normal console as that user, or use `--no-service` |
| `Warning: only N MB of memory` | Under 2 GB including swap, the figure Paperclip's docs give for getting started | Only a warning. If the build is killed (`Killed`, exit 137), add a swap file |
| `Command failed: npm pack ... workspace-package-N` then `bash: ../scripts/prepare-server-ui-dist.sh: No such file or directory` (exit 127) | Paperclip's published installer runs `npm pack` on a temporary copy of the server package, which runs its `prepack` script there, where the repo's `scripts/` folder does not exist | Fixed in `scripts/prepare-bundled-package.mjs`: for GitHub installs the staged copy no longer carries the pack-time scripts |
| `npm error notarget No matching version found for @paperclipai/plugin-sdk@0.3.1` | Workspace packages have different versions, and the staged server package asked for all of them at its own version | Fixed in `scripts/prepare-bundled-package.mjs` (`readWorkspaceVersions`) |
| `This hostname is not allowed for this Paperclip instance` | Paperclip only answers to host names it knows. The address you typed (an IP or name) is not on its list | Fixed in the installer: it allows this machine's IPs and names and prints the full address. For another name: `paperclipai allowed-hostname <name> && paperclipai service restart` |
| `Command failed: corepack pnpm -r --filter @paperclipai/server... --if-present run build` during an update | The server build failed; the real error is in the lines above it (often a missing or old `cargo`, a full disk, or the build being killed for memory) | Use the one-line update, which re-checks prerequisites first. Otherwise send the lines above the error, plus `df -h ~ /tmp` and `free -m` |
| `Missing tools ... and no admin rights (sudo)` | The installer cannot install packages without `sudo` | Ask an administrator to install the packages it lists, or add `sudo` for your user |

## Clear a failed attempt

```sh
npm cache clean --force
rm -rf ~/.paperclip/cli          # the half-built install only; keeps your data
```

Then run the installer again. For a complete reset use the uninstaller (see [UNINSTALL.md](UNINSTALL.md)).

## Still unexplained

- **Codex could not run commands** on the machine the old Python Lighthouse ran on ("workspace tool failed to start").
  The cause was never found. If it happens here too, send the exact error shown in the agent's run.
