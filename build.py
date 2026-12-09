"""Builds the public pages from src/pages/*.html with one shared header and footer.
Every page is plain HTML, so search engines and AI search can read it without running JavaScript
(the current Canva site shows them only its title).

  python build.py        -> writes index.html, programs.html, fight-training.html, about.html, book.html

dashboard.html is hand-written (coach side, not indexed) and is not touched.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src" / "pages"

SITE = "https://hanzala-musa.vercel.app"  # demo address; set back to https://hanzalamusa.com at launch

MARK = '<img class="mark" src="img/hm-mark.png" width="209" height="240" alt="">'

WA_ICON = ('<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.6.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.7-1.3.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .2-1.2c-.1-.2-.3-.2-.5-.3Z"/></svg>')

NAV = [("programs.html", "Programs"), ("fight-training.html", "Fight training"), ("about.html", "About"), ("contact.html", "Contact")]

HEAD = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="robots" content="noindex, nofollow"><!-- demo only: remove at launch -->
<link rel="canonical" href="{site}/{canon}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{site}/img/og.jpg">
<meta name="theme-color" content="#06070C">
<link rel="icon" type="image/png" href="img/hm-mark-64.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/site.css">{extra_css}
{schema}
</head>
<body class="{body_class}">
<div class="demo-strip">Demo by Experius for Hanzala Musa · sample content and data, not live · items marked <span style="background:#141414;color:#F5C451;border-radius:4px;padding:0 5px">to confirm</span> need your answer · <a href="dashboard.html">Coach dashboard (demo)</a></div>
<header class="site-head">
  <div class="wrap">
    <a class="brand" href="index.html" aria-label="Hanzala Musa, home">{mark}Hanzala Musa</a>
    <button class="menu-btn" aria-expanded="false" aria-controls="nav" aria-label="Menu"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
    <nav class="nav" id="nav" aria-label="Main">{nav}<a class="btn sm" href="book.html">Book a free trial</a></nav>
  </div>
</header>
<main id="main">
"""

FOOT = """</main>
<footer class="site-foot">
  <div class="wrap">
    <div class="cols">
      <div>
        <a class="brand" href="index.html">{mark}Hanzala Musa</a>
        <p style="margin-top:12px;max-width:42ch">Certified personal trainer and kickboxing coach in Dhaka. Fat loss, strength and mobility, coached in person or online.</p>
        <p class="small">In person at <span class="tbc">[Gym name], Dhaka</span></p>
      </div>
      <div>
        <h4>Train</h4>
        <ul>
          <li><a href="programs.html#fat-loss">Round 1 · Fat loss</a></li>
          <li><a href="programs.html#build-muscle">Round 2 · Build muscle</a></li>
          <li><a href="programs.html#mobility">Round 3 · Mobility</a></li>
          <li><a href="fight-training.html">Kickboxing and Muay Thai</a></li>
          <li><a href="programs.html#online">Online coaching</a></li>
          <li><a href="book.html">Book a free trial</a></li>
        </ul>
      </div>
      <div>
        <h4>Follow</h4>
        <ul>
          <li><a href="https://www.facebook.com/HanzalaMusa" rel="noopener">Facebook</a></li>
          <li><a href="https://www.instagram.com/hanzala.musa/" rel="noopener">Instagram</a></li>
          <li><a href="https://www.tiktok.com/@flex.with.hanz" rel="noopener">TikTok · Flex with Hanz</a></li>
          <li><a href="https://www.youtube.com/@flexwithhanz" rel="noopener">YouTube</a></li>
          <li><a href="https://www.linkedin.com/in/hanzala-musa-965591176" rel="noopener">LinkedIn</a></li>
          <li><a href="contact.html">All contact details</a></li>
          <li><a href="mailto:kmhanzala@gmail.com"><span class="tbc">kmhanzala@gmail.com</span></a></li>
        </ul>
      </div>
    </div>
    <p class="legal">© 2026 Hanzala Musa · <a href="book.html#privacy">How your details are used</a> · Demo built by Experius (experius.xyz), not the live site.</p>
  </div>
</footer>
<div class="mob-cta">
  <a class="btn" href="book.html">Book a free trial</a>
  <a class="btn wa" href="https://wa.me/8801628002811?text=Hi%20Hanzala%2C%20I%27d%20like%20to%20ask%20about%20training." aria-label="Message on WhatsApp">{wa}</a>
</div>
<script src="js/site.js"></script>{extra_js}
</body>
</html>
"""

