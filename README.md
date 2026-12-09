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

## Zonen, Grüße, Support (Stand Workplan 8.12.)
- Zonenkarte Gandia (Café am Busbahnhof, Marktplatz, Beniopa Park) mit Zeitfenstern, Zone teilen, Zone vorschlagen (E-Mail-Entwurf)
- Tab „Zone": Zonen-Gruß schreiben (80 Zeichen, ein Gruß pro Person und Zone, 48 h, signiert), lesen, melden
- Zonen-Boten tragen Grüße zwischen Nachbarzonen (Szenario „Gandia")
- Team-Sperrliste blendet gemeldete Grüße aus; „+12 h" zeigt den Ablauf nach 48 h
- Support-Profil: feste Zeile oben in den Chats mit „Offiziell"-Zeichen, Name „Support" für Profile gesperrt, alles per E-Mail-Entwurf

## Berechtigungen & Fehlerfälle
- Drei Erklärseiten vor den Android-Dialogen (Geräte in der Nähe, Standort, Benachrichtigungen); Dialoge sind ein Nachbau
- Android 12 vs. 13+ umschaltbar: Auf 12 braucht Wi-Fi Direct den Standort, sonst Fehlerseite
- „Nicht zulassen": Zone nicht betretbar (Nähe), Zone von Hand gewählt (Standort ab 13), keine Benachrichtigungen; nach zweitem Nein „Systemeinstellungen öffnen"
- Wi-Fi aus, Bluetooth aus (langsamere Suche), kein Internet für Hilfeseiten, „Zonenliste veraltet" mit Aktualisieren

## Blockieren trotz wechselnder Kennung
- Die Funk-Kennung wechselt alle 20 s und wird aus einem geheimen Seed abgeleitet (Labor-Hash, kein echtes Krypto). Der Seed steht nie im Funk.
- **Stark:** Herz und Chat tragen den Seed zum Empfänger. Wer danach blockiert, erkennt die Person an jeder künftigen Kennung wieder.
- **Grob:** Ohne vorherigen Kontakt bleibt nur Avatar + Name + Altersgruppe. Wer eins davon ändert, taucht wieder auf.
- Die blockierte Person merkt nichts: Herzen und Nachrichten werden still verworfen.
- Umgehen geht mit „Kennung erneuern" (neues Profil im Funk). Das zählt das Labor unter „Blockierungen umgangen".

## Zone nicht erreichbar (Testregel)
Findet das Handy 30 s lang keine Gegenstelle, geht es zurück zur Zonenübersicht (im Labor abschaltbar).

## Besetzte Zone und GPS-Rückfrage
Max. 12 Personen pro Zone (Regler im Labor). Ist die Zone voll, zeigt das Handy "besetzt", die Wartezeit als Countdown mit Uhrzeit und lässt nur Zuschauen zu. Wer geht, hält seinen Platz 5 Minuten (Funkprobleme), für ihn selbst bleibt er reserviert. Szenario "Volles Café" startet besetzt.
GPS: nach dem Betreten gleicht das Handy den Standort ab und bleibt 15 Minuten aus. Dann fragt die App "Bist du noch hier?" (Ja / Neu bestimmen / Weg). Im Zonen-Tab steht, wann zuletzt und wann als Nächstes abgeglichen wird. Ohne Standort-Erlaubnis gibt es keinen GPS-Abgleich.

## Systemschrift
Labor-Schalter "Systemschrift" (Normal / 1,3× / 2×) skaliert alle Handy-Texte inkl. Zeilenhöhe, Feldhöhen bleiben fix. So sieht man, wo bei großer Android-Schrift etwas abgeschnitten wird oder umbricht. In der echten App `sp` statt `px` nutzen.

## Grenzen
Getestet wird Ablauf und Regeln, nicht die echte Funkstrecke (Wi-Fi Direct/BLE: Reichweite, Verbindungsaufbau).
Dafür braucht es später zwei echte Handys.

Dateien: `world.js` (Modell), `phone.js` (Handy-UI), `lab.js` (Steuerpanel), `labor.css`.
