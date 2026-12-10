# Zonenliste (Schema und Beispiel)

`zones.schema.json` beschreibt das Format, `zones.example.json` ist die Beispieldatei für Gandia (Plan 7, A4 und 3.5).
**Die Koordinaten sind Beispielwerte.** Vor der Veröffentlichung jede Zone vor Ort prüfen.

## Aufbau
- Eine Datei für alle Städte. Wird sie zu groß, wird sie pro Stadt geteilt und eine kleine `index.json` verweist darauf.
- `version` wird bei jeder Änderung um 1 erhöht. Die App nimmt nie eine niedrigere Version an (Schutz gegen alte oder untergeschobene Dateien).
- Zonen-IDs ändern sich nie (sie stehen in Grüßen und QR-Codes).
- `blocklistVersion` verweist auf die Sperrliste einzelner Grüße (3.9). Sie wird mit der Zonenliste geholt.

## Signatur (Vorschlag für 3.6, zur Entscheidung)
- Verfahren: Ed25519, getrennte Signatur `zones.json.sig` (Base64) über die Datei **byte für byte** wie ausgeliefert. Kein Umformatieren.
- Der öffentliche Schlüssel ist fest in der App. Der private Schlüssel liegt offline beim Projektinhaber, nicht im Repository und nicht in GitHub-Secrets.
- Ein Schlüsselwechsel braucht ein App-Update. Darum einen zweiten Reserveschlüssel mit einbauen.
- Die App prüft: Signatur gültig, `schema` bekannt, `version` höher als die gespeicherte. Sonst bleibt die alte Liste.

## Abruf
Normaler HTTPS-Abruf beim Start (GitHub Pages oder Raw). GitHub sieht dabei die IP-Adresse, das steht in der Datenschutzerklärung (5.2).
