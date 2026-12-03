# Lighthouse documentation

Lighthouse is a personal fork of [Paperclip](https://github.com/paperclipai/paperclip) (MIT licence).
These pages cover only what is different from Paperclip. Paperclip's own manual, plans and screenshots were removed from
this fork; they stay at <https://github.com/paperclipai/paperclip> and <https://docs.paperclip.ing>.

| Page | What is in it |
| --- | --- |
| [INSTALL.md](INSTALL.md) | The one-line install: what it needs, what each step does, options, where files go |
| [UPDATE.md](UPDATE.md) | The one-line update, the in-app **Check for update** and maintenance mode, by-hand commands, how it fails safely |
| [UNINSTALL.md](UNINSTALL.md) | The one-line uninstall: what it removes, what it keeps, how it stays safe |
| [ACCESS.md](ACCESS.md) | Opening it from other computers: network, domain name, allowed host names, and from anywhere |
| [TROUBLESHOOTING.md](TROUBLESHOOTING.md) | Problems we actually hit, with the cause and the fix |
| [REBRAND.md](REBRAND.md) | What says Lighthouse now, what still says Paperclip and why, and how to repeat the rebrand after an upstream merge |
| [CUSTOMIZATIONS.md](CUSTOMIZATIONS.md) | Every file changed from upstream, and how to pull in Paperclip updates |
| [DECISIONS.md](DECISIONS.md) | Why things were done this way, and what is still open |

## The three one-liners

```sh
curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/install-fork.sh   | bash   # install
curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/update-fork.sh    | bash   # update
curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/uninstall-fork.sh | bash   # uninstall
```

## Status (as of 2026-12-03)

Be honest about what has and has not been proven:

- **Tested here (in a test workspace, with fake downloads and fake system tools):** option handling, package-name
  mapping, Rust version detection, the install record, every uninstaller path.
- **Confirmed on a real machine:** the install runs through and Lighthouse opens in the browser (reported by Malcolm on
  2026-12-03), including with a domain name behind a reverse proxy.
- **Not yet re-tested on a clean machine:** the latest installer (network question, domain name) and a full
  uninstall followed by a fresh install.
- **Not yet checked:** that Codex can run commands on the target machine (it could not in the old Python
  Lighthouse; the cause was never found).

Update this section when that changes.
