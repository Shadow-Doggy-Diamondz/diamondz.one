# diamondz.one — zChain home

Static page (no build). Live at https://diamondz.one, served by nginx on the hyperliquid VM
(`/etc/nginx/sites-available/diamondz.one.conf`, root `/var/www/diamondz.one`, Let's Encrypt cert via `/var/www/_acme`).

Deploy: `python3 journal/build.py` then `sudo rsync -a --delete --exclude .git --exclude .gitignore --exclude README.md --exclude journal/src --exclude journal/build.py --exclude journal/release.py --exclude __pycache__ --exclude wallet-src ~/sites/diamondz.one/ /var/www/diamondz.one/`

DNS (Cloudflare zone diamondz.one, SSL mode Full): only the apex A record points here (proxied). MX and TXT records
(Google + Cloudflare Email Routing) must not be touched. www is a CNAME to the apex and redirects to it.

Facts on the page (verified 2026-12-20): see the receipts in index.html. Re-check them after any deploy.
