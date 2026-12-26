#!/usr/bin/env python3
"""Builds the zChain Journal: journal/src/*.md -> journal/<slug>/index.html, journal/index.html, journal/feed.xml,
and a 1200x630 share card per article (journal/<slug>/card.png, rendered with headless Chromium).

Markdown kept to what the articles use: front matter, ## headings, paragraphs, "- " lists, **bold**, [links](url).
Run: python3 journal/build.py [--no-cards]
"""
import html, os, re, subprocess, sys, tempfile
from datetime import date
from email.utils import format_datetime
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = "https://diamondz.one"
CHROME = os.path.expanduser("~/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome")

def curly(s):
    s = re.sub(r"(\w)'(\w)", "\\1’\\2", s)
    s = re.sub(r"(\w)'(\s|$|[.,;:!?)])", "\\1’\\2", s)
    s = re.sub(r'"([^"\n]+)"', "“\\1”", s)
    return s

def inline(s):
    parts = re.split(r"(\[[^\]]+\]\([^)\s]+\))", s)
    s = "".join(p if p.startswith("[") and "](" in p else curly(p) for p in parts)
    s = re.sub(r"\[([^\]]+)\]", lambda m: "[" + curly(m.group(1)) + "]", s)
    s = html.escape(s, quote=False)
    s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
    def link(m):
        text, url = m.group(1), m.group(2)
        ext = url.startswith("http") and not url.startswith(SITE)
        return f'<a href="{html.escape(url)}"' + (' rel="noopener"' if ext else "") + f">{text}</a>"
    return re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", link, s)

def parse(path):
    raw = open(path, encoding="utf-8").read()
    m = re.match(r"---\n(.*?)\n---\n(.*)", raw, re.S)
    meta = {k: (curly(v) if k in ("title", "dek") else v) for k, v in (l.split(": ", 1) for l in m.group(1).splitlines())}
    blocks, out, lst = m.group(2).strip().split("\n\n"), [], None
    for b in blocks:
        b = b.strip()
        if b.startswith("## "):
            out.append(f"<h2>{inline(b[3:])}</h2>")
        elif all(l.startswith("- ") for l in b.splitlines()):
            out.append("<ul>" + "".join(f"<li>{inline(l[2:])}</li>" for l in b.splitlines()) + "</ul>")
        elif re.fullmatch(r"\[[^\]]+\]\([^)\s]+\)", b):
            t, u = re.match(r"\[([^\]]+)\]\(([^)\s]+)\)", b).groups()
            out.append(f'<p class="cta"><a class="btn" href="{html.escape(u)}">{html.escape(t)} →</a></p>')
        else:
            out.append(f"<p>{inline(' '.join(b.splitlines()))}</p>")
    meta["body"] = "\n".join(out)
    meta["words"] = len(re.sub(r"<[^>]+>", " ", meta["body"]).split())
    return meta

FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,500;1,9..144,300;1,9..144,400&family=Geist:wght@400;500;600&display=swap" rel="stylesheet">'
ICON = "<link rel=\"icon\" href=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 170'%3E%3Cpath d='M48 8h104l44 46-96 108L4 54z' fill='%232a1846'/%3E%3C/svg%3E\">"
CSS = """:root{color-scheme:light;--paper:#ede7f3;--ink:#2a1846;--deep:#160a28;--ember:#ff7a3d;--mute:#5b4b73;--line:#cbbfd9}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.65 Geist,system-ui,sans-serif}
a{color:inherit}a:focus-visible,.btn:focus-visible{outline:3px solid var(--ember);outline-offset:3px}
nav{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:22px max(5vw,16px);border-bottom:1px solid var(--line)}
nav .brand{font:italic 400 28px/1 Fraunces,Georgia,serif;text-decoration:none}nav .links{display:flex;gap:26px;flex-wrap:wrap}
nav .links a{text-decoration:none;font-weight:500;font-size:15px}nav .links a:hover,nav .links a[aria-current]{text-decoration:underline;text-underline-offset:4px}
.btn{display:inline-flex;align-items:center;min-height:46px;padding:0 22px;background:var(--ink);color:var(--paper);text-decoration:none;font-weight:600;font-size:15px;border-radius:2px}
.kick{font:500 12px ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.1em;text-transform:uppercase;color:#b4471a}
article{max-width:720px;margin:0 auto;padding:clamp(48px,8vw,112px) max(5vw,16px) 96px}
article h1{font:300 clamp(44px,6.2vw,84px)/1 Fraunces,Georgia,serif;letter-spacing:-.03em;margin:18px 0 24px}
.dek{font:italic 300 clamp(20px,2.2vw,25px)/1.45 Fraunces,Georgia,serif;color:var(--mute);margin:0 0 28px}
.by{display:flex;gap:18px;flex-wrap:wrap;font-size:14px;color:var(--mute);padding:14px 0;border-block:1px solid var(--line);margin-bottom:44px}
article h2{font:400 clamp(26px,2.8vw,34px)/1.15 Fraunces,Georgia,serif;letter-spacing:-.01em;margin:52px 0 14px}
article p{margin:0 0 20px}article ul{margin:0 0 24px;padding:0;list-style:none;border-top:1px solid var(--line)}
article li{padding:12px 0 12px 22px;border-bottom:1px solid var(--line);position:relative}
article li::before{content:"";position:absolute;left:0;top:22px;width:8px;height:8px;background:var(--ember)}
article p a,article li a{text-decoration-color:var(--ember);text-underline-offset:3px;overflow-wrap:anywhere}
.cta{margin-top:40px}.more{border-top:1px solid var(--line);margin-top:72px;padding-top:28px}
.more h3{font:italic 400 22px Fraunces,serif;margin:0 0 12px}.more a{display:block;padding:10px 0;font:400 22px/1.25 Fraunces,serif;text-decoration:none}
.more a:hover{color:var(--ember)}
.list{max-width:1240px;margin:0 auto;padding:clamp(48px,8vw,112px) max(5vw,16px) 96px}
.list h1{font:300 clamp(56px,8vw,128px)/.95 Fraunces,Georgia,serif;letter-spacing:-.035em;margin:0 0 18px}
.list .lede{max-width:560px;color:var(--mute);margin:0 0 56px;font-size:18px}
.entries{border-top:1.5px solid var(--ink)}
.entry{display:grid;grid-template-columns:160px minmax(0,1fr) 120px;gap:32px;padding:30px 0;border-bottom:1px solid var(--line);text-decoration:none}
.entry time,.entry .rt{font:500 12px ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--mute);padding-top:10px}
.entry .rt{text-align:right}.entry b{display:block;font:300 clamp(30px,3.4vw,46px)/1.05 Fraunces,serif;letter-spacing:-.02em}
.entry p{margin:10px 0 0;color:var(--mute);max-width:680px}.entry:hover b{color:var(--ember)}
.press{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:48px;margin-top:88px;padding-top:28px;border-top:1px solid var(--line)}
.press h2{font:400 30px/1.1 Fraunces,serif;margin:0 0 12px}.press p{margin:0 0 12px;color:var(--mute)}
footer{padding:28px max(5vw,16px);border-top:1px solid var(--line);font-size:14px;color:var(--mute);display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
@media(max-width:760px){.entry{grid-template-columns:minmax(0,1fr);gap:8px}.entry .rt{text-align:left;padding-top:0}.press{grid-template-columns:minmax(0,1fr)}}"""

def nav(cur):
    return f'<nav><a class="brand" href="/">zChain</a><div class="links"><a href="/#products">Products</a><a href="/build/">Build</a><a href="/journal/"{" aria-current=\"page\"" if cur else ""}>Journal</a><a href="/#receipts">Receipts</a><a href="#docs">Docs</a></div></nav>'

# One footer menu for the whole site. main() writes it into every page in FOOT_PAGES, between the foot markers.
GB = "https://diamondzshadowmovies.gitbook.io"
FOOT_COLS = [
    ("Docs", [("Build on zChain", "/build/"), ("Run a validator", "/build/validator/"), ("Doggy Diamondz docs", f"{GB}/doggy-diamondz/"),
              ("Contract addresses", f"{GB}/doggy-diamondz/reference/contract-addresses"), ("Solidara papers", f"{GB}/solidara-papers/"),
              ("Crypto 4 A Cause papers", f"{GB}/crypto-4-a-cause/")]),
    ("Testnet", [("Explorer", "https://explorer.diamondz.one"), ("Test coins", "/build/#faucet"), ("ID Pass", "/id/"), ("The Cut", "/cut/"), ("Rewards", "/cut/rewards/")]),
    ("Products", [("Doggy Diamondz Dex", "https://dex.diamondz.one"), ("Doggy Diamondz Vault", "https://vault.diamondz.one"), ("Solidara", "https://solidara.live"),
                  ("Crypto 4 A Cause", "https://crypto4ac.com"), ("ShadowTV", "https://shadowtv.diamondz.one")]),
    ("zChain", [("Journal", "/journal/"), ("Press", "/journal/#press"), ("X", "https://x.com/DiamondzShadoM"), ("Email", "mailto:labz@diamondz.one"), ("Studio", "https://diamondzshadow.net")]),
]
FOOT_CSS = """.ft{flex:1 0 100%;grid-column:1/-1;display:grid;grid-template-columns:1.35fr repeat(3,1fr);gap:32px 28px;padding:36px 0 30px;font-family:inherit;font-size:15px;line-height:1.4;text-align:left}
.ft b{display:block;font-weight:600;font-size:15px;margin:0 0 8px}.ft a{display:block;padding:5px 0;color:inherit;text-decoration:none}.ft a:hover,.ft a:focus-visible{text-decoration:underline;text-underline-offset:4px}
#docs{scroll-margin-top:90px}@media(max-width:760px){.ft{grid-template-columns:repeat(2,minmax(0,1fr))}.ft a{padding:11px 0}}"""
FOOT_MENU = "<!-- foot:start --><style>" + FOOT_CSS + '</style><div class="ft" role="navigation" aria-label="Footer">' + "".join(
    f'<div{" id=docs" if h == "Docs" else ""}><b>{h}</b>' + "".join(f'<a href="{u}"{" rel=noopener" if u.startswith("http") else ""}>{t}</a>' for t, u in ls) + "</div>"
    for h, ls in FOOT_COLS) + "</div><!-- foot:end -->"
