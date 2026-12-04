#!/usr/bin/env bash
# One-line installer for Paperclip (the original paperclipai/paperclip repository).
#
#   curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/install-paperclip.sh | bash
#
# What it does, in plain steps:
#   0. Checks everything it needs and installs what is missing: tools (curl, tar, git, python3, and a C
#      toolchain with cmake and pkg-config for the Rust runner), disk space, memory, internet, systemd.
#   1. Makes sure Node 24.11+ is installed (if not, puts Node 24 in ~/.local, no admin rights needed).
#   2. Makes sure Rust is installed (if not, installs rustup for your user only, in ~/.cargo and ~/.rustup).
#      The runner (paperclip-runnerd) is built with it; rustup fetches the exact version the repo pins.
#   3. Makes sure the Claude Code and Codex apps are installed (you sign in to them in the browser, no API keys).
#   4. Installs THIS fork (not the public Paperclip) from GitHub, building it on this machine.
#   5. Runs first-time setup, reachable on your home network, and installs the background service
#      so it starts again after a reboot.
# Use --check to see what is missing without installing anything.
# It writes down what it adds (system packages, linger, fresh cache folders) in
# ~/.local/share/lighthouse-install/installed, so uninstall-paperclip.sh can remove exactly those and nothing else.
# Then open the address it prints and use the "Claude" or "Codex" sign-in buttons on the first screen.
#
# Options (or the same words as PAPERCLIP_FORK_* environment variables):
#   --repo owner/name   GitHub repo to install      (default paperclipai/paperclip)
#   --ref  name         branch, tag or commit       (default master)
#   --bind loopback|lan|tailnet                     (default lan)
#   --no-ai-apps        do not install the Claude Code and Codex apps
#   --no-service        do not install the background service
#   --fqdn name         domain name you open it with (for example paperclip.example.com); asked if omitted
#   --update            update an existing install: re-check prerequisites, then update Paperclip and restart
#                       (no questions; use scripts/update-fork.sh)
#   --check             only check what is missing and say so; install nothing
#   --min-free-gb N     free disk space needed in GB (default 15; use 0 to skip the check)
#   -h, --help          show this help
set -euo pipefail

