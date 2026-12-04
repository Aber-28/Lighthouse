# Install Lighthouse

One command, run as your normal user (not root):

```sh
curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/install-fork.sh | bash
```

GitHub caches `master` for about 5 minutes. Straight after a change, use a commit-pinned link instead:
`https://raw.githubusercontent.com/Aber-28/Lighthouse/<commit>/scripts/install-fork.sh`.

To see what is missing without installing anything:

```sh
curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/install-fork.sh | bash -s -- --check
```

It is safe to run again. It skips what is already there.

## What it needs

| Need | Detail |
| --- | --- |
| System | Linux or WSL2 with glibc (Debian, Ubuntu and similar). Not Alpine (musl). Not macOS. |
| User | A normal user. `sudo` is only needed to install missing system packages and to turn on "linger". |
| Disk | At least 15 GB free in your home folder, and 2 GB in `/tmp`. These are our own estimates; Paperclip's docs give no disk figure. The build is staged under `~/.paperclip`. |
| Memory | Paperclip's docs say 1 vCPU and 2 GB of RAM is enough to get started. Building from GitHub may need more (not measured). The installer only warns below 2 GB; if a build is killed, add a swap file. |
| Internet | `github.com`, `codeload.github.com`, `api.github.com`, `registry.npmjs.org`, and (only when missing) `nodejs.org`, `sh.rustup.rs`, `static.rust-lang.org`. |
| Service | systemd with a per-user session (log in with ssh or a normal console). Skip with `--no-service`. |

## What it does

**Step 0, prerequisites.** Checks everything and installs what is missing:

- Tools: `curl`, `tar`, `gzip`, `sha256sum`, `git`, `python3`, `bash`, certificates.
- A C toolchain and friends, because the Rust runner needs them: `cc`, `c++`, `make`, `cmake`, `pkg-config`.
  Package names: apt `build-essential cmake pkg-config`; dnf/yum `gcc gcc-c++ make cmake pkgconf-pkg-config`;
  zypper `gcc gcc-c++ make cmake pkg-config`; pacman `base-devel cmake`.
- Internet access, disk, memory, systemd, and "linger" (so the service starts after a reboot).
- Warnings (not stops): something already on port 3100, or an old `~/.paperclip` that will be reused.

**Step 1, Node 24.11 or newer.** If Node is missing or too old, it downloads Node 24 from nodejs.org into
`~/.local/lib/nodejs`, checks the SHA-256, and links `node`, `npm` and `npx` into `~/.local/bin`. No admin rights.
(Paperclip's own installer refuses to install Node when run through `curl | bash`, so we do it ourselves.)

**Step 2, Rust.** If `cargo` is missing, or is a plain cargo older than 1.97.1, it installs rustup for your user in
`~/.cargo` and `~/.rustup`. The runner is built with it; rustup fetches the version pinned in
`packages/paperclip-runner/rust-toolchain.toml`.

**Step 3, Claude Code and Codex.** Installs both with npm into `~/.local` if missing, then runs `claude --version`
and `codex --version`. You sign in later in the browser. No API keys.

**Step 4, Lighthouse.** Runs `npx paperclipai@latest install --repo Aber-28/Lighthouse --ref master --yes`, which
downloads this repository and builds it on the machine. This is the long step (several minutes).

**Step 5, first-time setup.** Asks "Will Lighthouse be opened from other computers on your network?" (default yes; skipped when you pass `--bind`). Then runs `paperclipai onboard --yes --bind lan --install-service`: reachable on your home
network, and a background service that starts after a reboot.

## Options

| Option | Meaning | Default |
| --- | --- | --- |
| `--repo owner/name` | GitHub repository to install | `Aber-28/Lighthouse` |
| `--ref name` | Branch, tag or commit | `master` |
| `--bind loopback\|lan\|tailnet` | Who can reach it | `lan` |
| `--no-ai-apps` | Do not install Claude Code and Codex | off |
| `--no-service` | Do not install the background service | off |
| `--fqdn name` | Domain name you open it with (asked if omitted; Enter skips). It is allowed and printed first | none |
| `--check` | Only report what is missing; install nothing | off |
| `--min-free-gb N` | Free space needed in your home folder (`/tmp` needs at most 2). `0` skips the check | `15` |

Each can also be set with an environment variable: `PAPERCLIP_FORK_REPO`, `PAPERCLIP_FORK_REF`,
`PAPERCLIP_FORK_BIND`, `PAPERCLIP_FORK_FQDN`, `PAPERCLIP_FORK_MIN_FREE_GB`, and `PAPERCLIP_FORK_NODE_MIRROR` (for testing).

Pass options through the pipe like this: `curl ... | bash -s -- --no-service --bind loopback`.

## First run

1. Open the address the installer prints at the end, for example `http://192.168.1.50:3100`. If you chose network access, the installer has already allowed this machine's IPs and names. For another name run `paperclipai allowed-hostname <name> && paperclipai service restart`.
2. A new install waits for its first admin. Follow the screen to claim it and set your login.
3. On the setup screen, click the **Claude** or **Codex** tile and sign in through the browser.
4. Hire an agent and give it a small task.

To update later (one line, keeps your data; details in [UPDATE.md](UPDATE.md)):

```sh
curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/update-fork.sh | bash
```

See [ACCESS.md](ACCESS.md) for network access, the domain name and getting in from anywhere.

## Where things go

| Path | What |
| --- | --- |
| `~/.local/bin/` | `paperclipai`, `node`, `npm`, `npx`, `claude`, `codex` |
| `~/.local/lib/nodejs/` | Node, only if the installer added it (has a marker file) |
| `~/.cargo/`, `~/.rustup/` | Rust, only if the installer added it (`~/.cargo/.installed-by-lighthouse`) |
| `~/.paperclip/` | Data, settings and the managed install (`~/.paperclip/cli`) |
| `~/.config/systemd/user/paperclipai*.service` | The background service |
| `~/.claude`, `~/.claude.json`, `~/.codex` | Claude Code and Codex settings and sign-ins |
| `~/.local/share/lighthouse-install/installed` | The install record: what the installer added, for the uninstaller |

## Original Paperclip (official release, no fork)

These three scripts install Paperclip's own published release with its managed installer (`npx paperclipai install`, which keeps an install record, a stable command in `~/.local/bin`, and safe updates with rollback).
Nothing is built from GitHub, so Rust is not needed and the GitHub-install build errors do not apply
(the original repo does not build `server/ui-dist` on a GitHub install, which is why a first attempt from it failed).
The messages say Paperclip, and they use the same install record, so either uninstaller removes what either installer added.

```sh
# install
curl -fsSL "https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/install-paperclip.sh?$(date +%s)" | bash
# update: database backup, newest official release, service restart
curl -fsSL "https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/update-paperclip.sh?$(date +%s)" | bash
# remove everything the installer added
curl -fsSL "https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/uninstall-paperclip.sh?$(date +%s)" | bash
```

You get Paperclip's latest published release, not their newest `master`. Not yet tested on a real machine.
