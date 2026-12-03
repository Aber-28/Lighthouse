# Lighthouse documentation

Lighthouse is a personal fork of [Paperclip](https://github.com/paperclipai/paperclip) (MIT licence).
These pages cover only what is different from Paperclip. For everything else, use Paperclip's own docs.

| Page | What is in it |
| --- | --- |
| [INSTALL.md](INSTALL.md) | The one-line install: what it needs, what each step does, options, where files go |
| [UNINSTALL.md](UNINSTALL.md) | The one-line uninstall: what it removes, what it keeps, how it stays safe |
| [TROUBLESHOOTING.md](TROUBLESHOOTING.md) | Problems we actually hit, with the cause and the fix |
| [CUSTOMIZATIONS.md](CUSTOMIZATIONS.md) | Every file changed from upstream, and how to pull in Paperclip updates |
| [DECISIONS.md](DECISIONS.md) | Why things were done this way, and what is still open |

## Status (as of 2026-12-03)

Be honest about what has and has not been proven:

- **Tested here (in a test workspace, with fake downloads and fake system tools):** option handling, package-name
  mapping, Rust version detection, the install record, every uninstaller path.
- **Not yet confirmed on a real machine:** a full install from start to finish. Steps 1 and 2 of the first version
  (Node, Claude Code, Codex) were seen working on a real machine; the long step (build) had not finished yet.
- **Not yet checked:** that Codex can run commands on the target machine (it could not in the old Python
  Lighthouse; the cause was never found).

Update this section when that changes.
