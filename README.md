<h2 align="center">
  PubSec-Fitness-Drive<br/>
  <a href="https://github.com/KingPaulus" target="_blank">King Paulus</a>
</h2>
<div align="center">
  <img alt="Demo" src="./images/doku/readme-img.png" />
</div>


<center>

[![forthebadge](https://forthebadge.com/images/badges/built-with-love.svg)](https://forthebadge.com) &nbsp;
[![forthebadge](https://forthebadge.com/images/badges/made-with-javascript.svg)](https://forthebadge.com) &nbsp;
[![forthebadge](https://forthebadge.com/images/badges/open-source.svg)](https://forthebadge.com) &nbsp;

</center>


Eine mobile-optimierte, progressive Web-App (PWA) für Fitness-Protokolle und Bodyweight-Training, inspiriert vom futuristischen Cyberpunk- / PubSec-Aesthetic (*Zenless Zone Zero*).

Die App wurde speziell für die Nutzung auf Smartphones (optimiert für **iPhone 15**) entwickelt. Sie kommt komplett **ohne Backend** aus und läuft direkt als performante, statische Web-Anwendung.

---

## 🚀 Features

- **Cyberpunk / Cyan-Glow Interface:** Hochwertiges, dunkles Sci-Fi-Theme mit custom Animationen und dem interaktiven "Core Drive" Button.
- **Duale Fortschrittsanzeige:** Visualisierung des Gesamtfortschritts über die komplette Trainingseinheit sowie des aktuellen Satz-Fortschritts.
- **Flexible Trainingstypen:**
    - **Satz-basierte Übungen (`reps`):** Unterstützung dynamischer Satzfolgen mit der Option, spontan einen 4. Extra-Satz hinzuzufügen.
    - **Zeit-basierte Übungen (`hold`):** Integrierter Countdown-Timer für statische Halte-Übungen (z. B. Plank, L-Sit) mit direktem Übergang in die Pause.
- **Dynamischer Pause-Modus:** Variable Pausenzeiten (60s / 90s) mit zufällig wechselnden Recovery-Screens.
- **PWA-Ready:** Kann direkt auf dem Home-Screen deines iPhones als App installiert werden.

---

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


## 🛠️ Anleitung: Neue Übungen & Programme hinzufügen

Das gesamte Training wird zentral über die Datei `js/programs.js` gesteuert. Du musst keine HTML-Dateien anpassen, um neue Programme oder Übungen hinzuzufügen.

### 1. Bilder ablegen
Lege das Bild für deine neue Übung im Ordner `public/` ab (z. B. `public/meine_uebung.png`).

### 2. Eintrag in `js/programs.js` anpassen
Öffne `js/programs.js` und erstelle ein neues Programm oder ergänze ein bestehendes


### Parameter-Erklärung für Übungen:

| Parameter | Typ | Beschreibung |
| :--- | :--- | :--- |
| `name` | String | Name der Übung (z. B. `"Liegestützen"`). |
| `target` | String | Anzeigetext für das Übungsziel (z. B. `"10 - 15 Wiederholungen"` oder `"20 Sekunden halten"`). |
| `type` | String | `"reps"` für Standard-Sätze oder `"hold"` für Zeit-Countdowns. |
| `sets` | Number | Anzahl der vorgesehenen Sätze (z. B. `3` oder `1`). |
| `allowOptional` | Boolean | `true`, wenn nach Satz 3 ein optinaler 4. Satz angeboten werden darf. |
| `holdSeconds` | Number | *(Nur bei `type: "hold"`)* Dauer des Timers in Sekunden. |
| `image` | String | Relativer Pfad zum Bild im `public/`-Ordner. |

---

## 🤖 KI-Unterstützung

Dieses Projekt wurde mit Unterstützung von **Google Gemini** & **Claude** (KI-gestützter Assistent) konzipiert, entwickelt und optimiert.

*PUBSEC SPECIAL OPERATIONS • NEW ERIDU DIVISION*