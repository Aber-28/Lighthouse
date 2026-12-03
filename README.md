# Lighthouse

**Lighthouse** is Malcolm's own version of [Paperclip](https://github.com/paperclipai/paperclip), the open-source (MIT) control plane for AI-agent companies. It keeps Paperclip's engine and adds:

- **Plain-English agents.** Every new agent writes short, simple, easy-to-read English, and asks clear questions instead of giving up.
- **One-line install and uninstall** for a home server, with Claude Code and Codex sign-in (no API keys):

```sh
curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/install-fork.sh | bash
curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/update-fork.sh | bash      # update
curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/uninstall-fork.sh | bash   # remove
```

**Documentation (everything is in this repository):** [install](lighthouse-docs/INSTALL.md) · [update](lighthouse-docs/UPDATE.md) · [uninstall](lighthouse-docs/UNINSTALL.md) · [troubleshooting](lighthouse-docs/TROUBLESHOOTING.md) · [what is different from Paperclip](lighthouse-docs/CUSTOMIZATIONS.md) · [decisions and open questions](lighthouse-docs/DECISIONS.md)

Inside, the code, packages and commands are still called `paperclip` / `paperclipai`, so that updates from upstream stay easy to merge. Paperclip is © Paperclip Labs, Inc., used under the MIT licence (see `LICENSE`). Everything below is Paperclip's own README.

## What you get

- Everything Paperclip does (companies, agents, tasks, approvals, budgets), unchanged.
- Plain-English agents.
- An installer that checks and installs every prerequisite, asks who will open it (this computer or the network),
  asks for your domain name, allows the right host names and prints the full address.
- An uninstaller that removes everything the installer added, including the Claude Code and Codex settings.

## Upstream documentation

The original Paperclip manual, plans and screenshots were removed from this fork to keep it small and clear.
They stay available at <https://github.com/paperclipai/paperclip> and <https://docs.paperclip.ing>.

## Licence

MIT. Paperclip is © Paperclip Labs, Inc. The licence notice is in [LICENSE](LICENSE).
