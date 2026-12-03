#!/usr/bin/env bash
# One-line installer for Lighthouse (the Aber-28/Lighthouse fork of Paperclip).
#
#   curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/install-fork.sh | bash
#
# What it does, in plain steps:
#   1. Makes sure Node 24.11+ is installed (uses Paperclip's own installer for that).
#   2. Makes sure the Claude Code and Codex apps are installed (you sign in to them in the browser, no API keys).
#   3. Installs THIS fork (not the public Paperclip) from GitHub.
#   4. Runs first-time setup, reachable on your home network, and installs the background service
#      so it starts again after a reboot.
# Then open the address it prints and use the "Claude" or "Codex" sign-in buttons on the first screen.
#
# Options (or the same words as PAPERCLIP_FORK_* environment variables):
#   --repo owner/name   GitHub repo to install      (default Aber-28/Lighthouse)
#   --ref  name         branch, tag or commit       (default master)
#   --bind loopback|lan|tailnet                     (default lan)
#   --no-ai-apps        do not install the Claude Code and Codex apps
#   --no-service        do not install the background service
#   --min-free-gb N     free disk space needed in GB (default 6; use 0 to skip the check)
#   -h, --help          show this help
set -euo pipefail

REPO="${PAPERCLIP_FORK_REPO:-Aber-28/Lighthouse}"
REF="${PAPERCLIP_FORK_REF:-master}"
BIND="${PAPERCLIP_FORK_BIND:-lan}"
AI_APPS=1
SERVICE=1
MIN_FREE_GB="${PAPERCLIP_FORK_MIN_FREE_GB:-6}"
OFFICIAL_INSTALLER="https://paperclip.ing/install.sh"

log()  { printf '[lighthouse] %s\n' "$*"; }
fail() { printf '[lighthouse] error: %s\n' "$*" >&2; exit 1; }
usage() { sed -n '2,22p' "$0" 2>/dev/null | sed 's/^# \{0,1\}//' || true; }

while [ $# -gt 0 ]; do
  case "$1" in
    --repo) [ $# -ge 2 ] || fail "--repo needs a value"; REPO="$2"; shift 2 ;;
    --ref)  [ $# -ge 2 ] || fail "--ref needs a value";  REF="$2";  shift 2 ;;
    --bind) [ $# -ge 2 ] || fail "--bind needs a value"; BIND="$2"; shift 2 ;;
    --no-ai-apps) AI_APPS=0; shift ;;
    --no-service) SERVICE=0; shift ;;
    --min-free-gb) [ $# -ge 2 ] || fail "--min-free-gb needs a value"; MIN_FREE_GB="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) fail "unknown option: $1 (try --help)" ;;
  esac
done

case "$BIND" in loopback|lan|tailnet) ;; *) fail "--bind must be loopback, lan or tailnet" ;; esac
case "$REPO" in */*) ;; *) fail "--repo must look like owner/name" ;; esac
[ "$(id -u)" -ne 0 ] || log "Running as root. A normal user is safer, and Claude and Codex sign-ins belong to that user."

node_ok() {
  command -v node >/dev/null 2>&1 || return 1
  local v major minor
  v="$(node --version | sed 's/^v//')"; major="${v%%.*}"; minor="${v#*.}"; minor="${minor%%.*}"
  [ "$major" -gt 24 ] || { [ "$major" -eq 24 ] && [ "$minor" -ge 11 ]; }
}

export PATH="$HOME/.local/bin:$PATH"

# 0. Enough disk space? (Node, the apps, the code and its packages need several GB.)
case "$MIN_FREE_GB" in ''|*[!0-9]*) fail "--min-free-gb must be a whole number" ;; esac
if [ "$MIN_FREE_GB" -gt 0 ]; then
  check_space() {  # $1 = folder, $2 = what it is for
    local free_kb free_gb
    free_kb="$(df -Pk "$1" 2>/dev/null | awk 'NR==2 {print $4}')"
    [ -n "$free_kb" ] || return 0
    free_gb=$((free_kb / 1024 / 1024))
    if [ "$free_gb" -lt "$MIN_FREE_GB" ]; then
      printf '[lighthouse] error: only %s GB free for %s (%s), and about %s GB is needed.\n' "$free_gb" "$2" "$1" "$MIN_FREE_GB" >&2
      printf '[lighthouse] See what is using space: df -h   and   du -xh --max-depth=1 ~ | sort -h | tail\n' >&2
      printf '[lighthouse] Free some space or make the disk bigger, then run this again. To skip this check: --min-free-gb 0\n' >&2
      exit 1
    fi
  }
  check_space "$HOME" "your home folder"
  check_space "${TMPDIR:-/tmp}" "temporary files"
fi

# 1. Node 24.11+ and the paperclipai command
if node_ok && command -v paperclipai >/dev/null 2>&1; then
  log "Node $(node --version) and paperclipai are already installed."
else
  log "Step 1 of 4: installing Node 24 and the Paperclip command (Paperclip's own installer)"
  curl -fsSL "$OFFICIAL_INSTALLER" | bash -s -- --no-prompt --no-onboard
  hash -r
fi
node_ok || fail "Node 24.11 or newer is still missing. Open a new shell and run this again."

# 2. Claude Code and Codex apps (sign-in only, no API keys)
if [ "$AI_APPS" = "1" ]; then
  log "Step 2 of 4: checking the Claude Code and Codex apps"
  mkdir -p "$HOME/.local/bin"
  if ! command -v claude >/dev/null 2>&1; then
    log "Installing Claude Code"
    npm install -g --prefix "$HOME/.local" @anthropic-ai/claude-code || log "Could not install Claude Code. Install it by hand later."
  fi
  if ! command -v codex >/dev/null 2>&1; then
    log "Installing Codex"
    npm install -g --prefix "$HOME/.local" @openai/codex || log "Could not install Codex. Install it by hand later."
  fi
  hash -r
else
  log "Step 2 of 4: skipped (--no-ai-apps)"
fi

# 3. This fork, from GitHub
log "Step 3 of 4: installing $REPO ($REF)"
paperclipai install --repo "$REPO" --ref "$REF" --yes

# 4. First-time setup and the background service
log "Step 4 of 4: first-time setup (reachable as: $BIND)"
ARGS=(onboard --yes --bind "$BIND")
if [ "$SERVICE" = "1" ]; then ARGS+=(--install-service); else ARGS+=(--no-install-service); fi
paperclipai "${ARGS[@]}"

log "Done. Open the address shown above, then click Claude or Codex to sign in."
