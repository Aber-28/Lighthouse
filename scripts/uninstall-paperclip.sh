#!/usr/bin/env bash
# One-line uninstaller for Paperclip (the original Paperclip). It undoes install-paperclip.sh.
#
#   curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/uninstall-paperclip.sh | bash
#
# It removes, in this order:
#   1. the background service (so it no longer starts at boot)
#   2. the Paperclip command and its PATH lines in ~/.bashrc and ~/.zshrc
#   3. all Paperclip data (~/.paperclip): database, companies, agents, logs, keys
#   4. the Claude Code and Codex apps that install-paperclip.sh put in ~/.local
#   5. the Claude Code and Codex settings and sign-ins (~/.claude, ~/.claude.json, ~/.codex)
#   6. the Node.js and the Rust (rustup) that install-paperclip.sh installed itself
#   7. everything else the installer recorded in ~/.local/share/lighthouse-install/installed:
#      the system packages it added (compilers, cmake, git ...), "linger", and fresh download caches
#
# WARNING: step 5 signs Claude Code and Codex out for EVERY tool on this machine
# (Paperclip, scripts, your own terminal), not only Paperclip.
# Only things the installer added are removed. Anything that was already on the machine is left alone.
# System packages need admin rights (sudo). On apt the uninstaller first simulates the removal and refuses
# if apt would remove anything beyond the recorded packages. Other systems get the exact command to run.
#
# Options:
#   --yes               do not ask, just do it (needed when there is no keyboard)
#   --dry-run           show what would be removed and change nothing
#   --keep-data         keep ~/.paperclip (steps 3)
#   --keep-ai-apps      keep the Claude Code and Codex apps (step 4)
#   --keep-ai-config    keep the Claude Code and Codex settings and sign-ins (step 5)
#   --keep-node         keep the Node.js that install-paperclip.sh installed
#   --keep-rust         keep the Rust (rustup) that install-paperclip.sh installed
#   --keep-packages     keep the system packages the installer added (compilers, cmake, git ...)
#   --autoremove        after removing packages on apt, also run apt-get autoremove (reviews your whole system)
#   -h, --help          show this help
set -uo pipefail

# Everything runs inside main(), which bash reads completely before running it. When this script
# arrives through `curl | bash`, a program that reads its input can no longer swallow the rest of the script.
main() {

YES=0; DRY=0; KEEP_DATA=0; KEEP_APPS=0; KEEP_CONFIG=0; KEEP_NODE=0; KEEP_RUST=0; KEEP_PKGS=0; AUTOREMOVE=0
log()  { printf '[paperclip] %s\n' "$*"; }
# A bar by step (steps done out of 7). It counts steps; it does not guess how long a step takes.
STEP_TOTAL=7
progress() {
  local now=$1 width=24 filled i bar=""
  filled=$(( now * width / STEP_TOTAL ))
  for (( i = 0; i < width; i++ )); do if [ "$i" -lt "$filled" ]; then bar+="#"; else bar+="-"; fi; done
  printf '\n[paperclip] [%s] %d%%  (step %d of %d)\n' "$bar" $(( now * 100 / STEP_TOTAL )) "${2:-$now}" "$STEP_TOTAL"
}
stepmsg() { local n=$1; shift; progress $(( n - 1 )) "$n"; log "Step $n of $STEP_TOTAL: $*"; }
fail() { printf '[paperclip] error: %s\n' "$*" >&2; exit 1; }

while [ $# -gt 0 ]; do
  case "$1" in
    --yes|-y) YES=1 ;;
    --dry-run) DRY=1 ;;
    --keep-data) KEEP_DATA=1 ;;
    --keep-ai-apps) KEEP_APPS=1 ;;
    --keep-ai-config) KEEP_CONFIG=1 ;;
    --keep-node) KEEP_NODE=1 ;;
    --keep-rust) KEEP_RUST=1 ;;
    --keep-packages) KEEP_PKGS=1 ;;
    --autoremove) AUTOREMOVE=1 ;;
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

