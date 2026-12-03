#!/usr/bin/env bash
# One-line uninstaller for Lighthouse (the Aber-28/Lighthouse fork of Paperclip). It undoes install-fork.sh.
#
#   curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/uninstall-fork.sh | bash
#
# It removes, in this order:
#   1. the background service (so it no longer starts at boot)
#   2. the Paperclip command and its PATH lines in ~/.bashrc and ~/.zshrc
#   3. all Paperclip data (~/.paperclip): database, companies, agents, logs, keys
#   4. the Claude Code and Codex apps that install-fork.sh put in ~/.local
#   5. the Claude Code and Codex settings and sign-ins (~/.claude, ~/.claude.json, ~/.codex)
#
# WARNING: step 5 signs Claude Code and Codex out for EVERY tool on this machine
# (Lighthouse, scripts, your own terminal), not only Paperclip.
# Node.js and Rust are removed only if install-fork.sh installed them itself; ones you installed are left alone.
#
# Options:
#   --yes               do not ask, just do it (needed when there is no keyboard)
#   --dry-run           show what would be removed and change nothing
#   --keep-data         keep ~/.paperclip (steps 3)
#   --keep-ai-apps      keep the Claude Code and Codex apps (step 4)
#   --keep-ai-config    keep the Claude Code and Codex settings and sign-ins (step 5)
#   --keep-node         keep the Node.js that install-fork.sh installed
#   --keep-rust         keep the Rust (rustup) that install-fork.sh installed
#   -h, --help          show this help
set -uo pipefail

# Everything runs inside main(), which bash reads completely before running it. When this script
# arrives through `curl | bash`, a program that reads its input can no longer swallow the rest of the script.
main() {

YES=0; DRY=0; KEEP_DATA=0; KEEP_APPS=0; KEEP_CONFIG=0; KEEP_NODE=0; KEEP_RUST=0
log()  { printf '[lighthouse] %s\n' "$*"; }
fail() { printf '[lighthouse] error: %s\n' "$*" >&2; exit 1; }

while [ $# -gt 0 ]; do
  case "$1" in
    --yes|-y) YES=1 ;;
    --dry-run) DRY=1 ;;
    --keep-data) KEEP_DATA=1 ;;
    --keep-ai-apps) KEEP_APPS=1 ;;
    --keep-ai-config) KEEP_CONFIG=1 ;;
    --keep-node) KEEP_NODE=1 ;;
    --keep-rust) KEEP_RUST=1 ;;
    -h|--help) sed -n '2,/^set -uo/p' "$0" 2>/dev/null | sed '$d' | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) fail "unknown option: $1 (try --help)" ;;
  esac
  shift
done

[ -n "${HOME:-}" ] && [ "$HOME" != "/" ] || fail "HOME is not set to a safe folder."
export PATH="$HOME/.local/bin:$PATH"
PC_HOME="${PAPERCLIP_HOME:-$HOME/.paperclip}"

# Only ever delete things inside HOME, and never HOME itself.
safe_rm() {
  local p="$1"
  case "$p" in
    "$HOME"/?*) ;;
    *) log "Refusing to remove $p (not inside $HOME)."; return 0 ;;
  esac
  [ -e "$p" ] || [ -L "$p" ] || return 0
  if [ "$DRY" = "1" ]; then log "[dry run] would remove $p"; else rm -rf -- "$p" && log "Removed $p"; fi
}

confirm() {
  [ "$YES" = "1" ] || [ "$DRY" = "1" ] && return 0
  local answer=""
  if [ -r /dev/tty ]; then read -r -p "$1 Type yes to continue: " answer </dev/tty
  else fail "No keyboard to ask on. Run again with --yes if you are sure."; fi
  [ "$answer" = "yes" ]
}

log "This will remove Lighthouse (Paperclip fork) from the account of $(id -un) on this machine."
[ "$DRY" = "1" ] && log "Dry run: nothing will be changed."
confirm "Continue?" || { log "Cancelled. Nothing was removed."; exit 0; }

# 1 + 2. Service, command, PATH lines
if command -v paperclipai >/dev/null 2>&1; then
  log "Step 1 of 5: removing the background service"
  if [ "$DRY" = "1" ]; then log "[dry run] would run: paperclipai service uninstall"
  else paperclipai service uninstall </dev/null || log "The service command failed. Trying by hand."; fi
