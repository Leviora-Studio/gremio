# Lokale Docker-Testumgebung

Start aus dem Repository:

```bash
bash docker/local-test/start.sh
```

Voraussetzungen: Docker Desktop mit laufender Engine und Compose, Python 3,
Zugriff auf Docker Hub, GHCR und npm. Die erste Ausführung baut den aktuellen
Gremio-Arbeitsstand und lädt `ghcr.io/leviora-studio/limen:latest`.
`LIMEN_TAG` kann in `.env.local` auf eine bestimmte Version gesetzt werden.
Limen und sein Seed verwenden ausdrücklich `linux/amd64`, da das Registry-Image
keine ARM64-Version anbietet. Auf Apple Silicon laufen beide per Docker-Emulation;
Gremio und PostgreSQL verwenden weiterhin die native Architektur.

Gremio: http://localhost:3010, Limen: http://localhost:3000.
Beide Ports sind nur an Loopback gebunden. Login: `demo-admin`;
das zufällig erzeugte Passwort wird nach erfolgreichem Start angezeigt und
steht in der ignorierten Datei `docker/local-test/.env.local`.
Die Testumgebung verwendet localhost und Secure-Cookies; den Browser mit
`localhost` öffnen, nicht über eine LAN-IP.

Dieser eigenständige Compose-Stack verwendet eigene benannte Volumes und
zwei getrennte PostgreSQL-Datenbanken. Die normalen `pgdata`-/`uploads`-Ordner
und eine vorhandene `.env` werden nicht verwendet. Die Datenbanken haben
keine veröffentlichten Host-Ports. SMTP und Nextcloud sind nicht konfiguriert.
Alle Beispieldaten sind fiktiv. Der erneute Start ergänzt fehlende Demo-Anträge,
ersetzt aber keine bearbeiteten Sitzungen oder Vorlagen.

Enthalten sind ein Antragsboard mit vier Karten und eine Sitzung unter
„Demo – StuRa Köthen“: Haupt-/Unter-TOPs, Beschlussvorschläge, ein vertagter und
ein vertraulicher TOP sowie eine einfache Wordvorlage. Hier lassen sich die
Downloads für Tagesordnung und Protokollvorlagen ausprobieren.
Das Limen-Adminportal kann zusätzlich die Einrichtung eines zweiten Faktors
verlangen; für den normalen SSO-Login bei Gremio ist das nicht erforderlich.

Status und Logs:

```bash
docker compose --env-file docker/local-test/.env.local -f docker/local-test/compose.yml ps -a
docker compose --env-file docker/local-test/.env.local -f docker/local-test/compose.yml logs --tail=100
```

Stoppen, mit Erhalt der Beispieldaten:

```bash
docker compose --env-file docker/local-test/.env.local -f docker/local-test/compose.yml down
```

Die Konfiguration und Seeds sind vorbereitet. Ein erfolgreicher Docker-Build,
Start und SSO-Durchlauf müssen in einer Umgebung mit Docker-Zugriff geprüft werden.


## Umfangreiche V5-Demo

Nach einem Build des aktuellen `v5`-Branches lässt sich der zusätzliche Showcase
mit dem bestehenden Builder-/Seed-Service erstellen:

```bash
docker compose --env-file docker/local-test/.env.local -f docker/local-test/compose.yml build gremio gremio-seed
docker compose --env-file docker/local-test/.env.local -f docker/local-test/compose.yml up -d --no-deps gremio
docker compose --env-file docker/local-test/.env.local -f docker/local-test/compose.yml run --rm --no-deps gremio-seed node --import tsx scripts/seed-v5-showcase.ts
```

Erstellt werden die Ressourcen „Demo V5 · Finanzanträge 2026“, „Demo V5 ·
Studierendenrat Köthen“, „Demo V5 · Haushalt 2026“ und „Demo V5 · Kassenbuch 2026“:
48 fiktive Anträge über zwölf Monate, 12 Sitzungen, neun Ergebnisprotokolle,
Antrag/Anlagen/Ausweis/Quittung und Demo-Anweisungen, offene Buchungstage, eine
Korrekturkette und drei bearbeitbare Geschäftsbedarfsentwürfe. Juni zeigt den
Vergleich von Zeitanteil und stärker beanspruchtem Kulturansatz. März/April zeigen
die periodenfremde Buchung. August und November haben bewusst fehlende Protokolle;
ein Novembervorgang ist noch keiner Sitzung zugeordnet.
Alle Dokumente sind erkennbar fiktiv; es werden keine echten Unterschriften oder
Zahlungen vorgetäuscht. Der Seed ist wiederholbar und löscht keine anderen Daten.
