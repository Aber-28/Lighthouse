#!/usr/bin/env bash
# One-line updater for Paperclip (the original paperclipai/paperclip repository).
#
#   curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/update-paperclip.sh | bash
#
# What it does: downloads the current installer and runs it in --update mode. That re-checks every
# prerequisite (tools, C toolchain, disk, Node 24, Rust, Claude Code and Codex apps) and installs what is
# missing, then runs `paperclipai update`: database backup, build of the newest commit, restart, health
# check, and an automatic return to the old version if the new one does not start.
# Your data, settings and allowed host names are kept. No questions are asked.
#
# Options are passed to the installer, for example: --no-ai-apps, --repo owner/name, --ref name, --min-free-gb N.
set -euo pipefail

main() {
  command -v curl >/dev/null 2>&1 || { echo "[paperclip] error: curl is needed (sudo apt-get install -y curl)" >&2; exit 1; }
  TMP="$(mktemp "${TMPDIR:-/tmp}/paperclip-install.XXXXXX")"
  trap 'rm -f "$TMP"' EXIT
  BASE="${PAPERCLIP_FORK_INSTALLER_URL:-https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/install-paperclip.sh}"
  # The query string defeats GitHub's 5-minute cache of the master branch.
  URL="$BASE"; case "$BASE" in *\?*) ;; *) URL="$BASE?t=$(date +%s)" ;; esac
  curl -fsSL "$URL" -o "$TMP" || { echo "[paperclip] error: could not download the installer from $BASE" >&2; exit 1; }
  bash "$TMP" --update "$@" </dev/null
}

main "$@"
