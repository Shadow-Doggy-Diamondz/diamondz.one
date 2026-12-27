#!/usr/bin/env bash
# Publishes the site to its server. The address is in ~/.diamondz-site-host, not in this public repo.
#   ./deploy.sh            shows what would change
#   ./deploy.sh --execute  publishes
set -euo pipefail; cd "$(dirname "$0")"
[ "${1:-}" = --execute ] && DRY=() || DRY=(--dry-run)
rsync -rlt --delete -i "${DRY[@]}" --chown=root:root --chmod=D755,F644 --exclude .git --exclude .gitignore --exclude README.md --exclude deploy.sh --exclude journal/src --exclude journal/build.py --exclude journal/release.py --exclude __pycache__ --exclude wallet-src \
  -e "ssh -i $HOME/.ssh/google_compute_engine -o BatchMode=yes -o ConnectTimeout=8" --rsync-path="sudo -n rsync" ./ "$(cat "$HOME/.diamondz-site-host"):/var/www/diamondz.one/"