# Everything runs inside main(), which bash reads completely before running it. When this script
# arrives through `curl | bash`, a program that reads its input can no longer swallow the rest of the script.
main() {

REPO="${PAPERCLIP_FORK_REPO:-paperclipai/paperclip}"
REF="${PAPERCLIP_FORK_REF:-master}"
BIND="${PAPERCLIP_FORK_BIND:-lan}"
BIND_SET="${PAPERCLIP_FORK_BIND:+1}"
FQDN_NAME="${PAPERCLIP_FORK_FQDN:-}"
AI_APPS=1
SERVICE=1
CHECK_ONLY=0
UPDATE=0
MIN_FREE_GB="${PAPERCLIP_FORK_MIN_FREE_GB:-15}"
NODE_MIRROR="${PAPERCLIP_FORK_NODE_MIRROR:-https://nodejs.org/dist/latest-v24.x}"
NPM_REGISTRY="https://registry.npmjs.org"

# Force umask 022 so everything npm unpacks and builds is 755/644. Ubuntu's default umask (0002)
# makes npm unpack the Copilot binary as 775, and the @paperclipai/server postinstall
# (dist/materialize-copilot-binary.mjs) rejects any group- or other-writable executable with
# "Copilot executable has unsafe permissions", which breaks step 3.
umask 022

LEDGER_DIR="$HOME/.local/share/lighthouse-install"
LEDGER="$LEDGER_DIR/installed"
record() { mkdir -p "$LEDGER_DIR" && printf '%s\n' "$1" >> "$LEDGER"; }   # what we add, for uninstall-paperclip.sh

# ---- progress display -------------------------------------------------------------------------------------------
# progress N: an overall bar by step. run "label" cmd...: runs a long command with a live line (spinner, time passed,
# the command's latest output) so you can see it is still working. The full output goes to a log file and is shown
# if the command fails. The bar counts steps; it does not guess how long a step takes.
STEP_TOTAL=5
RUNLOG_DIR="$LEDGER_DIR"
FULLLOG="$LEDGER_DIR/install.log"
fmt_time() { printf '%d:%02d' $(( $1 / 60 )) $(( $1 % 60 )); }
progress() {
  local now=$1 width=24 filled i bar=""
  filled=$(( now * width / STEP_TOTAL ))
  for (( i = 0; i < width; i++ )); do if [ "$i" -lt "$filled" ]; then bar+="#"; else bar+="-"; fi; done
  printf '\n[paperclip] [%s] %d%%  (step %d of %d)\n' "$bar" $(( now * 100 / STEP_TOTAL )) "${2:-$now}" "$STEP_TOTAL"
}
stepmsg() { local n=$1; shift; progress $(( n - 1 )) "$n"; log "Step $n of $STEP_TOTAL: $*"; }
run() {
  local label="$1"; shift
  mkdir -p "$RUNLOG_DIR"
  local runlog; runlog="$(mktemp "$RUNLOG_DIR/run.XXXXXX")"
  local start=$SECONDS pid rc=0 i=0 spin='|/-\' cols last
  "$@" </dev/null >"$runlog" 2>&1 &
  pid=$!
  if [ -t 1 ]; then
    cols="$(tput cols 2>/dev/null || echo 80)"
    while kill -0 "$pid" 2>/dev/null; do
      last="$(tail -n 1 "$runlog" 2>/dev/null | tr '\r' '\n' | tail -n 1 | tr -cd '[:print:]' | cut -c1-$(( cols - 16 )))"
      printf '\r\033[K  %s %s  %s' "${spin:$(( i++ % 4 )):1}" "$(fmt_time $(( SECONDS - start )))" "$last"
      sleep 1
    done
    printf '\r\033[K'
  else
    local next=20
    while kill -0 "$pid" 2>/dev/null; do
      sleep 1
      if [ $(( SECONDS - start )) -ge "$next" ] && kill -0 "$pid" 2>/dev/null; then
        log "$label: still working ($(fmt_time $(( SECONDS - start ))))"; next=$(( next + 20 ))
      fi
    done
  fi
  wait "$pid" || rc=$?
  { printf '== %s (%s)\n' "$label" "$(date '+%F %T')"; cat "$runlog"; } >> "$FULLLOG" 2>/dev/null || true
  if [ "$rc" -ne 0 ]; then
    printf '[paperclip] %s failed (exit %d, after %s). Last lines:\n' "$label" "$rc" "$(fmt_time $(( SECONDS - start )))" >&2
    tail -n 40 "$runlog" >&2
    printf '[paperclip] Full log: %s\n' "$FULLLOG" >&2
    rm -f "$runlog"
    return "$rc"
  fi
  rm -f "$runlog"
  log "$label: done in $(fmt_time $(( SECONDS - start )))"
}


log()  { printf '[paperclip] %s\n' "$*"; }
fail() { printf '[paperclip] error: %s\n' "$*" >&2; exit 1; }
usage() { sed -n '2,/^set -euo/p' "$0" 2>/dev/null | sed '$d' | sed 's/^# \{0,1\}//' || true; }

while [ $# -gt 0 ]; do
  case "$1" in
    --repo) [ $# -ge 2 ] || fail "--repo needs a value"; REPO="$2"; shift 2 ;;
    --ref)  [ $# -ge 2 ] || fail "--ref needs a value";  REF="$2";  shift 2 ;;
    --bind) [ $# -ge 2 ] || fail "--bind needs a value"; BIND="$2"; BIND_SET=1; shift 2 ;;
    --no-ai-apps) AI_APPS=0; shift ;;
    --no-service) SERVICE=0; shift ;;
    --fqdn) [ $# -ge 2 ] || fail "--fqdn needs a value"; FQDN_NAME="$2"; shift 2 ;;
    --update) UPDATE=1; shift ;;
    --check) CHECK_ONLY=1; shift ;;
    --min-free-gb) [ $# -ge 2 ] || fail "--min-free-gb needs a value"; MIN_FREE_GB="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) fail "unknown option: $1 (try --help)" ;;
  esac
done

[ "$UPDATE" = "1" ] && STEP_TOTAL=4
case "$BIND" in loopback|lan|tailnet) ;; *) fail "--bind must be loopback, lan or tailnet" ;; esac
case "$REPO" in */*) ;; *) fail "--repo must look like owner/name" ;; esac
[ "$(id -u)" -ne 0 ] || log "Running as root. A normal user is safer, and Claude and Codex sign-ins belong to that user."

node_ok() {
  command -v node >/dev/null 2>&1 || return 1
  local v major minor
  v="$(node --version | sed 's/^v//')"; major="${v%%.*}"; minor="${v#*.}"; minor="${minor%%.*}"
  [ "$major" -gt 24 ] || { [ "$major" -eq 24 ] && [ "$minor" -ge 11 ]; }
}

export PATH="$HOME/.local/bin:$HOME/.cargo/bin:$PATH"


# ---------- Prerequisites: check everything, install what is missing ----------
PROBLEMS=0
problem() { PROBLEM_LIST="${PROBLEM_LIST:-}  - $*"$'\n'; PROBLEMS=$((PROBLEMS + 1)); }

if [ "$(uname -s)" != "Linux" ]; then
  fail "This installer supports Linux (and WSL2). On macOS, install Node 24 with Homebrew and run: npx paperclipai@latest install --repo $REPO --ref $REF --yes"
fi
if ldd --version 2>&1 | grep -qi musl; then
  fail "This system uses musl (for example Alpine Linux). Node 24 and Paperclip need a regular glibc system such as Debian or Ubuntu."
fi

# Which package manager, and how to get admin rights if needed
PKG=""
for m in apt-get dnf yum zypper pacman; do command -v "$m" >/dev/null 2>&1 && { PKG="$m"; break; }; done
SUDO=""
if [ "$(id -u)" -ne 0 ]; then command -v sudo >/dev/null 2>&1 && SUDO="sudo"; fi

pkg_names() {  # command name -> package name(s) for this system
  case "$1" in
    sha256sum) echo coreutils ;;
    python3) if [ "$PKG" = "pacman" ]; then echo python; else echo python3; fi ;;
    cc|c++|make)  # the C toolchain (the Rust crates aws-lc-sys and ring need it)
      case "$PKG" in
        apt-get) echo build-essential ;;
        dnf|yum|zypper) case "$1" in cc) echo gcc ;; c++) echo gcc-c++ ;; make) echo make ;; esac ;;
        pacman) echo base-devel ;;
      esac ;;
    pkg-config)
      case "$PKG" in
        dnf|yum) echo pkgconf-pkg-config ;;
        pacman) echo base-devel ;;
        *) echo pkg-config ;;
      esac ;;
    *) echo "$1" ;;
  esac
}

# 0a. Basic tools
MISSING_CMDS=()
for c in curl tar gzip sha256sum git python3 bash cc c++ make cmake pkg-config; do
  command -v "$c" >/dev/null 2>&1 || MISSING_CMDS+=("$c")
done
[ -d /etc/ssl/certs ] || [ -f /etc/pki/tls/certs/ca-bundle.crt ] || MISSING_CMDS+=("ca-certificates")

if [ "${#MISSING_CMDS[@]}" -gt 0 ]; then
  PKGS=()
  for c in "${MISSING_CMDS[@]}"; do
    for n in $(pkg_names "$c"); do
      case " ${PKGS[*]:-} " in *" $n "*) ;; *) PKGS+=("$n") ;; esac
    done
  done
  if [ "$CHECK_ONLY" = "1" ]; then
    problem "missing tools (the installer would install them): ${MISSING_CMDS[*]}"
  else
    log "Missing tools: ${MISSING_CMDS[*]}. Installing them now."
    [ -n "$PKG" ] || fail "Missing tools (${MISSING_CMDS[*]}) and no package manager was found. Install them by hand and run this again."
    if [ "$(id -u)" -ne 0 ] && [ -z "$SUDO" ]; then
      fail "Missing tools (${MISSING_CMDS[*]}) and no admin rights (sudo). Ask an administrator to install: ${PKGS[*]}"
    fi
    case "$PKG" in
      apt-get) $SUDO apt-get update -qq && $SUDO env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq "${PKGS[@]}" ;;
      dnf|yum) $SUDO "$PKG" install -y -q "${PKGS[@]}" ;;
      zypper)  $SUDO zypper --non-interactive install "${PKGS[@]}" ;;
      pacman)  $SUDO pacman -Sy --noconfirm --needed "${PKGS[@]}" ;;
    esac || fail "Could not install: ${PKGS[*]}. Install them by hand and run this again."
    hash -r
    for c in "${MISSING_CMDS[@]}"; do
      [ "$c" = "ca-certificates" ] && continue
      command -v "$c" >/dev/null 2>&1 || fail "$c is still missing after the install."
    done
    for n in "${PKGS[@]}"; do
      [ "$n" = "ca-certificates" ] || record "pkg $PKG $n"   # never record certificates: removing them would break https
    done
  fi
fi

# 0b. Internet: every place this installer downloads from
NEEDS_NODE_DL=0
node_ok_pre() {
  command -v node >/dev/null 2>&1 || return 1
  local v major minor; v="$(node --version | sed 's/^v//')"; major="${v%%.*}"; minor="${v#*.}"; minor="${minor%%.*}"
  [ "$major" -gt 24 ] || { [ "$major" -eq 24 ] && [ "$minor" -ge 11 ]; }
}
node_ok_pre || NEEDS_NODE_DL=1

# Rust: fine if rustup is there (it fetches the version the repo pins), or a plain cargo that is new enough
RUST_MIN="1.97.1"   # keep in step with packages/paperclip-runner/rust-toolchain.toml
rust_ok() {
  command -v cargo >/dev/null 2>&1 || return 1
  command -v rustup >/dev/null 2>&1 && return 0
  local v; v="$(cargo --version 2>/dev/null | awk '{print $2}')"
  [ -n "$v" ] && [ "$(printf '%s\n%s\n' "$RUST_MIN" "$v" | sort -V | head -n1)" = "$RUST_MIN" ]
}
NEEDS_RUST=0
rust_ok || NEEDS_RUST=1
if command -v curl >/dev/null 2>&1; then
  HOSTS="https://github.com https://codeload.github.com https://api.github.com $NPM_REGISTRY"
  [ "$NEEDS_NODE_DL" = "1" ] && HOSTS="$HOSTS $NODE_MIRROR"
  [ "$NEEDS_RUST" = "1" ] && HOSTS="$HOSTS https://sh.rustup.rs https://static.rust-lang.org"
  for h in $HOSTS; do
    curl -fsS -m 15 -o /dev/null -I "$h" 2>/dev/null || curl -sS -m 15 -o /dev/null "$h" 2>/dev/null \
      || problem "cannot reach $h (internet, DNS, proxy or firewall)"
  done
fi

# What --check reports for things the installer would add itself
if [ "$CHECK_ONLY" = "1" ]; then
  if [ "$NEEDS_NODE_DL" = "1" ]; then problem "Node 24.11+ is missing (the installer would put Node 24 in ~/.local)"; fi
  if [ "$NEEDS_RUST" = "1" ]; then problem "Rust is missing or older than $RUST_MIN (the installer would install rustup for your user)"; fi
fi

# 0c. Memory: only a warning. Paperclip documents 1 vCPU and 2 GB of RAM to get started; build memory is unmeasured.
MEM_KB="$(awk '/^MemTotal:/ {print $2}' /proc/meminfo 2>/dev/null || echo 0)"
SWAP_KB="$(awk '/^SwapTotal:/ {print $2}' /proc/meminfo 2>/dev/null || echo 0)"
TOTAL_MB=$(( (MEM_KB + SWAP_KB) / 1024 ))
if [ "$TOTAL_MB" -gt 0 ] && [ "$TOTAL_MB" -lt 2000 ]; then
  log "Warning: only $TOTAL_MB MB of memory (including swap). Paperclip's documentation says 2 GB is enough to get started; building from GitHub may need more. If the build is killed (\"Killed\" or exit 137), add a swap file."
fi

# 0d. A service needs the per-user systemd manager, and "linger" so it starts at boot
if [ "$SERVICE" = "1" ]; then
  if ! command -v systemctl >/dev/null 2>&1; then
    problem "systemd was not found, so the background service cannot be installed (use --no-service to skip it)"
  elif ! systemctl --user show-environment >/dev/null 2>&1; then
    problem "no per-user systemd session. Log in with ssh or a normal console as this user, then run this again (or use --no-service)"
  else
    LINGER="$(loginctl show-user "$(id -un)" --property=Linger --value 2>/dev/null || echo unknown)"
    if [ "$LINGER" = "no" ]; then
      if [ "$CHECK_ONLY" = "1" ]; then problem "linger is off, so the service would not start after a reboot (the installer turns it on)"
      else
        log "Turning on linger so Paperclip starts after a reboot"
        if loginctl enable-linger "$(id -un)" 2>/dev/null || { [ -n "$SUDO" ] && $SUDO loginctl enable-linger "$(id -un)"; }; then
          record "linger"
        else
          log "Could not turn on linger. After a reboot, start it by logging in. To fix: sudo loginctl enable-linger $(id -un)"
        fi
      fi
    fi
  fi
fi

# 0e. Things that are already there and may get in the way (a warning, not a stop; not for updates)
if [ "$UPDATE" = "1" ]; then :; elif command -v ss >/dev/null 2>&1 && ss -ltn 2>/dev/null | grep -qE '[:.]3100[[:space:]]'; then
  log "Warning: something is already listening on port 3100 (maybe an older Paperclip). Stop it first, or Paperclip will not start."
fi
if [ "$UPDATE" = "1" ]; then :; elif [ -d "$HOME/.paperclip" ]; then
  log "Warning: $HOME/.paperclip already exists (an older Paperclip). Paperclip will reuse its data and settings. To start clean, run the uninstaller first."
fi

# 0f. Enough disk space? (Node, the apps, the code and its packages need several GB.)
case "$MIN_FREE_GB" in ''|*[!0-9]*) fail "--min-free-gb must be a whole number" ;; esac
if [ "$MIN_FREE_GB" -gt 0 ]; then
  check_space() {  # $1 = folder, $2 = what it is for, $3 = GB needed there
    local free_kb free_gb
    free_kb="$(df -Pk "$1" 2>/dev/null | awk 'NR==2 {print $4}' || true)"
    [ -n "$free_kb" ] || return 0
    free_gb=$((free_kb / 1024 / 1024))
    if [ "$free_gb" -lt "$3" ]; then
      printf '[paperclip] error: only %s GB free for %s (%s), and about %s GB is needed.\n' "$free_gb" "$2" "$1" "$3" >&2
      printf '[paperclip] See what is using space: df -h   and   du -xh --max-depth=1 ~ | sort -h | tail\n' >&2
      printf '[paperclip] Free some space or make the disk bigger, then run this again. To skip this check: --min-free-gb 0\n' >&2
      exit 1
    fi
  }
  # The build (Node packages, Rust) lives in your home folder, so that is where the full amount is needed.
  # /tmp only holds small downloads, so it needs far less (and is often a small separate disk).
  TMP_NEED=2; [ "$MIN_FREE_GB" -lt "$TMP_NEED" ] && TMP_NEED="$MIN_FREE_GB"
  check_space "$HOME" "your home folder" "$MIN_FREE_GB"
  check_space "${TMPDIR:-/tmp}" "temporary files" "$TMP_NEED"
fi

if [ "$CHECK_ONLY" = "1" ]; then
  if [ "$PROBLEMS" -gt 0 ]; then printf '[paperclip] Check found %s problem(s):\n%s' "$PROBLEMS" "$PROBLEM_LIST"; exit 1; fi
  log "Check passed. Everything needed is there (or the installer will add it)."; exit 0
fi
if [ "$PROBLEMS" -gt 0 ]; then
  printf '[paperclip] error: not ready to install. Fix this first, then run it again:\n%s' "$PROBLEM_LIST" >&2; exit 1
fi

# Remember which download caches do not exist yet, so the uninstaller can remove the ones we create
for d in "$HOME/.npm" "$HOME/.cache/node/corepack" "$HOME/.cache/pnpm" "$HOME/.local/share/pnpm" "$HOME/.cargo/registry" "$HOME/.cargo/git"; do
  [ -e "$d" ] || record "cache $d"
done

# 1. Node 24.11+ (Paperclip's own installer refuses to install Node when piped, so we do it)
install_node() {
  [ "$(uname -s)" = "Linux" ] || fail "Node 24.11+ is needed. On this system, install it first (macOS: brew install node), then run this again."
  command -v curl >/dev/null 2>&1 || fail "curl is needed."
  command -v tar >/dev/null 2>&1 || fail "tar is needed."
  command -v sha256sum >/dev/null 2>&1 || fail "sha256sum is needed."
  local arch tmp line file sha dest
  case "$(uname -m)" in
    x86_64|amd64) arch="x64" ;;
    aarch64|arm64) arch="arm64" ;;
    *) fail "No Node download for this processor ($(uname -m)). Install Node 24.11+ by hand." ;;
  esac
  tmp="$(mktemp -d)"
  log "Downloading Node 24 (installed only for your user, in ~/.local)"
  curl -fsSL "$NODE_MIRROR/SHASUMS256.txt" -o "$tmp/SHASUMS256.txt" || { rm -rf "$tmp"; fail "Could not download from $NODE_MIRROR. Check the internet connection."; }
  line="$(grep -E "[[:space:]]node-v[0-9.]+-linux-$arch\.tar\.gz\$" "$tmp/SHASUMS256.txt" | head -n1)"
  [ -n "$line" ] || { rm -rf "$tmp"; fail "Could not find a Node 24 download for linux-$arch."; }
  sha="${line%% *}"; file="${line##* }"
  if [ -t 1 ]; then CURLP="--progress-bar"; else CURLP="-s"; fi
  curl -fSL $CURLP "$NODE_MIRROR/$file" -o "$tmp/$file" || { rm -rf "$tmp"; fail "Could not download $file."; }
  (cd "$tmp" && printf '%s  %s\n' "$sha" "$file" | sha256sum -c - >/dev/null 2>&1) || { rm -rf "$tmp"; fail "The Node download did not match its checksum, so it was not used."; }
  dest="$HOME/.local/lib/nodejs"
  rm -rf "$dest"; mkdir -p "$dest" "$HOME/.local/bin"
  tar -xzf "$tmp/$file" -C "$dest" --strip-components=1 || { rm -rf "$tmp"; fail "Could not unpack Node."; }
  : > "$dest/.installed-by-lighthouse"
  for b in node npm npx; do ln -sf "$dest/bin/$b" "$HOME/.local/bin/$b"; done
  rm -rf "$tmp"; hash -r
}

if node_ok; then
  stepmsg 1 "Node $(node --version) is already installed."
else
  if command -v node >/dev/null 2>&1; then stepmsg 1 "Node $(node --version) is too old, Node 24.11 or newer is needed."
  else stepmsg 1 "Node was not found."; fi
  install_node
fi
node_ok || fail "Node 24.11 or newer is still not available (found: $(node --version 2>/dev/null || echo none)). Check that ~/.local/bin comes first in PATH."
log "Using Node $(node --version) from $(command -v node)"
if ! command -v corepack >/dev/null 2>&1; then
  log "Adding corepack (needed to build)"
  run "Adding corepack" npm install -g --prefix "$HOME/.local" corepack || fail "Could not install corepack."
  hash -r
fi

# 2. Rust (for packages/paperclip-runner: paperclip-runnerd is built with cargo build --release)
if rust_ok; then
  stepmsg 2 "Rust is already installed ($(cargo --version 2>/dev/null))."
else
  stepmsg 2 "installing Rust with rustup (for your user only, in ~/.cargo and ~/.rustup)"
  FRESH_RUST=0
  if [ ! -e "$HOME/.cargo" ] && [ ! -e "$HOME/.rustup" ]; then FRESH_RUST=1; fi
  RUSTUP_TMP="$(mktemp -d)"
  # Download first, then run the file: with "curl | sh ... </dev/null" the input redirect would replace the pipe
  # and sh would get an empty script.
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs -o "$RUSTUP_TMP/rustup-init.sh" \
    || { rm -rf "$RUSTUP_TMP"; fail "Could not download the rustup installer from https://sh.rustup.rs."; }
  run "Installing Rust" sh "$RUSTUP_TMP/rustup-init.sh" -y --profile minimal --no-modify-path \
    || { rm -rf "$RUSTUP_TMP"; fail "The rustup install failed. Run it by hand to see why: https://rustup.rs"; }
  rm -rf "$RUSTUP_TMP"
  if [ "$FRESH_RUST" = "1" ]; then : > "$HOME/.cargo/.installed-by-lighthouse"; fi
  export PATH="$HOME/.cargo/bin:$PATH"; hash -r
  command -v cargo >/dev/null 2>&1 || fail "Rust was installed but cargo is not on PATH ($HOME/.cargo/bin)."
  log "Installed $(cargo --version 2>/dev/null)"
fi

# 3. Claude Code and Codex apps (sign-in only, no API keys)
if [ "$AI_APPS" = "1" ]; then
  stepmsg 3 "checking the Claude Code and Codex apps"
  mkdir -p "$HOME/.local/bin"
  if ! command -v claude >/dev/null 2>&1; then
    log "Installing Claude Code"
    run "Installing Claude Code" npm install -g --prefix "$HOME/.local" --allow-scripts=@anthropic-ai/claude-code @anthropic-ai/claude-code || log "Could not install Claude Code. Install it by hand later."
  fi
  if ! command -v codex >/dev/null 2>&1; then
    log "Installing Codex"
    run "Installing Codex" npm install -g --prefix "$HOME/.local" @openai/codex || log "Could not install Codex. Install it by hand later."
  fi
  hash -r
  for app in claude codex; do
    if "$app" --version </dev/null >/dev/null 2>&1; then log "$app works: $("$app" --version </dev/null 2>&1 | head -n1)"
    else log "Warning: $app is installed but did not run. Try: $app --version"; fi
  done
else
  stepmsg 3 "skipped (--no-ai-apps)"
fi

# 4u. Update mode: update the existing install, then stop (no questions, no first-time setup)
if [ "$UPDATE" = "1" ]; then
  stepmsg 4 "updating Paperclip"
  if ! command -v paperclipai >/dev/null 2>&1; then
    fail "paperclipai is not installed here. Run the installer instead: curl -fsSL https://raw.githubusercontent.com/Aber-28/Lighthouse/master/scripts/install-paperclip.sh | bash"
  fi
  RC=0
  paperclipai update --check </dev/null || RC=$?
  case "$RC" in
    0) log "Already up to date. Nothing to rebuild." ;;
    10)
      # A newer commit exists. This backs up the database first, builds, restarts the service,
      # checks it, and goes back to the old version by itself if the new one does not start.
      run "Updating Paperclip (database backup, build, restart; several minutes)" paperclipai update --yes || fail "The update failed and the old version was kept. Send the lines above. To see what is running: paperclipai service status"
      ;;
    *)
      log "This install is not tracked by 'paperclipai update' (exit $RC); reinstalling from $REPO ($REF) instead."
      run "Reinstalling Paperclip (several minutes)" npx --yes --registry="$NPM_REGISTRY" paperclipai@latest install --repo "$REPO" --ref "$REF" --yes \
        || fail "The reinstall failed. Send the lines above."
      hash -r
      if [ "$SERVICE" = "1" ]; then paperclipai service restart </dev/null >/dev/null 2>&1 || true; fi
      ;;
  esac
  paperclipai service status </dev/null 2>&1 | sed -n '1,14p' || true
  progress "$STEP_TOTAL"
  log "Done. Your data, settings and allowed host names were kept."
  return 0
fi

# 4. This fork, from GitHub
stepmsg 4 "installing $REPO ($REF)"
run "Building Paperclip (this is the long step; it can take several minutes)" npx --yes --registry="$NPM_REGISTRY" paperclipai@latest install --repo "$REPO" --ref "$REF" --yes \
  || fail "The build failed. The lines above say why. Send them to get help."
hash -r
command -v paperclipai >/dev/null 2>&1 || fail "The install finished but the paperclipai command is not on PATH. Open a new shell and run: paperclipai onboard --yes --bind $BIND"

# 5. First-time setup and the background service
# Who will open it? Ask when we can (the script itself arrives on stdin, so ask through the terminal).
if [ -z "${BIND_SET:-}" ] && [ "$CHECK_ONLY" != "1" ] && { true </dev/tty; } 2>/dev/null; then
  printf '\nWill Paperclip be opened from OTHER computers on your network (not only this one)? [Y/n] ' >/dev/tty
  read -r ANSWER </dev/tty || ANSWER=""
  case "$ANSWER" in n|N|no|NO|No) BIND=loopback ;; *) BIND=lan ;; esac
fi
if [ "$BIND" = "lan" ] && [ -z "$FQDN_NAME" ] && [ "$CHECK_ONLY" != "1" ] && { true </dev/tty; } 2>/dev/null; then
  printf 'Do you open it with a domain name (for example paperclip.example.com)? Type it, or press Enter to skip: ' >/dev/tty
  read -r FQDN_NAME </dev/tty || FQDN_NAME=""
fi
FQDN_NAME=$(printf '%s' "$FQDN_NAME" | sed -e 's#^[a-zA-Z]*://##' -e 's#[/:].*$##' | tr 'A-Z' 'a-z')
case "$FQDN_NAME" in *[!a-z0-9.-]*) fail "That domain name has odd characters: $FQDN_NAME" ;; esac

stepmsg 5 "first-time setup (reachable as: $BIND)"
ARGS=(onboard --yes --bind "$BIND")
if [ "$SERVICE" = "1" ]; then ARGS+=(--install-service); else ARGS+=(--no-install-service); fi
paperclipai "${ARGS[@]}" </dev/null

# Paperclip only answers to host names it knows. Allow this machine's addresses, so the page opens
# from other computers ("This hostname is not allowed for this Paperclip instance" otherwise).
PORT=3100
CFG=$(ls -1 "$HOME"/.paperclip/instances/*/config.json 2>/dev/null | head -n 1 || true)
if [ -n "$CFG" ]; then
  P=$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1])).get("server",{}).get("port",""))' "$CFG" 2>/dev/null || true)
  [ -n "$P" ] && PORT="$P"
