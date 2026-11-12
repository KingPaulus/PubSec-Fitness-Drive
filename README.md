# PubSec Fitness Drive

Bodyweight-Workouts mit Pausen-Timer und Bildershow im PubSec-Terminal-Look.
Reines HTML5, CSS3 und Vanilla-JavaScript (ES-Module), keine Build-Tools.

## Lokal starten

Die App nutzt ES-Module und läuft deshalb nur über einen Server, nicht per Doppelklick.

```bash
cd PubSec-Fitness-Drive
python3 server.py
```

Dann `http://localhost:8000` öffnen. `server.py` ist `python3 -m http.server` mit zwei Extras:
unbekannte Adressen zeigen die Sci-Fi-Seite `404.html` (wie auf Vercel), und Dateien werden nicht
gecacht. Der normale Befehl `python3 -m http.server 8000` funktioniert weiterhin, zeigt bei
unbekannten Adressen aber Pythons schlichte Fehlerseite.

## Struktur

```text
PubSec-Fitness-Drive/
├── index.html               # Menü, Workout und Abschluss (Ansichten per Hash-Routing)
├── 404.html                 # Fehlerseite für unbekannte Adressen
├── manifest.webmanifest     # PWA-Installation
├── sw.js                    # Service Worker (Offline-Cache, Version in CACHE_VERSION)
├── server.py                # lokaler Server mit 404-Seite
├── vercel.json              # Cache-Header für Vercel
├── README.md
├── legal/
│   ├── impressum.html
│   ├── datenschutz.html
│   └── agb.html
├── css/style.css
├── fonts/
│   ├── fonts.css            # lokale @font-face-Definitionen
│   └── sf-pro/              # SF Pro als .woff2 / .woff
├── js/
│   ├── main.js              # Einstieg, Routing, Timer
│   ├── components.js        # UI-Bausteine, Footer, Bestätigungs-Banner
│   └── programs.js          # Trainingspläne
└── images/
    ├── exercises/           # Übungs- und Pausenbilder
    ├── hero/                # Startbild (960 x 960 px, wird als Quadrat gezeigt)
    └── icons/
```

## Rechtstexte bearbeiten

Die Texte stehen direkt in `legal/impressum.html`, `datenschutz.html` und `agb.html`,
zwischen den Kommentaren "TEXT BEARBEITEN". Alle Platzhalter in eckigen Klammern ersetzen.
Die Footer-Links stehen in `FOOTER_LINKS` in `js/components.js`.

## Neues Workout ergänzen

In `js/programs.js` einen weiteren `registerProgram({...})`-Block anfügen.
Bilder nach `images/exercises/` legen (WebP, 16:9, ca. 960 px breit).

## Deployment auf Vercel

Repository verbinden, kein Build-Befehl und kein Ausgabeordner nötig. Vercel liefert `404.html` automatisch für unbekannte Adressen.
Neue Dateien, die offline laufen sollen, in die Liste `ASSETS` in `sw.js` eintragen und `CACHE_VERSION` erhöhen.