else
  log "Step 1 of 5: paperclipai command not found, checking for the service by hand"
fi
if command -v systemctl >/dev/null 2>&1; then
  for unit in "$HOME"/.config/systemd/user/paperclipai*.service; do
    [ -e "$unit" ] || continue
    name="$(basename "$unit")"
    if [ "$DRY" = "1" ]; then log "[dry run] would stop and remove $name"
    else systemctl --user disable --now "$name" >/dev/null 2>&1; rm -f -- "$unit"; log "Removed service $name"; fi
  done
  [ "$DRY" = "1" ] || systemctl --user daemon-reload >/dev/null 2>&1
fi
log "Step 2 of 5: removing the Paperclip command"
if command -v paperclipai >/dev/null 2>&1; then
  if [ "$DRY" = "1" ]; then log "[dry run] would run: paperclipai uninstall"
  else paperclipai uninstall </dev/null || log "paperclipai uninstall failed; the files are removed below anyway."; fi
fi
safe_rm "$HOME/.local/bin/paperclipai"
safe_rm "$HOME/.local/bin/pc"
for rc in "$HOME/.bashrc" "$HOME/.zshrc"; do
  [ -f "$rc" ] && grep -q ">>> paperclipai managed PATH >>>" "$rc" || continue
  if [ "$DRY" = "1" ]; then log "[dry run] would clean the PATH lines in $rc"
  else sed -i '/# >>> paperclipai managed PATH >>>/,/# <<< paperclipai managed PATH <<</d' "$rc" && log "Cleaned $rc"; fi
done

# 3. Data
if [ "$KEEP_DATA" = "1" ]; then log "Step 3 of 5: skipped (--keep-data)"
else log "Step 3 of 5: removing all Paperclip data"; safe_rm "$PC_HOME"; fi

# 4. Claude Code and Codex apps (only the copies installed under ~/.local)
if [ "$KEEP_APPS" = "1" ]; then log "Step 4 of 5: skipped (--keep-ai-apps)"
else
  log "Step 4 of 5: removing the Claude Code and Codex apps from ~/.local"
  if [ "$DRY" = "1" ]; then log "[dry run] would run: npm uninstall -g --prefix ~/.local @anthropic-ai/claude-code @openai/codex"
  elif command -v npm >/dev/null 2>&1; then
    npm uninstall -g --prefix "$HOME/.local" @anthropic-ai/claude-code @openai/codex </dev/null >/dev/null 2>&1 \
      && log "Removed the apps" || log "Nothing to remove, or npm could not remove them."
  fi
fi

# 5. Claude Code and Codex settings and sign-ins
if [ "$KEEP_CONFIG" = "1" ]; then log "Step 5 of 5: skipped (--keep-ai-config)"
else
  log "Step 5 of 5: removing Claude Code and Codex settings and sign-ins"
  if [ "$YES" != "1" ] && [ "$DRY" != "1" ]; then
    confirm "This signs Claude Code and Codex out for everything on this machine." \
      || { log "Kept the Claude Code and Codex settings."; KEEP_CONFIG=1; }
  fi
  if [ "$KEEP_CONFIG" != "1" ]; then
    safe_rm "$HOME/.claude"
    safe_rm "$HOME/.claude.json"
    for f in "$HOME"/.claude.json.backup*; do safe_rm "$f"; done
    safe_rm "$HOME/.codex"
  fi
fi

# Node.js, only if our installer put it there
NODE_DIR="$HOME/.local/lib/nodejs"
if [ -f "$NODE_DIR/.installed-by-lighthouse" ] && [ "$KEEP_NODE" != "1" ]; then
  log "Removing the Node.js that the installer added"
  for b in node npm npx; do
    [ -L "$HOME/.local/bin/$b" ] && case "$(readlink "$HOME/.local/bin/$b")" in "$NODE_DIR"/*) safe_rm "$HOME/.local/bin/$b" ;; esac
  done
  safe_rm "$NODE_DIR"
fi

# Rust, only if our installer added it (it did not exist before)
if [ -f "$HOME/.cargo/.installed-by-lighthouse" ] && [ "$KEEP_RUST" != "1" ]; then
  log "Removing the Rust that the installer added"
  safe_rm "$HOME/.cargo"
  safe_rm "$HOME/.rustup"
fi

log "Done. Open a new shell so your PATH is fresh."
}

main "$@"
