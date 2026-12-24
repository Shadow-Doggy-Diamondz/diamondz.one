#!/usr/bin/env python3
"""Releases scheduled zChain Journal articles (owner 12-24 build-up: one article a day). Run every 15 min by Temporal
(vm-cron-journal-release). When an article's "publish:" time has passed and its page doesn't exist yet: rebuild the
journal (pages, cards, feed, homepage band) and deploy the site to /var/www/diamondz.one. Does nothing otherwise.
Run: python3 journal/release.py [--execute]"""
import os, re, subprocess, sys
from datetime import datetime, timezone
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.dirname(HERE)
EXECUTE = "--execute" in sys.argv
now = datetime.now(timezone.utc)
due = []
for f in sorted(os.listdir(os.path.join(HERE, "src"))):
    if not f.endswith(".md"): continue
    head = open(os.path.join(HERE, "src", f), encoding="utf-8").read().split("\n---\n", 1)[0]
    meta = dict(l.split(": ", 1) for l in head.splitlines()[1:] if ": " in l)
    if not meta.get("publish"): continue
    at = datetime.fromisoformat(meta["publish"].replace("Z", "+00:00"))
    page = os.path.join(HERE, meta["slug"], "index.html")
    print(f"{meta['slug']}: {'due' if at <= now and not os.path.exists(page) else 'live' if os.path.exists(page) else 'scheduled ' + meta['publish']}")
    if at <= now and not os.path.exists(page): due.append(meta["slug"])
if not due: sys.exit(0)
if not EXECUTE: print("would release", due); sys.exit(0)
subprocess.run([sys.executable, os.path.join(HERE, "build.py")], check=True, cwd=SITE)
subprocess.run(["sudo", "-n", "rsync", "-a", "--delete", "--exclude", ".git", "--exclude", ".gitignore", "--exclude", "README.md",
                "--exclude", "journal/src", "--exclude", "journal/build.py", "--exclude", "journal/release.py", "--exclude", "__pycache__",
                "--exclude", "wallet-src", SITE + "/", "/var/www/diamondz.one/"], check=True)
print("released", due)