log "This will remove Paperclip from the account of $(id -un) on this machine."
[ "$DRY" = "1" ] && log "Dry run: nothing will be changed."
confirm "Continue?" || { log "Cancelled. Nothing was removed."; exit 0; }

# 1 + 2. Service, command, PATH lines
if command -v paperclipai >/dev/null 2>&1; then
  stepmsg 1 "removing the background service"
  if [ "$DRY" = "1" ]; then log "[dry run] would run: paperclipai service uninstall"
  else paperclipai service uninstall </dev/null || log "The service command failed. Trying by hand."; fi
else
  stepmsg 1 "paperclipai command not found, checking for the service by hand"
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
stepmsg 2 "removing the Paperclip command"
if command -v paperclipai >/dev/null 2>&1; then
  if [ "$DRY" = "1" ]; then log "[dry run] would run: paperclipai uninstall"
  else paperclipai uninstall </dev/null || log "paperclipai uninstall failed; the files are removed below anyway."; fi
fi
safe_rm "$HOME/.local/bin/paperclipai"
safe_rm "$HOME/.config/systemd/user/paperclipai.service.d"
safe_rm "$HOME/.local/lib/node_modules/paperclipai"
safe_rm "$HOME/.local/bin/pc"
for rc in "$HOME/.bashrc" "$HOME/.zshrc"; do
  [ -f "$rc" ] && grep -q ">>> paperclipai managed PATH >>>" "$rc" || continue
  if [ "$DRY" = "1" ]; then log "[dry run] would clean the PATH lines in $rc"
  else sed -i '/# >>> paperclipai managed PATH >>>/,/# <<< paperclipai managed PATH <<</d' "$rc" && log "Cleaned $rc"; fi
done

# 3. Data
if [ "$KEEP_DATA" = "1" ]; then stepmsg 3 "skipped (--keep-data)"
else stepmsg 3 "removing all Paperclip data"; safe_rm "$PC_HOME"; fi

# 4. Claude Code and Codex apps (only the copies installed under ~/.local)
if [ "$KEEP_APPS" = "1" ]; then stepmsg 4 "skipped (--keep-ai-apps)"
else
  stepmsg 4 "removing the Claude Code and Codex apps from ~/.local"
  if [ "$DRY" = "1" ]; then log "[dry run] would run: npm uninstall -g --prefix ~/.local @anthropic-ai/claude-code @openai/codex"
  elif command -v npm >/dev/null 2>&1; then
    npm uninstall -g --prefix "$HOME/.local" @anthropic-ai/claude-code @openai/codex </dev/null >/dev/null 2>&1 \
      && log "Removed the apps" || log "Nothing to remove, or npm could not remove them."
  fi
fi

# 5. Claude Code and Codex settings and sign-ins
if [ "$KEEP_CONFIG" = "1" ]; then stepmsg 5 "skipped (--keep-ai-config)"
else
  stepmsg 5 "removing Claude Code and Codex settings and sign-ins"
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

# 6. Node.js and Rust, only if our installer put them there
stepmsg 6 "removing the Node.js and Rust that the installer added (if any)"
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

# 7. Everything else the installer recorded
LEDGER_DIR="$HOME/.local/share/lighthouse-install"
LEDGER="$LEDGER_DIR/installed"
stepmsg 7 "removing the other things the installer added"
if [ ! -f "$LEDGER" ]; then
  log "No install record found ($LEDGER), so system packages, linger and caches are left alone."
