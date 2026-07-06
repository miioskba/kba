# Wohnmobile-Webgrafik

Diese Komponente bildet die PowerPoint-Grafik als Website-Grafik nach.
Sie nutzt keine externen Libraries und kann per iframe eingebettet werden.

## Dateien

- `index.html` – Grafik/Markup
- `styles.css` – Layout und Design
- `script.js` – Berechnungen und SVG-Charts
- `monate.csv` – monatliche Werte 2025/2026
- `trend.csv` – 6-Jahres-Trend inkl. 12M-Wert

## Monatlich a ktualisieren

In `monate.csv` einfach den neuen Monatswert eintragen.
Beispiel für Juni:

```csv
monat,wert_2025,wert_2026
Jun,8000,9000
```

Die Grafik erkennt automatisch den letzten Monat, in dem `wert_2026` gefüllt ist.
Solange Juni leer ist, bleibt die Grafik bei Mai.

## Einbindung auf der Website

Ordner auf den Webserver laden, z. B. nach `/wohnmobile-grafik/`.
Dann einbetten:

```html
<iframe src="/wohnmobile-grafik/index.html" width="100%" height="760" style="border:0;" loading="lazy"></iframe>
```

## Lokal testen

Nicht einfach per Doppelklick öffnen, weil `fetch()` lokale CSV-Dateien oft blockiert.
In dem Ordner einen kleinen lokalen Server starten:

```bash
python3 -m http.server 8000
```

Dann im Browser öffnen:

```text
http://localhost:8000
```