PAGES = {
    "index": ("Hanzala Musa · Personal Trainer and Kickboxing Coach in Dhaka",
              "Certified personal trainer and kickboxing coach in Dhaka. Fat loss, strength, mobility and fight training, in person or online. Book a free trial session.",
              "", "home"),
    "programs": ("Programs · Fat Loss, Muscle, Mobility and Online Coaching · Hanzala Musa",
                 "Three rounds of coaching: fat loss without crash diets, structured strength training, and mobility work. In person in Dhaka or online.",
                 "programs.html", "programs"),
    "fight-training": ("Kickboxing and Muay Thai Training in Dhaka · Hanzala Musa",
                       "Learn kickboxing and Muay Thai basics with a certified coach in Dhaka. One-to-one or in a small class. No experience needed.",
                       "fight-training.html", "fight"),
    "about": ("About Hanzala Musa · Certified Personal Trainer (ISSA, NASM CES)",
              "Hanzala Musa is a Dhaka-based personal trainer and kickboxing coach, certified by ISSA, NASM (CES) and FITM Malaysia.",
              "about.html", "about"),
    "contact": ("Contact Hanzala Musa · Personal Trainer in Dhaka",
                "WhatsApp, email and socials for Hanzala Musa, certified personal trainer and kickboxing coach in Dhaka. Your first session is free.",
                "contact.html", "contact"),
    "book": ("Book a Free Trial Session · Hanzala Musa",
             "Pick a session, choose a time, and tell Hanzala about your goal. Confirmation by WhatsApp.",
             "book.html", "book"),
}

SCHEMA = """<script type="application/ld+json">
{"@context":"https://schema.org","@type":"ProfessionalService","name":"Hanzala Musa","description":"Certified personal trainer and kickboxing coach in Dhaka.",
 "url":"https://hanzalamusa.com/","image":"https://hanzalamusa.com/img/tank.webp","areaServed":"Dhaka, Bangladesh",
 "address":{"@type":"PostalAddress","addressLocality":"Dhaka","addressCountry":"BD"},
 "founder":{"@type":"Person","name":"Hanzala Musa","jobTitle":"Certified Personal Trainer","hasCredential":["ISSA Certified Personal Trainer","NASM Corrective Exercise Specialist"]},
 "sameAs":["https://www.facebook.com/HanzalaMusa","https://www.instagram.com/hanzala.musa/","https://www.tiktok.com/@flex.with.hanz","https://www.youtube.com/@flexwithhanz"]}
</script>"""


def build():
    for name, (title, desc, canon, key) in PAGES.items():
        body = (SRC / f"{name}.html").read_text(encoding="utf-8")
        extra_css = extra_js = ""
        c = re.search(r"<!--css:(.*?)-->", body)
        if c:
            extra_css = "".join(f'\n<link rel="stylesheet" href="css/{f.strip()}">' for f in c.group(1).split(","))
        m = re.search(r"<!--js:(.*?)-->", body)
        if m:
            extra_js = "".join(f'\n<script src="js/{f.strip()}"></script>' for f in m.group(1).split(","))
        nav = "".join(
            f'<a href="{href}"{" aria-current=page" if href.startswith(name) else ""}>{label}</a>' for href, label in NAV)
        html = HEAD.format(title=title, desc=desc, site=SITE, canon=canon, extra_css=extra_css,
                           schema=SCHEMA if name == "index" else "", body_class=f"page-{key}", mark=MARK, nav=nav)
        html += body + FOOT.format(mark=MARK, wa=WA_ICON, extra_js=extra_js)
        (ROOT / f"{name}.html").write_text(html, encoding="utf-8")
        print("wrote", f"{name}.html")


if __name__ == "__main__":
    build()
