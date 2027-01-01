# Asia Khan Bürstadt · 3D-Tischreservierung

> **Nur eine Demo.** Die Anwendung hat keine Verbindung zum Buchungssystem des Restaurants. Eine Anfrage reserviert keinen echten Tisch. Es werden keine E-Mails verschickt. Bitte ausschließlich erfundene Testdaten verwenden.

[Interaktive Demo öffnen](https://asia-khan-buerstadt-3d.alex-kodalis.chatgpt.site/)

Der WebGL-Plan zeigt die Restaurantbereiche und schlägt für den gewählten Termin den kleinsten passenden freien Tisch vor. Bei gleicher Kapazität hat ein einzelner Tisch Vorrang vor zwei kombinierbaren Tischen. Grundriss und Kapazitäten sind Modellannahmen.

## Wo liegen die Buchungen?

| Variante | Speicherung | Verfügbarkeit |
| --- | --- | --- |
| Online-Demo | localStorage im aktuellen Browserprofil | Nur eigene Testbuchungen auf diesem Gerät. Das Löschen der Websitedaten entfernt sie. |
| Lokaler Server | SQLite in demo.sqlite auf dem eigenen Rechner | Alle Browser an derselben Serverinstanz sehen deren Testdaten. |

Die Online-Demo läuft ohne angebundenes Backend. Der enthaltene Node.js-Server ist ein separater lokaler Prototyp. Beide Varianten synchronisieren keine Daten miteinander oder mit dem Restaurant.

## Lokal starten

Unter Windows die ZIP vollständig entpacken und Start.cmd doppelklicken. Alternativ im Projektordner mit Node.js 24 oder neuer `node server.mjs` starten. Getestet mit Node 26 und Chrome. Es gibt keine zu installierenden Laufzeitpakete. Unter http://127.0.0.1:4173 öffnet sich die Gastansicht. Die Konsole zeigt den lokalen Mitarbeiterschlüssel für /admin.html. Dieser ändert sich bei jedem Neustart. Optional ADMIN_KEY, PORT und DB als Umgebungsvariablen setzen. Mit Strg+C beenden.

Nur für lokale Tests mit erfundenen Daten. Es gibt keine Verbindung zum Restaurant, keinen E-Mail-Versand und keine rechtsverbindliche Zusage. Anfragen belegen den Zeitraum bis zur Stornierung oder Freigabe. Mitarbeiter können den Status auf bestätigt ändern. Den Stornolink nach der Anfrage kopieren. Der Link enthält ein Geheimnis und gehört nur zum jeweiligen Gast. Daten liegen lokal unverschlüsselt in demo.sqlite. Diese Datei niemals im Web bereitstellen oder ins Repository übernehmen.

## Bedienung

Datum, Personen und Zeit in der oberen Leiste wählen. Zum Verschieben ziehen, zum Drehen zwei Finger oder Umschalt+Ziehen verwenden. Auf kleine Tische einmal zum Fokussieren und dann erneut zum Auswählen tippen. Mit Tab in die Tischauswahl wechseln, mit den Pfeiltasten den Tisch wechseln, mit Eingabe bestätigen. Mit + und − zoomen, mit R drehen. Ohne WebGL erscheinen die Tische als Schaltflächen.

Im Mitarbeiterbereich Tagesliste durchsuchen, Buchungen erfassen und ändern, Tisch-IDs austauschen oder Status setzen. Beim Bearbeiten bleibt der Tag gleich. Für Zeitänderungen das Uhrzeitfeld über dem Plan verwenden. Für Paare beide IDs in konfigurierter Reihenfolge durch Komma trennen. Die Einstellungen sind ein JSON-Editor. duration und step sind Minuten. dates überschreibt reguläre Zeiten, ein leerer Wert schließt den Tag. locked sperrt Tische global. pairs definiert zulässige Kombinationen aus je zwei Einzeltischen. Änderungen betreffen neue Anfragen. Bestehende Belegungen separat prüfen.

## Statische Demo bauen

    node build-mobile.mjs

Die Website liegt danach in asia-khan-mobile/dist/. Als Webroot nur diesen Ordner bereitstellen. Zusätzlich entsteht AsiaKhan-Mobile.html als Einzeldatei. Die statische Variante verwendet public/offline.js anstelle der Server-API.

## Entwicklung

- public/layout.json enthält Tische, Nachbarschaften und Zeitregeln.
- public/scene.mjs, mesh.mjs und map.mjs erzeugen und zeichnen das Modell im Browser. Optional erzeugt node export.mjs die GLB-Datei für blender.py.
- server.mjs und migration.sql enthalten die lokale API und das SQLite-Schema.
- Für den Integrationstest mit installiertem Google Chrome zuerst npm install --no-save --package-lock=false playwright und dann node test.cjs ausführen. Der Test verwendet eine separate Datenbank im Arbeitsspeicher.

## Grenzen des Backends

Der Server lauscht nur auf 127.0.0.1. Die lokale SQLite-Datei enthält unverschlüsselte Testdaten. Datenbank, Mitarbeiterschlüssel und Stornolinks gehören niemals in ein öffentliches Repository. Vor einem echten Betrieb sind unter anderem eine zentrale Buchungsanbindung, sichere Mitarbeiterkonten, Datenschutz- und Löschregeln, HTTPS, Backups und ein verlässlicher Bestätigungsprozess erforderlich.

Die eingebettete Schrift Spectral enthält den Lizenzhinweis in public/style.css. Rechte an Name und Logo verbleiben bei den jeweiligen Rechteinhabern.