fi

URLS=()
if [ "$BIND" = "lan" ]; then
  HOSTS=()
  for IP in $(hostname -I 2>/dev/null || true); do
    case "$IP" in *:*|169.254.*|172.17.*|172.18.*|172.19.*) continue ;; esac   # skip IPv6, link-local, Docker
    HOSTS+=("$IP")
  done
  SHORT=$(hostname -s 2>/dev/null || true)
  [ -n "$SHORT" ] && HOSTS+=("$SHORT" "$SHORT.local")
  FQDN=$(hostname -f 2>/dev/null || true)
  [ -n "$FQDN" ] && [ "$FQDN" != "$SHORT" ] && HOSTS+=("$FQDN")
  [ -n "$FQDN_NAME" ] && HOSTS=("$FQDN_NAME" "${HOSTS[@]}")
  for H in "${HOSTS[@]}"; do
    paperclipai allowed-hostname "$H" </dev/null >/dev/null 2>&1 || true
  done
  if [ "$SERVICE" = "1" ]; then paperclipai service restart </dev/null >/dev/null 2>&1 || true; fi
  [ -n "$FQDN_NAME" ] && URLS+=("https://$FQDN_NAME   (through your reverse proxy; http://$FQDN_NAME:$PORT if there is none)")
  for H in "${HOSTS[@]}"; do [ "$H" = "$FQDN_NAME" ] || URLS+=("http://$H:$PORT"); done
else
  URLS+=("http://localhost:$PORT")
fi

progress "$STEP_TOTAL"
log "Done."
printf '\n  Open Paperclip here:\n'
for U in "${URLS[@]}"; do printf '    %s\n' "$U"; done
if [ "$BIND" = "lan" ]; then
  printf '\n  Computers on your network can use the IP address. The domain needs DNS (and your reverse proxy) pointing at this machine.\n'
  printf '  A different name (for example one set in your router or reverse proxy) must be allowed first:\n'
  printf '    paperclipai allowed-hostname <name> && paperclipai service restart\n'
fi
printf '\n  Then log in, click Claude or Codex, and sign in through the browser.\n'
}

main "$@"