FOOT_PAGES = ["index.html", "build/index.html", "build/validator/index.html", "cut/index.html", "cut/rewards/index.html", "id/index.html"]
FOOT = f'<footer>{FOOT_MENU}<span>zChain · Doggy Diamondz · Solidara · Crypto 4 A Cause</span><span><a href="/journal/feed.xml">RSS</a> · <a href="https://x.com/DiamondzShadoM" rel="noopener">@DiamondzShadoM</a></span></footer>'

def human(d):
    y, m, dd = map(int, d.split("-"))
    return date(y, m, dd).strftime("%B %-d, %Y")

def head(title, desc, url, img, kind):
    t, d = html.escape(title), html.escape(desc)
    return f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{t}</title><meta name="description" content="{d}"><link rel="canonical" href="{url}">
<meta property="og:type" content="{kind}"><meta property="og:url" content="{url}"><meta property="og:title" content="{t}"><meta property="og:description" content="{d}">
<meta property="og:image" content="{img}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:site" content="@DiamondzShadoM">
<link rel="alternate" type="application/rss+xml" title="zChain Journal" href="{SITE}/journal/feed.xml">{ICON}{FONTS}<style>{CSS}</style></head><body>"""

def card_html(a):
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8">{FONTS}<style>
body{{margin:0;width:1200px;height:630px;background:#ede7f3;color:#2a1846;font-family:Geist,sans-serif;position:relative;overflow:hidden}}
.k{{position:absolute;left:72px;top:64px;font:500 18px ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;color:#ff7a3d}}
h1{{margin:0;font:300 86px/1 Fraunces,serif;letter-spacing:-.03em}}
.t{{position:absolute;left:72px;top:112px;width:1000px}}.d{{margin:26px 0 0;width:860px;font:italic 300 30px/1.35 Fraunces,serif;color:#5b4b73}}
.b{{position:absolute;left:72px;bottom:58px;font:italic 400 34px Fraunces,serif}}.b span{{font:500 18px Geist,sans-serif;color:#5b4b73;margin-left:18px;font-style:normal}}
svg{{position:absolute;right:64px;bottom:52px}}.bar{{position:absolute;left:0;right:0;bottom:0;height:14px;background:#ff7a3d}}
</style></head><body><div class="k">{html.escape(a['kicker'])}</div><div class="t"><h1>{html.escape(a['title'])}</h1><p class="d">{html.escape(a['dek'])}</p></div>
<div class="b">zChain Journal<span>diamondz.one/journal</span></div>
<svg width="120" height="102" viewBox="0 0 200 170"><path d="M48 8h104l44 46-96 108L4 54z" fill="#2a1846"/></svg><div class="bar"></div></body></html>"""

def render_card(a, out):
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False) as f:
        f.write(card_html(a)); tmp = f.name
    subprocess.run([CHROME, "--headless=new", "--no-sandbox", "--hide-scrollbars", "--window-size=1200,630",
                    "--virtual-time-budget=4000", f"--screenshot={out}", "file://" + tmp],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=60)
    os.unlink(tmp)

def stamp_footers():
    for f in FOOT_PAGES:
        p = os.path.join(os.path.dirname(ROOT), f)
        try: s = open(p, encoding="utf-8").read()
        except OSError as e: print(f"WARNING {f}: {e}; footer skipped"); continue
        n, k = re.subn(r"<!-- foot:start -->.*?<!-- foot:end -->", lambda _: FOOT_MENU, s, flags=re.S)
        if k != 1: print(f"WARNING {f}: expected one foot marker pair, found {k}; footer left as is"); continue  # never block an article
        if n != s: open(p, "w", encoding="utf-8").write(n)

