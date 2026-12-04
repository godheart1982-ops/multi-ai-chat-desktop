# Multi-AI Chat Desktop

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · **Deutsch**

Ein **API-Key-freier** Desktop-Client für Multi-AI-Zusammenarbeit. Nutze deine bestehenden Web-Konten direkt weiter: Stelle eine Frage und lasse mehrere KIs **parallel antworten** oder in strukturierten Workflows **debattieren, gegeneinander prüfen, Code schreiben & testen sowie Ergebnisse zusammenfassen**.

> Unterstützt **11 KI-Anbieter**: **ChatGPT, Claude, Gemini, Grok, Meta AI, Kimi, DeepSeek, Doubao (豆包), Qwen (千问), Wenxin (文心一言) und Mistral**. In den Einstellungen lassen sich **1 bis 11 Anbieter** frei aktivieren.

[Neueste Version herunterladen (Releases)](https://github.com/godheart1982-ops/multi-ai-chat-desktop/releases) · [Upstream-Projekt](https://github.com/TED-H-com/multi-ai-chat-desktop) · [MIT-Lizenz](./LICENSE)

---

## Kernfunktionen

- **Kein API-Key nötig**: Verwendet direkt deine angemeldeten Web-Sitzungen (kostenlos oder Abo) — keine zusätzlichen API-Kosten.
- **1–11 KI-Anbieter frei kombinierbar**: Deckt internationale und führende chinesische Modelle ab (ChatGPT, Claude, Gemini, Grok, Meta AI, Kimi, DeepSeek, Doubao, Qwen, Wenxin, Mistral). Jederzeit umschaltbar bei erhaltenem lokalem Login-Status.
- **6 integrierte Kollaborationsmodi mit flexiblen Plätzen**: Von parallelen Antworten über Beratung, strukturierte Debatte, kompletten Coding-Zyklus und mehrrundige Roundtable-Debatte bis zum 12-Runden-Brainstorming — alle Plätze und KI-Zuweisungen sind unter **Einstellungen → Workflow-Rollen** anpassbar.
- **Langer Kontext ohne Abschneiden (Auto-`.txt`-Verlaufsanhang für 7 KIs)**: Ab 500 Zeichen Verlauf senden **ChatGPT, Gemini, Grok, DeepSeek, Kimi, Doubao und Wenxin** das Protokoll automatisch als reine In-Memory-Datei `discussion-history.txt` im Anhang, während im Eingabefeld nur die kompakten Runden-Anweisungen bleiben — kein Zeichenlimit, klarere Befolgung, weniger Fehlablehnungen und keine temporären Dateien auf der Festplatte.
- **Inline-Diagramme, Bilder & Markdown-Export mit Inhaltsverzeichnis**: Rendert **Mermaid-Diagramme/Mindmaps**, **SVG-Grafiken (mit automatisch eingebetteten Computed Styles)** und **Inline-Bilder** direkt im Chat; inklusive asynchroner lokaler Verlaufsspeicherung und 1-Klick-Markdown-Export mit klickbarem **📑 Inhaltsverzeichnis** (Runden-/Zusammenfassungs-Sprungmarken + Zurück-nach-oben) sowie Base64-SVGs für MarkText, Typora, Obsidian und VS Code.
- **Fehlertoleranz über mehrere Runden**: Alle Modi unterstützen automatisches Überspringen fehlerhafter Plätze mit Circuit-Breaker-Schutz (vorübergehende Timeouts werden in der nächsten Runde erneut versucht) sowie automatischen Retry bei Geminis Standard-Ablehnungsmeldungen.
- **Komfortable Bedienung**: Unabhängige Auswahl der Antwortsprache, Beibehaltung des aktiven Modus bei neuen Chats und Live-Rollenanzeige direkt auf den Anbieter-Karten (z. B. Erstantwort A / Prüfung / Zusammenfassung / Platz 1).

---

## Schnellstart (Windows)

### 1. Herunterladen & Starten
Lade das aktuelle **Windows-x64-Portable-Archiv (`*-windows-x64-portable.zip`)** von der [Releases-Seite](https://github.com/godheart1982-ops/multi-ai-chat-desktop/releases) herunter:
1. In einen beliebigen Ordner entpacken und `multi-ai-chat-desktop.exe` per Doppelklick starten — keine Installation nötig.
2. Falls Windows SmartScreen vor einer unbekannten App warnt, auf **Weitere Informationen → Trotzdem ausführen** klicken (die Portable-Version ist nicht kommerziell code-signiert).
3. Erfordert Microsoft Edge WebView2 (unter Windows 10/11 normalerweise vorinstalliert).

> **Update-Hinweis**: Anbieter-Profile und Einstellungen liegen im lokalen Benutzerdatenverzeichnis. Zum Aktualisieren einfach die neue Portable-ZIP über den alten Ordner entpacken — **alle Logins und Einstellungen bleiben automatisch erhalten**.

### 2. Bei deinen KIs anmelden
1. Öffne oben rechts **Einstellungen → Aktivierte KIs** und wähle die gewünschten Anbieter (1–11; Standard: ChatGPT, Claude, Gemini, Grok).
2. Klicke links unter **KI-Verbindungen** auf die jeweilige Karte, um dich im integrierten Webview anzumelden.
3. Sobald eine Karte grün als **Bereit** angezeigt wird, kannst du loslegen.

### 3. Modus wählen & fragen
- Schneller Antwortvergleich → **Freier Modus**
- Recherche & Faktenabgleich gegen Halluzinationen → **Beratung (Consult)**
- Wichtige Entscheidungen & Abwägungen → **Roundtable** (empfohlen: 3 Runden + Abschlusszusammenfassung) oder **Debatte (Debate)**
- Architektur, Coding, Review & Tests → **Coding**
- Ideenfindung von 0 auf 1 & Validierung → **Brainstorming**

---

## Workflow-Modi im Detail

| Modus | Plätze & Runden | Geeignet für |
|---|---|---|
| **Freier Modus** | Ausgewählte KIs antworten parallel (1–11) | Schneller Vergleich, Alltagsfragen |
| **Beratung (Consult)** | 2–4 parallele Erstantworten → optionale Prüfung → Zusammenfassung | Recherche, Fakten-Quervergleich |
| **Debatte (Debate)** | 4–6 Plätze (je 1–2 Pro/Kontra → Schiedsrichter → Zusammenfassung) | Thesen prüfen, Vor- und Nachteile abwägen |
| **Coding** | 4–6 Plätze, 8–10 Schritte Entwicklungszyklus | Architektur, Code, Review & Tests |
| **Roundtable** | 2–6 Plätze × 2–5 Runden (+ optionaler Abschluss-Platz) | Tiefe mehrrundige Diskussion & Konvergenz |
| **Brainstorming** | Eigene 2–6 Plätze × 12 Runden (5 Phasen + optionaler Abschluss-Platz) | 0-zu-1-Ideenfindung, Filterung & Validierung |

### 1. Beratung (Consult, 3–6 Plätze)
Unter **Einstellungen → Workflow-Rollen → Beratung** lassen sich 2–4 parallele Erstantworten und der Prüfer aktivieren:
1. **Parallele Erstantworten (Erstantwort A / B / C / D)**: 2–4 KIs antworten unabhängig voneinander.
2. **Prüfung** *(optional)*: Überprüft Fakten, vergleicht Kernunterschiede, benennt Lücken/Fehler und ergänzt fehlende Aspekte.
3. **Zusammenfassung**: Führt alle Antworten und Prüfhinweise zu einer vollständigen Endantwort zusammen.

### 2. Debatte (Debate, 4–6 Plätze)
Unter **Einstellungen → Workflow-Rollen → Debatte** können **Pro 2** und **Kontra 2** zugeschaltet werden:
1. **Pro (1.)**: Vertritt die stärksten Argumente für die Position.
2. **Kontra (1.)**: Widerlegt Pro und deckt Logiklücken sowie blinde Flecken auf.
3. **Pro (2.)** *(optional)*: Entkräftet Einwände mit neuen Belegen und Perspektiven.
4. **Kontra (2.)** *(optional)*: Vertieft die Gegenargumentation mit Gegenbeispielen und Risiken.
5. **Schiedsrichter**: Bewertet neutral Argumentationsstärke, verborgene Annahmen sowie echte vs. scheinbare Differenzen.
6. **Zusammenfassung**: Wägt alle Beiträge und das Urteil ab und formuliert ein klares Fazit.

### 3. Coding (4–6 Plätze, 8–10 Schritte)
Unter **Einstellungen → Workflow-Rollen → Coding** können **Reviewer 2 (Sicherheit/Performance)** und **Tester 2 (Randfälle/Fehler)** aktiviert werden:
1. **Architekturplanung (Planner)**: Vollständige Spezifikation (Umfang, Tech-Stack, Dateistruktur, Schnittstellen, Pseudocode).
2. **Spec-Review (Reviewer)**: Strenge Prüfung auf Logiklücken, fehlende Randfälle und Architekturrisiken.
3. **Erstimplementierung (Coder v1)**: Schreibt die erste vollständige Implementierung anhand von Spec und Review.
4. **Code-Review (Reviewer)**: Umfassendes Review nach Critical / Major / Minor inklusive konkreter Korrekturen.
5. **Sicherheits- & Performance-Review (Reviewer 2)** *(optional)*: Tiefenanalyse auf Schwachstellen, Race Conditions, Engpässe und Kopplung.
6. **Testanalyse (Tester)**: Entwirft Normal-, Rand-, Fehler- und Nebenläufigkeits-Testfälle samt Testcode.
7. **Randfall- & Fehlertests (Tester 2)** *(optional)*: Fokus auf Extrem-Eingaben, Fehlerwiederherstellung, Reentrancy und Regressionen.
8. **Überarbeitung (Coder v2)**: Behebt alle Review- und Testbefunde in Version 2.
9. **Abnahme (Planner)**: Prüft v2 gegen ursprüngliche Anforderungen und Architekturspezifikation.
10. **Finale Auslieferung (Coder Final)**: Setzt Abnahme-Feedback um und liefert direkt nutzbaren Final-Code samt Doku.

### 4. Roundtable (2–6 Plätze × 2–5 Runden + optionaler Abschluss-Platz)
Aufgebaut als 5-stufige dialektische Spirale; Plätze, Runden und Abschluss-Platz sind unter **Einstellungen → Workflow-Rollen → Roundtable** konfigurierbar:
- **Eröffnungsthese**: Klare, eigenständige Position mit Belegen und Randbedingungen.
- **Kreuzverhör**: Die 1–2 schwächsten Thesen anderer widerlegen, berechtigte Punkte anerkennen und neue Blickwinkel einbringen.
- **Vertiefung & Verteidigung**: Direkt auf Kritik reagieren, bei Überzeugung Position korrigieren und Kernargumente schärfen.
- **Kernkonvergenz**: Konsens sowie echte vs. scheinbare Differenzen strukturieren und verbleibende Kernpositionen begründen.
- **Wahrheitsfindung (Schlussrunde)**: Eigene Meinungsentwicklung benennen, Kernerkenntnis herausarbeiten und offene Fragen listen.
- **Abschlusszusammenfassung** *(optional)*: Eine festgelegte KI (ideal als neutraler Beobachter außerhalb der Debatte) verdichtet das gesamte Protokoll in Konsens, Abwägungen, Umsetzungsplan und Risiken.

Phasen-Zuordnung je Rundenzahl (**empfohlen: 3 Runden + Zusammenfassung; 5 Runden für große komplexe Themen**):
- **2 Runden**: Eröffnungsthese → Wahrheitsfindung
- **3 Runden**: Eröffnungsthese → Kreuzverhör → Wahrheitsfindung
- **4 Runden**: Eröffnungsthese → Kreuzverhör → Vertiefung & Verteidigung → Wahrheitsfindung
- **5 Runden**: Eröffnungsthese → Kreuzverhör → Vertiefung & Verteidigung → Kernkonvergenz → Wahrheitsfindung

### 5. Brainstorming (Eigene 2–6 Plätze × 12 Runden + optionaler Abschluss-Platz)
Unter **Einstellungen → Workflow-Rollen → Brainstorming** werden 2–6 eigene Plätze sowie der optionale Abschluss-Platz konfiguriert. Die Startreihenfolge rotiert jede Runde mit eigenen Denkperspektiven (Praxisnahe Umsetzung / Langfrist-Systemwirkung / Cross-Domain-Remix / Konträre Randperspektive / Ökosystem-Hebel / Minimale Schnellvalidierung):
- **Phase 1 — Eingrenzen & Verstehen (Runden 1–2)**: Problem mit „Wie könnten wir…“ neu rahmen (R1); Nutzer, Schmerzpunkte und Wissenslücken zerlegen (R2).
- **Phase 2 — Maximale Divergenz (Runden 3–6)**: Ideen-Sprint ohne Bewertung (R3); radikale Ansätze ohne Beschränkungen (R4); Branchen-Analogien (R5); umgekehrte Annahmen & Randgruppen (R6).
- **Phase 3 — Kombinieren & Konkretisieren (Runden 7–8)**: „Ja, und“-Hybride (R7); konkrete Erlebnisabläufe & Low-Fi-Prototypen (R8).
- **Phase 4 — Clustern & Filtern (Runden 9–10)**: Themen bündeln und starke Ausreißer bewahren (R9); ausgewogenes Portfolio auswählen (R10).
- **Phase 5 — Validieren & Entscheiden (Runden 11–12)**: Testbare Konzeptbriefings mit riskantesten Annahmen & Prototypen (R11); priorisierte Entscheidungsvorlage (1 Favorit + 1 mutige Alternative + erste 3 Testschritte) (R12).
- **Abschlusszusammenfassung** *(optional)*: Führt alle Vorschläge aus Runde 12 unverfälscht und strukturiert für die finale Entscheidung zusammen.

> Nach Abschluss eines Workflows kannst du im Eingabefeld unten direkt weiterfragen oder mit **Neuer Chat** einen frischen Kontext im selben Modus starten.

---

## FAQ & Datenschutz

- **Werden Daten an Drittserver gesendet?** Nein. Die App läuft vollständig lokal; deine Eingaben gehen ausschließlich direkt an die jeweiligen offiziellen KI-Websites, und Cookies/Profile bleiben isoliert auf deinem Gerät.
- **Was tun bei CAPTCHA oder abgelaufenem Login?** Links auf die entsprechende KI-Karte klicken, um das integrierte Webview zu öffnen, dort manuell bestätigen oder neu anmelden und weitermachen.
- **Warum verzögern `Ctrl+V` / `Ctrl+A` unter Windows nach Mehrrunden-Workflows kurz (~0,5 s) direkt nach dem Kopieren?** Diese App überwacht weder die Zwischenablage noch Tastatureingaben. Ursache sind bestimmte Drittanbieter-IMEs (bestätigt bei iFlytek IME; andere IMEs mit ähnlichen Hintergrundfunktionen können dies ebenfalls auslösen), deren Cloud-Eingabe, Kontext-Anpassung, Autokorrektur oder Zwischenablage-Vorschläge durch dichte Texteingaben aktiviert werden und Tastenkombinationen nach jeder Zwischenablage-Änderung kurz blockieren. Das Deaktivieren dieser Optionen im IME oder ein Wechsel auf die englische Tastatur (`Win + Space`) behebt das Problem sofort.
- **Lokaler Verlauf & Export**: Speichert automatisch die letzten 30 Gespräche lokal mit 1-Klick-Markdown-Export (inkl. Mermaid-/SVG-Diagrammen und Inline-Bildern).
- **Konto- & Regionsbeschränkungen**: Die jeweiligen Abo-Tarife, Nutzungslimits und Netzwerk-/Regionsbedingungen der KI-Anbieter gelten weiterhin.

---

## Aus dem Quellcode starten

Erfordert Node.js `>=22`, pnpm, stabiles Rust und die [Tauri-2-Voraussetzungen](https://v2.tauri.app/start/prerequisites/):

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm tauri dev
```

Weitere Dokumentation: [Kompatibilitätsmatrix](./docs/COMPATIBILITY.md) · [Spezifikation](./docs/SPEC.md) · [Architektur](./docs/ARCHITECTURE.md) · [Sicherheit](./SECURITY.md)

---

## Danksagung

Dieses Repository basiert auf [TED-H-com/multi-ai-chat-desktop](https://github.com/TED-H-com/multi-ai-chat-desktop) (MIT-Lizenz) und wurde umfassend erweitert. Vielen Dank an den ursprünglichen Autor **Ted Huang / TED-H** und alle Upstream-Mitwirkenden.
