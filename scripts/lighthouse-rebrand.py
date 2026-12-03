#!/usr/bin/env python3
"""Lighthouse rebrand: change the visible word "Paperclip" to "Lighthouse" and nothing else.

Run it again after merging Paperclip updates, so new screens and messages are renamed too:

    python3 scripts/lighthouse-rebrand.py            # show what would change
    python3 scripts/lighthouse-rebrand.py --apply    # change the files
    # then: pnpm --filter @paperclipai/ui exec tsc --noEmit -p .   and the UI tests

What it changes: the whole word "Paperclip" in text (messages, labels, prompts, docs), and exact "Paperclip"
labels in ui, server and cli. What it leaves alone, on purpose:
  - code names: @paperclipai/*, paperclipai (the command), PAPERCLIP_* settings, ~/.paperclip, the `paperclip` skill key
  - words joined to others (PaperclipRunner, X-Paperclip-Run-Id, Paperclip.app), URLs and file paths
  - "Paperclip Cloud", "Paperclip Labs", "Paperclip, Inc.", "Paperclip for GitHub" (real outside names)
  - the lucide-react "Paperclip" (attachment) icon, restored by the icon step below
  - outside identifiers: OpenRouter titles, user agents, integration names, plugin manifest authors
  - comment lines in code, and the licence
Leaves the paperclip-runner package and Rust code alone.
"""
import json, re, subprocess, sys

APPLY = "--apply" in sys.argv
TEXT_SCOPES = ["ui/src", "ui/index.html", "ui/public", "server/src", "skills", "cli/src", "packages/teams-catalog",
               "packages/skills-catalog", "packages/shared/src", "integrations", "packages/adapter-utils/src",
               "packages/adapters", "packages/plugins/sdk/src", "packages/shared/src/app-definitions"]
LABEL_SCOPES = ["ui/src", "server/src", "cli/src"]
EXT = (".ts", ".tsx", ".js", ".mjs", ".md", ".mdx", ".html", ".webmanifest", ".txt", ".snap", ".hbs")
CODE_EXT = (".ts", ".tsx", ".js", ".mjs")
HYPHEN_OK = "managed|compatible|hosted|owned|side|native|specific|aware|based|first|issued|created|generated|provided|shipped|authored|wide|like|ready"
PAT = re.compile(r"(?<![\w\-./@$#:\\])Paperclip(?!(?:[\w/_\\@]|\.\w|-(?!(?:" + HYPHEN_OK + r")\b)|\s(?:Cloud|Labs|Inc)\b|\sfor\sGitHub\b|,\sInc))")
EXACT = re.compile(r"""(["'`])Paperclip\1""")
BLOCK = re.compile(r"X-Title|X-OpenRouter|user-?agent|userAgent|integrationName|hostInfo|\bauthor\b\s*:|GIT_AUTHOR_EMAIL|clientName|client_name|issuer|providerName", re.I)
COMMENT = re.compile(r"^\s*(//|\*|/\*|#(?!\s*[A-Za-z]*\s*=)|<!--)")


def tracked(scopes):
    return [f for f in subprocess.check_output(["git", "ls-files", "--"] + scopes, text=True).split("\n") if f]


def main():
    changed = {}
    # 1. prose and labels in the text scopes (exact "Paperclip" literals are handled in step 2)
    for f in tracked(TEXT_SCOPES):
        if not (f.endswith(EXT) or (f.endswith(".json") and f.startswith("packages/shared/src/app-definitions/"))) or "/node_modules/" in f:
            continue
        try:
            lines = open(f, encoding="utf-8").read().split("\n")
        except Exception:
            continue
        is_doc = f.endswith((".md", ".mdx", ".txt"))
        n = 0
        for i, line in enumerate(lines):
            if "Paperclip" not in line or (not is_doc and COMMENT.match(line)):
                continue
            hidden = {}
            def hide(m):
                key = f"\0{len(hidden)}\0"; hidden[key] = m.group(0); return key
            new, c = PAT.subn("Lighthouse", EXACT.sub(hide, line))
            for k, v in hidden.items():
                new = new.replace(k, v)
            if c:
                lines[i] = new; n += c
        if n:
            changed[f] = changed.get(f, 0) + n
            if APPLY:
                open(f, "w", encoding="utf-8").write("\n".join(lines))
    # 2. exact "Paperclip" labels in ui, server and cli
    for f in tracked(LABEL_SCOPES):
        if not f.endswith(CODE_EXT):
            continue
        try:
            lines = open(f, encoding="utf-8").read().split("\n")
        except Exception:
            continue
        n = 0
        for i, line in enumerate(lines):
            if EXACT.search(line) and not BLOCK.search(line) and not COMMENT.match(line):
                lines[i] = EXACT.sub(lambda m: m.group(1) + "Lighthouse" + m.group(1), line); n += 1
        if n:
            changed[f] = changed.get(f, 0) + n
            if APPLY:
                open(f, "w", encoding="utf-8").write("\n".join(lines))
    # 3. put back the lucide-react "Paperclip" icon (a code name, not text)
    if APPLY:
        for f in tracked(TEXT_SCOPES):
            if not f.endswith(CODE_EXT):
                continue
            try:
                s = open(f, encoding="utf-8").read()
            except Exception:
                continue
            o = s
            s = re.sub(r'import\s*(?:type\s*)?\{[^}]*\}\s*from\s*["\']lucide-react["\']', lambda m: m.group(0).replace("Lighthouse", "Paperclip"), s)
            s = re.sub(r"<Lighthouse(?=[\s/>])", "<Paperclip", s).replace("</Lighthouse>", "</Paperclip>")
            s = re.sub(r"\b(icon|Icon|assignIcon)(\s*[:=]\s*\{?\s*)Lighthouse\b", r"\1\2Paperclip", s)
            if s != o:
                open(f, "w", encoding="utf-8").write(s)
    print(("changed" if APPLY else "would change"), len(changed), "files,", sum(changed.values()), "places")


main()