def main():
    stamp_footers()
    cards = "--no-cards" not in sys.argv
    arts = sorted((parse(os.path.join(ROOT, "src", f)) for f in os.listdir(os.path.join(ROOT, "src")) if f.endswith(".md")),
                  key=lambda a: (a["date"], a["title"]), reverse=True)
    # scheduled articles ("publish: 2026-12-25T18:00:00Z") stay out of the site until that time (journal-release.py)
    now = datetime.now(timezone.utc)
    arts = [a for a in arts if not a.get("publish") or datetime.fromisoformat(a["publish"].replace("Z", "+00:00")) <= now]
    for a in arts:
        d = os.path.join(ROOT, a["slug"]); os.makedirs(d, exist_ok=True)
        url, img = f"{SITE}/journal/{a['slug']}/", f"{SITE}/journal/{a['slug']}/card.png"
        mins = max(1, round(a["words"] / 230))
        others = "".join(f'<a href="/journal/{o["slug"]}/">{html.escape(o["title"])}</a>' for o in arts if o is not a)
        page = head(a["title"] + " · zChain Journal", a["dek"], url, img, "article") + nav(True) + f"""
<article><div class="kick">{html.escape(a['kicker'])}</div><h1>{html.escape(a['title'])}</h1><p class="dek">{html.escape(a['dek'])}</p>
<div class="by"><span>zChain Journal</span><time datetime="{a['date']}">{human(a['date'])}</time><span>{mins} min read</span></div>
{a['body']}
<div class="more"><h3>More from the Journal</h3>{others}<a href="/journal/">All articles →</a></div></article>{FOOT}</body></html>"""
        open(os.path.join(d, "index.html"), "w", encoding="utf-8").write(page)
        if cards: render_card(a, os.path.join(d, "card.png"))
    rows = "".join(f'<a class="entry" href="/journal/{a["slug"]}/"><time datetime="{a["date"]}">{human(a["date"])}</time><div><span class="kick">{html.escape(a["kicker"])}</span><b>{html.escape(a["title"])}</b><p>{html.escape(a["dek"])}</p></div><span class="rt">{max(1, round(a["words"]/230))} min read</span></a>' for a in arts)
    idx = head("Journal · zChain", "Articles from zChain: Doggy Diamondz, Solidara and Crypto 4 A Cause, what we built, how it works and what it costs.",
               f"{SITE}/journal/", f"{SITE}/og.png", "website") + nav(True) + f"""
<main class="list"><h1>Journal</h1><p class="lede">What we built on zChain, how it works, what it costs and where it stands, written by the people who run it. Every claim points at a contract you can check.</p>
<div class="entries">{rows}</div>
<section class="press" id="press"><div><h2>For press</h2><p>Writing about Doggy Diamondz, Solidara or Crypto 4 A Cause? Ask us for figures, screenshots or an interview, and we'll answer with the contract addresses behind every number.</p><p>Email <a href="mailto:labz@diamondz.one">labz@diamondz.one</a> or message <a href="https://x.com/DiamondzShadoM" rel="noopener">@DiamondzShadoM on X</a>.</p></div>
<div><h2>Fact sheet</h2><p>zChain runs three products: Doggy Diamondz (baskets, bonds, Launch and Lockz on Arbitrum, Base and Robinhood Chain), Solidara (tokenized real assets with live checks) and Crypto 4 A Cause (giving on Arbitrum). Every contract is published and verified; the list is on the <a href="/#receipts">homepage</a>.</p></div></section>
</main>{FOOT}</body></html>"""
    open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8").write(idx)
    def rfc(d):
        y, m, dd = map(int, d.split("-")); return format_datetime(datetime(y, m, dd, 12, tzinfo=timezone.utc))
    items = "".join(f"<item><title>{html.escape(a['title'])}</title><link>{SITE}/journal/{a['slug']}/</link><guid>{SITE}/journal/{a['slug']}/</guid><pubDate>{rfc(a['date'])}</pubDate><description>{html.escape(a['dek'])}</description></item>" for a in arts)
    open(os.path.join(ROOT, "feed.xml"), "w", encoding="utf-8").write(f'<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel><title>zChain Journal</title><link>{SITE}/journal/</link><description>Articles from zChain</description>{items}</channel></rss>')
    home = os.path.join(ROOT, "..", "index.html"); hs = open(home, encoding="utf-8").read()
    band = "".join(f'<a class="jrpost" href="/journal/{a["slug"]}/"><time datetime="{a["date"]}">{human(a["date"])}</time><b>{html.escape(a["title"])}</b><p>{html.escape(a["dek"])}</p><span>Read →</span></a>' for a in arts[:3])
    new = re.sub(r"(<!-- journal:start -->).*?(<!-- journal:end -->)", lambda m: m.group(1) + band + m.group(2), hs, flags=re.S)
    if new != hs: open(home, "w", encoding="utf-8").write(new)
    print("built", len(arts), "articles:", ", ".join(a["slug"] for a in arts))

if __name__ == "__main__":
    main()
