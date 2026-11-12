#!/usr/bin/env python3
"""
Lokaler Entwicklungsserver, Ersatz für `python3 -m http.server`.

Unterschied: Unbekannte Adressen zeigen die Sci-Fi-Seite 404.html (wie auf Vercel)
statt der schlichten Fehlerseite von Python. Dateien werden nie gecacht,
Änderungen sind nach einem Reload sofort sichtbar.

Start:  python3 server.py          (Port 8000)
        python3 server.py 3000     (anderer Port)
"""
import http.server
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def list_directory(self, path):
        # Ordner ohne index.html (z. B. /css/) wie unbekannte Adressen behandeln
        self.send_error(404)
        return None

    def send_error(self, code, message=None, explain=None):
        if code == 404:
            try:
                with open(os.path.join(ROOT, "404.html"), "rb") as f:
                    body = f.read()
            except OSError:
                return super().send_error(code, message, explain)
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)
            return
        super().send_error(code, message, explain)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    with http.server.ThreadingHTTPServer(("", port), Handler) as server:
        print(f"PubSec Fitness Drive läuft auf http://localhost:{port}  (Beenden mit Strg+C)")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nServer beendet.")
