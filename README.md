# LPLABS.de – Website

Statische Website von **LPLABS** (Indie App-Studio für Android), gehostet über GitHub Pages + Cloudflare.
Reines HTML/CSS/JS – kein Framework, kein Build-Schritt nötig.

**Live:** https://lplabs.de · **Kontakt:** support@lplabs.de

## Features

- Dark-Design mit Logo-Gelb, Fonts selbst gehostet (DSGVO-freundlich, keine externen Requests)
- 3D-Zahnräder im Hero (Three.js, reagiert auf Maus, Scrollen und Klick/Tippen)
- Scroll-Animationen, Custom Cursor, Magnet-Buttons, 3D-Tilt-Karten, Lauftext, Zähler
- Eigene Unterseite pro App mit interaktivem Handy-Mockup und Screenshot-Galerie
- Deutsch/Englisch-Umschaltung (wird im Browser gemerkt)
- Seitenübergreifende Übergänge (View Transitions), eigene 404-Seite
- SEO: Meta-/OpenGraph-Tags, JSON-LD, `sitemap.xml`, `robots.txt`
- Respektiert „Bewegung reduzieren“ des Systems

## Struktur

```
index.html              Startseite (Hero, Apps, Studio, Roadmap, Kontakt)
apps/oily.html          App-Seite AutoTracker & Serviceheft-Oily
apps/clicky-piston.html App-Seite Clicky Piston
apps/merge-garden.html  App-Seite Merge Garden
impressum.html          Impressum
datenschutz.html        Datenschutzerklärung (DE) – URL für Google Play, nicht ändern!
privacy.html            Privacy Policy (EN)
404.html                Fehlerseite
app-ads.txt             AdMob – muss im Root bleiben
CNAME                   Domain für GitHub Pages
assets/css/main.css     Komplettes Design
assets/js/main.js       Alle Interaktionen
assets/js/i18n.js       Englische Texte
assets/js/hero-gears.js 3D-Zahnräder (gebündelt aus src/hero-gears.src.js)
assets/img/             Icons (WebP), Favicons, OG-Bild, Screenshots
fonts/                  Inter, Unbounded, JetBrains Mono (SIL OFL)
```

## Häufige Änderungen

**Screenshots hinzufügen**
1. Bilder (Hochformat, ideal 1080×2340, WebP oder PNG) nach `assets/img/screens/<app>/` legen, z. B. `01.webp`.
2. In der App-Seite (z. B. `apps/clicky-piston.html`) das Attribut ergänzen:
   `data-screens="01.webp,02.webp,03.webp"`.
   Ohne Einträge zeigt die Galerie Platzhalter.

**Texte ändern**
- Deutsch steht direkt im HTML.
- Englisch steht in `assets/js/i18n.js` unter demselben Schlüssel (`data-i18n="..."`).

**App ist live (Badge „Bald verfügbar“ → „Live“)**
- Auf der Startseite und der App-Seite `badge badge-soon` → `badge badge-live` setzen und den Text anpassen.
- Button-Text „Im Play Store öffnen (nur Tester)“ → „Im Play Store herunterladen“ (`data-i18n="btn.store"`).
- Hinweis `tester-note` auf der App-Seite entfernen.

**Navigation/Footer** sind in jeder HTML-Datei enthalten – Änderungen dort in allen Dateien vornehmen.

## Lokal ansehen

```bash
python -m http.server 8000
# dann http://localhost:8000 öffnen
```

## 3D-Hero neu bauen (nur bei Änderungen an `src/hero-gears.src.js`)

```bash
npm i three esbuild
npx esbuild src/hero-gears.src.js --bundle --format=esm --minify --outfile=assets/js/hero-gears.js
```

## Lizenz

Code: GPL-3.0 – siehe [LICENSE](LICENSE). Fonts: SIL Open Font License (siehe `fonts/`).
