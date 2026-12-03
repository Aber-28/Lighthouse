# Uninstall Lighthouse

```sh
curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/uninstall-fork.sh | bash
```

To update instead of removing, see [UPDATE.md](UPDATE.md):
`curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/update-fork.sh | bash`

Look first, change nothing:

```sh
curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/uninstall-fork.sh | bash -s -- --dry-run
```

It asks you to type `yes` before it removes anything, and asks again before step 5. Use `--yes` to skip the
questions (needed when there is no keyboard).

**Warning:** step 5 signs Claude Code and Codex out for every tool on the machine, not only Lighthouse.
Use `--keep-ai-config` to keep your sign-ins.

## What it removes, in order

1. The background service (stops, disables, removes the unit file).
2. The `paperclipai` command and the PATH lines it added to `~/.bashrc` and `~/.zshrc`.
3. All Paperclip data in `~/.paperclip`: database, companies, agents, logs, keys.
4. The Claude Code and Codex apps in `~/.local`.
5. The Claude Code and Codex settings and sign-ins: `~/.claude`, `~/.claude.json`, `~/.codex`.
6. The Node.js and the Rust (rustup) that the installer added. A Node or Rust you installed yourself is left alone.
7. Everything else recorded in `~/.local/share/lighthouse-install/installed`:
   - the system packages the installer added (compilers, cmake, pkg-config, git and so on),
   - "linger",
   - download caches that did not exist before the install (`~/.npm`, pnpm and corepack caches, the Cargo registry).

Only things the installer added are removed. It never deletes outside your home folder, and never your home folder itself.

## System packages: how it stays safe

- It needs admin rights. Without `sudo` it prints the exact command for you to run.
- **apt:** it first asks apt what it would remove (`apt-get -s remove`). If that is more than the recorded packages,
  it refuses and prints the command. Otherwise it removes only those packages.
- **Other package managers (dnf, yum, zypper, pacman):** it does not remove anything itself; it lists the packages
  and tells you to use your package manager.
- Removing `build-essential` leaves `gcc`, `g++` and `make` behind. `sudo apt-get autoremove` removes them (read its
  list first, it looks at your whole system), or pass `--autoremove`.
- Certificates are never recorded or removed.

## Options

| Option | Meaning |
| --- | --- |
| `--yes` | Do not ask |
| `--dry-run` | Show what would be removed; change nothing |
| `--keep-data` | Keep `~/.paperclip` |
| `--keep-ai-apps` | Keep the Claude Code and Codex apps |
| `--keep-ai-config` | Keep Claude Code and Codex settings and sign-ins |
| `--keep-node` | Keep the Node the installer added |
| `--keep-rust` | Keep the Rust the installer added |
| `--keep-packages` | Keep the system packages the installer added |
| `--autoremove` | After removing packages on apt, also run `apt-get autoremove` |

## Installs made before the record existed

The install record is written by the current installer. If you installed with an earlier version of the script,
there is no record: steps 1 to 6 work as normal, and step 7 says "No install record found" and leaves system
packages, linger and caches alone. Remove those by hand if you want them gone.
