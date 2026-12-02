# Fotosim

Interaktiver Foto-Simulator für Einsteiger: Was passiert mit **Schärfe**, **Belichtung** und **Rauschen**, wenn man an Brennweite, Blende, Belichtungszeit, ISO oder Sensorgröße dreht?

- Schärfekurve über die Entfernung, mit verschiebbaren Personen und Hintergrund
- Balken für Belichtung, Rauschen und Bewegung
- „Wofür reicht das Foto?“: wie viele echte Details im Bild stecken, was sie kostet, und bis zu welcher Bildschirm- oder Druckgröße das Foto gut aussieht
- Digitalzoom: Ausschnitt vergrößern, bis Rauschen, Unschärfe und Pixel sichtbar werden
- Vereinfachtes Kamerabild, das Unschärfe, Ausschnitt, Helligkeit und Rauschen zeigt
- Kameramodi A, P, Av, Tv, M mit kurzer Erklärung, Blitz mit Reichweite
- Kamera von oben zum Selbst-Bedienen: Modusrad, Display, Einstellräder, ISO-Taste, Blitzschuh, Zoom- und Fokusring – das Objektiv maßstäblich, vom Kit-Zoom bis zum 400 mm f/2,8; wahlweise klassisch mit Reglern
- Dynamikumfang: Gegenlicht lässt den Himmel ausbrennen oder das Gesicht absaufen – Sensorgröße, Film, Handy-HDR und Aufhellblitz machen den Unterschied
- Vom Handy bis Mittelformat, dazu grobe Kosten für Kamera, Objektiv und Stativ
- Startet vereinfacht: Sonne, Vollformat, nur Lichtsituation, Blende, Belichtungszeit und Brennweite – „Alle Einstellungen“ zeigt den Rest

Das Ergebnis ist **eine einzige HTML-Datei**. Sie läuft offline im Browser, auf Desktop und Handy.

**Online ausprobieren:** https://soctib.github.io/Fotosim/ (wird bei jedem Push auf `main` neu gebaut).

> Status: Gerüst und Rechenmodell stehen, die Oberfläche ist in Arbeit.

## Entwicklung

```bash
npm install
npm run dev        # Entwicklungsserver
npm test           # Tests des Rechenmodells
npm run build      # -> dist/index.html (alles eingebettet)
```

Details zu Funktionen, Formeln und Aufbau: [SPEC.md](SPEC.md) (englisch).

## Einbetten

Fotosim lässt sich per `<iframe>` in eine andere Seite einbauen und über `postMessage` fernsteuern: Einstellungen
setzen, nur die nötigen Teile zeigen (z. B. Kamerabild und Blende) und zurücklesen, wie das Foto aussieht. Eingebettet
speichert Fotosim nichts im Browser. Der Vertrag mit allen Nachrichten, Einheiten und erlaubten Werten steht in
[`src/embed/protocol.ts`](src/embed/protocol.ts); zum Ausprobieren `npm run dev` und dann `/embed-test.html` öffnen.
Der Build legt neben `index.html` eine `describe.json` ab: eine Anleitung für KI-Assistenten, die Fotosim erklären
oder steuern, ohne den Bildschirm zu sehen, und je ein JSON-Schema für `fotosim:set` und `fotosim:config`.

```js
const frame = document.querySelector('iframe');
const sim = frame.contentWindow;
window.addEventListener('message', (e) => {
  if (e.source !== sim) return;
  if (e.data.type === 'fotosim:size') frame.style.height = e.data.height + 'px';
  if (e.data.type === 'fotosim:state') console.log(e.data.derived.exposure.cls, e.data.derived.subject?.sharp);
});
// Nach 'fotosim:ready' (oder: 'fotosim:get' senden, bis ein 'fotosim:state' zurückkommt)
sim.postMessage({ type: 'fotosim:set', v: 1, ui: { simple: false }, camera: { mode: 'Av', aperture: 2.8 } }, '*');
sim.postMessage({ type: 'fotosim:config', v: 1, show: { parts: ['image', 'controls'], controls: ['aperture'] } }, '*');
```

## Lizenz

MIT

Kopf- und Haarformen der Figuren im Kamerabild basieren auf [Personas](https://personas.draftbit.com/) von Draftbit
(verändert), lizenziert unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