else
  KEEP_LINES=""
  SUDO=""; [ "$(id -u)" -ne 0 ] && command -v sudo >/dev/null 2>&1 && SUDO="sudo"

  # linger
  if grep -qx "linger" "$LEDGER"; then
    if [ "$DRY" = "1" ]; then log "[dry run] would turn off linger (loginctl disable-linger)"
    else
      loginctl disable-linger "$(id -un)" </dev/null 2>/dev/null || { [ -n "$SUDO" ] && $SUDO loginctl disable-linger "$(id -un)" </dev/null 2>/dev/null; } \
        && log "Turned off linger" || log "Could not turn off linger. To do it by hand: sudo loginctl disable-linger $(id -un)"
    fi
  fi

  # caches the installer created (only folders that did not exist before it ran)
  while IFS= read -r line; do
    case "$line" in "cache "*) safe_rm "${line#cache }" ;; esac
  done < "$LEDGER"

  # system packages
  PKG_MGR=""; PKG_LIST=()
  while IFS= read -r line; do
    case "$line" in
      "pkg "*) set -- $line; PKG_MGR="$2"; case " ${PKG_LIST[*]:-} " in *" $3 "*) ;; *) PKG_LIST+=("$3") ;; esac ;;
    esac
  done < "$LEDGER"
  if [ "${#PKG_LIST[@]}" -gt 0 ]; then
    if [ "$KEEP_PKGS" = "1" ]; then
      log "Keeping the system packages (--keep-packages): ${PKG_LIST[*]}"
      for n in "${PKG_LIST[@]}"; do KEEP_LINES="${KEEP_LINES}pkg $PKG_MGR $n"$'\n'; done
    else
      log "System packages the installer added: ${PKG_LIST[*]}"
      case "$PKG_MGR" in
        apt-get)
          if ! command -v apt-get >/dev/null 2>&1; then log "apt-get not found here, leaving the packages."; REMOVE_OK=0
          elif [ "$(id -u)" -ne 0 ] && [ -z "$SUDO" ]; then
            log "No admin rights (sudo). To remove them yourself: sudo apt-get remove ${PKG_LIST[*]}"; REMOVE_OK=0
          else
            # Safety: ask apt what it would remove, and refuse if that is more than the recorded packages
            SIM="$($SUDO apt-get -s remove "${PKG_LIST[@]}" </dev/null 2>&1 | awk '/^Remv /{print $2}')"
            EXTRA=""
            for r in $SIM; do case " ${PKG_LIST[*]} " in *" $r "*) ;; *) EXTRA="$EXTRA $r" ;; esac; done
            if [ -n "$EXTRA" ]; then
              log "Not removing the packages: apt would also remove other things:$EXTRA"
              log "Review it and run by hand if you are sure: sudo apt-get remove ${PKG_LIST[*]}"; REMOVE_OK=0
            elif [ "$DRY" = "1" ]; then log "[dry run] would run: sudo apt-get remove -y ${PKG_LIST[*]}"; REMOVE_OK=1
            else
              if $SUDO apt-get remove -y "${PKG_LIST[@]}" </dev/null; then
                log "Removed: ${PKG_LIST[*]}"; REMOVE_OK=1
                if [ "$AUTOREMOVE" = "1" ]; then $SUDO apt-get autoremove -y </dev/null && log "Ran apt-get autoremove"
                else log "Tools installed alongside build-essential (gcc, g++, make ...) may remain. To remove them too: sudo apt-get autoremove (read its list first)"; fi
              else log "apt could not remove them. By hand: sudo apt-get remove ${PKG_LIST[*]}"; REMOVE_OK=0; fi
            fi
          fi ;;
        *) log "Remove them with your package manager ($PKG_MGR): the exact packages are listed above."; REMOVE_OK=0 ;;
      esac
      if [ "${REMOVE_OK:-0}" != "1" ]; then
        for n in "${PKG_LIST[@]}"; do KEEP_LINES="${KEEP_LINES}pkg $PKG_MGR $n"$'\n'; done
      fi
    fi
  fi

  # tidy the record: gone when everything is handled, otherwise keep the packages still installed
  if [ "$DRY" = "1" ]; then log "[dry run] would update the install record"
  elif [ -n "$KEEP_LINES" ]; then mkdir -p "$LEDGER_DIR" && printf '%s' "$KEEP_LINES" > "$LEDGER" && log "Kept the record of the packages still installed: $LEDGER"
  else safe_rm "$LEDGER_DIR"; fi
fi

progress "$STEP_TOTAL"
log "Done. Open a new shell so your PATH is fresh."
}

main "$@"
