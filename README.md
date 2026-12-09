# WiFiDating Labor

Simulation von WiFiDating im Browser: Ablauf und Gefühl testen, bevor man real ins Café geht.
Alles nur im Arbeitsspeicher – kein Funk, kein Server, keine Platte.

**Öffnen:** `index.html` (oder GitHub Pages: Settings → Pages → Branch `main`, Ordner `/ (root)`).

## Was simuliert wird
- Handy nach den Entwürfen: Beitritt, Radar, Herzen, Chats, Profil, Einstellungen, Austritt
- Zone mit Bots (Verhalten: freundlich, langsam, schüchtern, Ghost, geht mitten im Chat, erwidert kein Herz)
- Zweites Handy (Lea) mit Abstands-Regler (Reichweite Kurz/Mittel/Weit)
- Störungen: Funk weg, App im Hintergrund (mit/ohne „Suche im Hintergrund")
- Szenarien, Zeitraffer (1×/5×/20×), Kennzahlen, Protokoll zum Kopieren
- Lauscher-Ansicht: was ein Funkscanner vor dem Herz sieht (wechselnde Kennung)

## Grenzen
Getestet wird Ablauf und Regeln, nicht die echte Funkstrecke (Wi-Fi Direct/BLE: Reichweite, Verbindungsaufbau).
Dafür braucht es später zwei echte Handys.

Dateien: `world.js` (Modell), `phone.js` (Handy-UI), `lab.js` (Steuerpanel), `labor.css`.
