// The manual for assistants that explain Fotosim without seeing the screen (embed API: describe.ts,
// dist/describe.json). German Markdown. Not shown on screen; on-screen labels come from texts.de.ts
// so the two can't drift apart. One entry per PartId / ControlId (tests/describe.test.ts).

import type { ControlId, PartId } from '../embed/protocol';
import { de as t } from './texts.de';

const q = (s: string) => `„${s}“`;

export interface ManualEntry {
  /** As it reads on screen. */
  label: string;
  /** Where it is, what it shows, how it's operated, what it does. Markdown. */
  text: string;
  /** State fields it changes (dotted paths into State, e.g. `camera.aperture`). */
  fields?: string[];
}

export const MANUAL_INTRO = `Fotosim ist ein Foto-Lernsimulator für Einsteiger: Man stellt eine Kamera ein und sieht sofort, was mit Schärfe, Belichtung, Rauschen und Bewegung im Foto passiert. Die Figuren sind Comic, die Rechnung dahinter ist echte Optik.

Du siehst den Bildschirm nicht. Du kennst den Zustand (\`state\`), die abgeleiteten Werte (\`derived\`) und diese Anleitung. Beschreibe Bedienschritte mit den Beschriftungen, die auf dem Bildschirm stehen (in Anführungszeichen unten), nicht mit Feldnamen. Alle Texte der App sind deutsch.`;

export const PARTS: Record<PartId, ManualEntry> = {
  title: {
    label: t.appTitle,
    text: `Titel ${q(t.appTitle)} mit Untertitel. Eingebettet wird er immer ausgeblendet.`,
  },
  allSettings: {
    label: t.allSettings,
    text: `Schalter (Checkbox) ganz oben: aus = vereinfachter Modus, an = alle Einstellungen. Siehe Abschnitt „Vereinfacht oder alle Einstellungen“.`,
    fields: ['ui.simple'],
  },
  graph: {
    label: t.infoTitles.graph,
    text: `Oben links (am Handy ganz oben). Ein waagrechtes Diagramm über die Entfernung von der Kamera (links, Strichmännchen ${q(t.graph.camera)}) bis unendlich. Darauf stehen Person 1, Person 2 und der Hintergrund (Berge) an ihren Entfernungen, eine orange senkrechte **Fokuslinie** mit dem Etikett ${q('Fokus 3,0 m')} und ein **grüner Bereich**: die Schärfentiefe (${q(t.graph.dof)}, mit Von–bis-Angabe). Was im grünen Bereich steht, wird scharf.
- Bedienung: Fokuslinie ziehen stellt scharf; eine Person oder den Hintergrund ziehen ändert ihre Entfernung; eine Figur antippen stellt auf sie scharf; auf eine leere Stelle tippen stellt auf diese Entfernung scharf.
- Darunter eine Hinweiszeile (${q(t.graph.hintLog)}) und zwei Checkboxen: ${q(t.controls.logScale)} (logarithmische Entfernungsachse, Standard) und ${q(t.controls.details)}.
- ${q(t.controls.details)} an: zusätzlich die Unschärfekurve, die Linie ${q(t.graph.sharp)} und die y-Achse ${q(t.graph.sharpness)} (in Vielfachen der Schärfegrenze). Unter der Linie gilt etwas als scharf.
- Logarithmisch aus (linear): Ziehen auf leerer Fläche verschiebt den Ausschnitt, Mausrad oder zwei Finger zoomen, ${q(t.graph.resetView)} setzt zurück. Ganz nah herangezoomt werden die Köpfe zu Profilköpfen mit Nase, Auge und Ohr an ihren echten Entfernungen.
- Blitz an: farbige Zonen zeigen die Blitzreichweite (${q(t.flash.zoneTooClose)}, ${q(t.flash.zoneRange)}, ${q(t.flash.zoneWeak)}). Reicht das Umgebungslicht schon allein, blitzt die Kamera trotzdem, aber nur mit kleinster Leistung zum Aufhellen: Dann heißt die Zone ${q(t.flash.zoneFill)} und reicht so weit, wie der Blitz noch mindestens ein Viertel des Lichts gibt.
- Mit ${q(t.controls.autofocus)} folgt die Fokuslinie dem Motiv und lässt sich nicht ziehen (Hinweis: ${q(t.graph.hintAutofocus)}).`,
    fields: ['camera.focusDistanceM', 'scene.elements[].distanceM', 'ui.logScale', 'ui.showDetails'],
  },
  image: {
    label: t.sim.title,
    text: `Das simulierte Foto, unter dem Diagramm. Zeigt Bildausschnitt (Brennweite, Digitalzoom), Unschärfe pro Person und Körperteil (bei wenig Schärfentiefe kann die Nase scharf sein und die Augen nicht), Bewegungsunschärfe, Verwacklung, Helligkeit, ausgebrannte oder abgesoffene Flächen und Rauschen bzw. Filmkorn. Kulisse und Himmel folgen der Lichtsituation (Garten mit Haus, Büro, Wohnzimmer, Straße nachts, Kerzenlicht).
- **Antippen** einer Person oder des Hintergrunds stellt darauf scharf (bei eingeschaltetem ${q(t.controls.autofocus)}: verfolgt ab dann dieses Motiv).
- **Bildunterschrift** darunter: ${q('1/250 s · f/5.6 · ISO 100')}, dazu z.B. ${q('Stativ nötig')}, ${q('Himmel ausgebrannt')}, ${q('2× Digitalzoom')} oder ${q('Lupe 6×')}.
- Rechts in der Zeile die Checkbox ${q(t.sim.loupe)} (siehe ${q(t.infoTitles.loupe)} unter „Ergebnisse lesen“).
- Im vereinfachten Modus links in der Zeile zwei Knöpfe Mond (${q(t.controls.lightDarker)}) und Sonne (${q(t.controls.lightBrighter)}): sie schalten die Lichtsituation eine Stufe weiter.
- Am rechten unteren Rand ein Griff zum Ändern der Bildgröße (ziehen; Doppelklick setzt zurück).
- Außerhalb des vereinfachten Modus stehen Bild und Balken in einem aufklappbaren Kasten ${q(t.sim.group)}; zugeklappt nennt die Überschrift das Urteil (${q('Kamerabild – richtig belichtet, rauscharm')}).`,
    fields: ['camera.focusDistanceM', 'camera.afTarget', 'ui.loupe', 'scene.lightPresetId'],
  },
  bars: {
    label: `${t.exposure.title} · ${t.noise.title} · ${t.movement.title} · ${t.flashBar.title}`,
    text: `Drei Balken (mit Blitz vier) rechts neben dem Kamerabild (ist neben dem Bild zu wenig Platz, etwa am Handy, als flacher Streifen darunter). Nicht im vereinfachten Modus.
- ${q(t.exposure.title)}: Abweichung von der richtigen Belichtung des Motivs im Fokus, in Blendenstufen; Marken bei ±1 (leicht) und ±2 (stark). Text: ${q(t.exposure.ok)}, ${q(t.exposure.slightUnder)} …
- ${q(t.noise.title)}: ${q(t.noise.low)}, ${q(t.noise.medium)}, ${q(t.noise.high)}, ${q(t.noise.veryHigh)}, mit ${q('entspricht ISO … an Vollformat')}.
- ${q(t.movement.title)}: wie stark das Motiv im Fokus durch seine Bewegung (relativ zu dir) verwischt, mit km/h. ${q(t.movement.sharp)} bis ${q(t.movement.strong)}. Verwacklung der Hand gehört nicht dazu, die zeigt die Belichtungszeit.
- ${q(t.flashBar.title)} (nur wenn der Blitz auslöst): wie stark die Kamera den Blitz zündet, wie die Leistungsanzeige eines Aufsteckblitzes – von voller Leistung (1/1) bis zur kleinsten (1/128). Darunter die Leistung und wie lang der Blitz leuchtet (${q('1/12')}, ${q('1/12000 s')}). Die Kamera dosiert den Blitz so, dass das Motiv im Fokus richtig belichtet wird: mehr ISO, offenere Blende oder längere Zeit → schwächer; weiter weg → stärker, bis 1/1 (reicht das nicht: ${q(t.flashBar.outOfReach)}). Das Urteil sagt, was das für ein bewegtes Motiv heißt: Der kurze Blitz friert ein, das übrige Umgebungslicht legt ein verwischtes Geisterbild darüber – ${q(t.flashBar.clean)} (ab 95 % Blitzlicht), ${q(t.flashBar.faintGhost)}, ${q(t.flashBar.ghost)} (unter 75 %), ${q(t.flashBar.ambient)} (unter 25 %). Antippen erklärt es mit dem aktuellen Blitzanteil. Gehört zum Teil bars.`,
  },
  quality: {
    label: t.outputSize.title,
    text: `Aufklappbarer Kasten unter dem Kamerabild. Nicht im vereinfachten Modus.
- Oben die **effektive Auflösung** des Motivs im Fokus (${q('21 MP effektive Auflösung')}): wie viel echtes Detail im Foto steckt, als Anteil dessen, was Sensor oder Film schaffen, und die Pixel der Datei (bzw. des Scans).
- Ein Satz zum größten Verlust und die Liste ${q(t.resolution.lossesTitle)} mit Prozenten (${[t.resolution.factors.diffraction, t.resolution.factors.lens, t.resolution.factors.defocus, t.resolution.factors.motion, t.resolution.factors.shake, t.resolution.factors.processing, t.resolution.factors.scanner].map(q).join(', ')}); eine Zeile antippen erklärt sie im Kasten ${q(t.infoFolded)}.
- Darunter ${q(t.noise.title)}: dasselbe Urteil wie der Balken und ob es stört (${q(t.resolution.noiseShows.close)}).
- Eine Tabelle mit Bildschirmen und Druckgrößen (${q(t.outputSize.targets.phone)} … ${q(t.outputSize.targets.p100x150)}): ✓ gestochen scharf, ~ ordentlich, ✗ schlecht, bei ~ und ✗ mit dem Grund (${q(t.outputSize.limits.resolution)}: zu wenig Detail, ${q(t.outputSize.limits.noise)}: Rauschen), jeweils ${q(t.outputSize.close)} und ${q(t.outputSize.normal)}, dazu ${q(t.outputSize.need)} – nur eine der beiden Bedingungen; darunter ein Satz wie ${q('Aus der Nähe gestochen scharf bis A4.')}`,
  },
  scene: {
    label: t.controls.sectionScene,
    text: `Kasten unter dem Kamerabild (Tafel ${q(t.controls.sectionScene)}). Nicht im vereinfachten Modus. Oben ${q(t.controls.light)} (Auswahlliste) und ${q(t.controls.backlight)} (Checkbox), darunter eine Zeile pro Element: Person 1, Person 2, Hintergrund.`,
  },
  camera: {
    label: t.infoTitles.cameraPanel,
    text: `Über den Reglern ein Umschalter ${q(t.camera.viewSwitch)}: ${q(t.camera.viewCamera)} | ${q(t.camera.viewSliders)}. ${q(t.camera.viewCamera)} zeigt die Kamera von oben gezeichnet, zum Bedienen wie in echt; ${q(t.camera.viewSliders)} zeigt stattdessen Schieberegler. Nicht im vereinfachten Modus. Einzelheiten im Abschnitt „Bedienung: Kamera von oben“.`,
    fields: ['ui.controlView'],
  },
  controls: {
    label: `${t.controls.sectionCamera} / ${t.controls.sectionLens}`,
    text: `Rechte Spalte (am Handy weiter unten): zwei Tafeln ${q(t.controls.sectionCamera)} (Kameratyp, Film, Scan, Modus, Blende, Belichtungszeit, ISO, Auto-ISO, Blitz) und ${q(t.controls.sectionLens)} (Objektivtyp, Brennweite, Digitalzoom, Bildstabilisator, Du beim Auslösen, Fokus nachführen, Fokus). Im vereinfachten Modus nur Blende, Belichtungszeit und Brennweite. In der Ansicht ${q(t.camera.viewCamera)} fehlen die Regler, die die gezeichnete Kamera übernimmt.`,
  },
  infobox: {
    label: t.infoFolded,
    text: `Erklärkasten (zugeklappt heißt er ${q(t.infoFolded)}). Zeigt den Erklärtext zum zuletzt angetippten Element, mit den aktuellen Werten (z.B. Blende: ${q('Aktuell: f/2.8, das entspricht f/2.8 an Kleinbild.')}). Am Desktop rechts oben, am Handy unten.`,
  },
  costs: {
    label: t.costs.title,
    text: `Aufklappbarer Kasten ${q(t.costs.title)}: grobe Preise für die eingestellte Ausrüstung – Kamera bzw. Handy (mit Beispielmodellen), das gewählte Objektiv, ein Stativ, wenn ${q(t.controls.cameraMotion)} auf ${q(t.motion.camera.frozen)} steht, und die Summe. Film: dazu Kosten pro Rolle und Bild. Nicht im vereinfachten Modus.`,
  },
};

export const CONTROLS: Record<ControlId, ManualEntry> = {
  sensor: {
    label: t.controls.cameraType,
    text: `Auswahlliste oben in der Tafel ${q(t.controls.sectionCamera)}: Handys (iPhone XR, iPhone 15 Pro Max, Fairphone 5), Kompaktkamera (1 Zoll), Micro Four Thirds, APS-C, Vollformat (Mittelklasse/Profi), Kleinbild analog (klassisch / modern DX), Mittelformat digital und auf Film (6×4,5, 6×6, 6×7). Steht für die Sensor- oder Filmgröße: größer = weniger Rauschen und bei gleicher Blende weniger Schärfentiefe, die Belichtung bleibt gleich. Beim Wechsel bleibt der Bildwinkel erhalten.`,
    fields: ['camera.sensorId'],
  },
  film: {
    label: t.controls.film,
    text: `Nur bei Filmkameras: Auswahlliste, welcher Film eingelegt ist (ISO 100, 160, 200, 400, 800, 1600, 3200). Der Film bestimmt Empfindlichkeit und Korn. Einen Film einlegen stellt das ISO-Rad passend.`,
    fields: ['camera.iso'],
  },
  scanner: {
    label: t.controls.scanner,
    text: `Nur bei Filmkameras: Auswahlliste, wie die Negative digitalisiert werden (${Object.values(t.scanners).map(q).join(', ')}). Bestimmt, wie viel vom Film-Detail in der Datei ankommt.`,
    fields: ['camera.scanner'],
  },
  mode: {
    label: t.controls.mode,
    text: `Fünf Knöpfe nebeneinander: A (Vollautomatik), P (Programm), Av (Blendenvorwahl), Tv (Zeitvorwahl), M (Manuell); darunter ein Satz, was der Modus tut. Siehe „Modi“. In der Kamera-Ansicht stattdessen das Modusrad (bei klassischen Filmkameras ergibt sich der Modus aus Zeitenrad und Blendenring). Eine Aufgabe kann den Modus sperren: dann sind die anderen Knöpfe ausgegraut, Modusrad und die A-Stellungen der Filmkamera-Räder gehen nicht, und es erscheint ${q(t.controls.modeLocked)}. Per \`fotosim:set\` lässt er sich trotzdem ändern.`,
    fields: ['camera.mode'],
  },
  aperture: {
    label: t.controls.aperture,
    text: `Schieberegler f/1.4 … f/22 in Drittelstufen. Kleine Zahl = große Öffnung: mehr Licht, weniger Schärfentiefe; stark abgeblendet wird alles durch Beugung weicher. Das Objektiv begrenzt die größte Öffnung (Hinweis ${q('Objektiv öffnet bei dieser Brennweite nur bis …')}); beim Handy fest. In Tv, P und A gesperrt (${q(t.controls.autoSetHint)}). In der Kamera-Ansicht: Einstellräder (Av/M) bzw. Blendenring.`,
    fields: ['camera.aperture'],
  },
  shutter: {
    label: t.controls.shutter,
    text: `Schieberegler 30 s … 1/4000 s (Profi-Vollformat und moderne Filmkamera 1/8000, Handy 1/16000, klassische Filmkameras 1/1000, 6×6 1/500). Unter dem Regler drei farbige Bereiche: ${q(t.shake.zoneTripod)} (rot, links = lange Zeiten), ${q(t.shake.zoneIS)} (orange), ${q(t.shake.zoneHand)} (grün). Sie zeigen, ab wann aus der Hand verwackelt; sie wandern mit Brennweite und ${q(t.controls.cameraMotion)}. Darunter ein Hinweis wie ${q('Stativ nötig · Bewegung verwischt Person 2')}. In Av, P und A gesperrt (im vereinfachten Modus, der Av ist, zeigt er nur, was die Kamera gewählt hat).`,
    fields: ['camera.shutterS'],
  },
  iso: {
    label: t.controls.iso,
    text: `Schieberegler ISO 100 … 12800 in Drittelstufen. Höher = heller, aber mehr Rauschen. In A gesperrt, ebenso mit Auto-ISO. Bei Filmkameras ohne DX heißt er ${q(t.controls.isoDial)}: Er sagt dem Belichtungsmesser, welcher Film drin ist; passt er nicht zum Film, wird jedes Bild falsch belichtet, obwohl die Anzeige ${q(t.exposure.ok)} sagt (Hinweis ${q('Passt nicht zum Film (ISO 400): 2 Stufen überbelichtet')}). Bei der modernen Filmkamera (DX) fehlt er, sie liest den Film selbst.`,
    fields: ['camera.iso', 'camera.filmDialIso'],
  },
  autoIso: {
    label: t.controls.autoIso,
    text: `Checkbox, nur in P, Av und Tv und nicht bei Film: die Kamera wählt die ISO (in A tut sie das immer).`,
    fields: ['camera.autoIso'],
  },
  flash: {
    label: t.controls.flash,
    text: `Checkbox (Kamera-Ansicht: Blitz auf den Blitzschuh stecken, Kompakte: Klappblitz, Handy: Knopf ${q('Blitz (LED)')}). Der Blitz reicht nur ein paar Meter; das Diagramm zeigt seine Reichweite. Bei Gegenlicht hellt er das Gesicht auf (Aufhellblitz). In A entscheidet die Kamera selbst. Der Blitz friert Bewegung ein: Sein Lichtanteil wirkt nur so lange wie der Blitz (1/1000 s bei voller Leistung, je Stufe weniger Leistung halb so lang, bis 1/20000 s), das Umgebungslicht die ganze Belichtungszeit – ein verwischter Geist, der ab 5 % Lichtanteil sichtbar wird und ab 25 % voll zählt. Im dunklen Raum friert der Blitz also fast ein (ein Auto mit 50 km/h auf 4 m bleibt mit dem kürzesten nötigen Blitz noch leicht verwischt), im Sonnenlicht kaum. \`derived.elements[].flashShare\`: Lichtanteil des Blitzes, \`derived.flash.durationS\`: Blitzdauer.`,
    fields: ['camera.flashOn'],
  },
  lens: {
    label: t.controls.lensType,
    text: `Auswahlliste oben in der Tafel ${q(t.controls.sectionLens)}: Gruppen ${Object.values(t.lensGroups).map(q).join(', ')}; die Namen nennen Brennweite an dieser Kamera, Lichtstärke und Kleinbild-Entsprechung. Legt fest, welche Brennweiten gehen, wie weit die Blende aufgeht und wie scharf das Objektiv zeichnet. Das theoretische 14–400 mm f/2.8 gibt es nicht: perfekt scharf, 0 €, zum Ausprobieren und im vereinfachten Modus fest. Bei Handys und der Kompaktkamera fest eingebaut (${q(t.controls.builtInLensHint)}).`,
    fields: ['camera.lensId'],
  },
  focalLength: {
    label: t.controls.focalLength,
    text: `Schieberegler; Anzeige als echte Brennweite und Kleinbild-Entsprechung, z.B. ${q('50 mm (≙ 76 mm KB)')}. Bestimmt den Bildausschnitt; lang = enger Ausschnitt, mehr Verwacklung, weniger Schärfentiefe bei gleichem Abstand. Bei Handys wählt er eine der eingebauten Kameras (0,5×, 1×, 5×), jede mit eigenem Sensor und fester Blende. Der Regler reicht so weit wie das Objektiv (Hinweis darunter); bei Festbrennweiten ist er gesperrt (${q(t.controls.primeHint)}). Für andere Brennweiten das Objektiv wechseln.`,
    fields: ['camera.focalLengthMm'],
  },
  digitalZoom: {
    label: t.controls.digitalZoom,
    text: `Schieberegler 1× (${q(t.controls.digitalZoomOff)}) bis 20×, Anzeige z.B. ${q('2× (≙ 100 mm KB, 6 MP)')}. Schneidet nur einen Ausschnitt heraus und vergrößert ihn: kein neues Detail, Rauschen, Unschärfe und irgendwann Pixel werden sichtbar. Nicht im vereinfachten Modus.`,
    fields: ['camera.digitalZoom'],
  },
  stabilized: {
    label: t.controls.stabilized,
    text: `Checkbox. Gleicht Wackler der Hand aus: etwa zwei Stufen längere Zeiten aus der Hand (der Bereich ${q(t.shake.zoneIS)} unter der Belichtungszeit). Hilft nicht gegen Bewegung der Personen.`,
    fields: ['camera.stabilized'],
  },
  cameraMotion: {
    label: t.controls.cameraMotion,
    text: `Auswahlliste, wie du die Kamera hältst: ${Object.values(t.motion.camera).map(q).join(', ')}. Auf dem Stativ verwackelt nichts; im Gehen, Rennen oder aus dem Auto brauchst du kürzere Zeiten, und alles, was stillsteht, verwischt (Nahes stärker). Wer sich so schnell wie du bewegt, bleibt scharf. ${q(t.motion.camera.pan)}: Du stehst und schwenkst die Kamera mit dem bewegten Motiv – dem verfolgten AF-Ziel, sonst der bewegten Person, die der Fokus-Entfernung am nächsten ist. Es bleibt fast scharf (ein kleiner Rest Wackeln beim Schwenken bleibt), alles andere verwischt mit dem Schwenk, der Hintergrund umso stärker, je weiter weg. Verwackeln wie im Stehen. Bewegt sich nichts, ist es wie ${q(t.motion.camera.still)}. Beispiel: Auto auf 15 m, 50 mm, 1/60 s – Auto scharf, Hintergrund stark verwischt. Im Auto sitzt du: Die Kamera ist dann auf 1,22 m statt 1,65 m, auf Augenhöhe mit dem Fahrer im Auto nebenan. Deutliche Wischspuren im Hintergrund brauchen eine längere Zeit oder einen nahen Hintergrund (z.B. 28 mm, 1/60 s, Hintergrund 15 m: mit Stabilisator noch aus der Hand).`,
    fields: ['camera.motion'],
  },
  autofocus: {
    label: t.controls.autofocus,
    text: `Auswahlliste: ${q(t.controls.autofocusOff)} oder Person 1 / Person 2 / Hintergrund (kontinuierlicher Autofokus, AF-C). An: die Schärfe bleibt auf dem Motiv, auch wenn man es verschiebt; Fokusregler, Fokusring und Fokuslinie sind dann gesperrt, Antippen im Kamerabild wechselt das verfolgte Motiv. Einschalten nur über diese Liste.`,
    fields: ['camera.afTarget'],
  },
  focus: {
    label: t.controls.focus,
    text: `Schieberegler für die Entfernung, auf die scharfgestellt ist – dasselbe wie die Fokuslinie im Diagramm und Antippen im Bild. Näher als die Naheinstellgrenze des Objektivs geht nicht (Hinweis ${q('näher stellt dieses Objektiv nicht scharf: …')}). In der Kamera-Ansicht ersetzt ihn der Fokusring.`,
    fields: ['camera.focusDistanceM'],
  },
  light: {
    label: t.controls.light,
    text: `Auswahlliste in der Tafel ${q(t.controls.sectionScene)}, hell nach dunkel: ${Object.values(t.light).map(q).join(', ')}. Sonne ist rund 500-mal heller als ein Wohnzimmer am Abend. Im vereinfachten Modus stattdessen die Knöpfe Mond/Sonne unter dem Kamerabild.`,
    fields: ['scene.lightPresetId'],
  },
  backlight: {
    label: t.controls.backlight,
    text: `Checkbox in der Tafel ${q(t.controls.sectionScene)}: Die Sonne steht hinter der Person, ihr Gesicht liegt im Schatten, der Himmel ist viel heller. Zeigt den Dynamikumfang: Belichtet die Kamera fürs Gesicht, brennt der Himmel aus. Abhilfe: Aufhellblitz, größerer Sensor, Film, Handy-HDR.`,
    fields: ['scene.backlight'],
  },
  'element:person1': {
    label: t.elements.person1,
    text: `Zeile in der Tafel ${q(t.controls.sectionScene)}: Checkbox mit dem Namen (anzeigen), Auswahlliste ${q(t.elements.motion)} (${Object.values(t.motion.subject).map(q).join(', ')}), Entfernung als Zahl in m, Knopf ${q(t.elements.focusHere)}. Im Diagramm verschiebbar, im Bild antippbar. Mit ${q(t.motion.subject.drive)} sitzt die Person im Kamerabild in einem Auto (von der Seite, Gesicht im offenen Fenster, Augen auf gut 1,2 m) – in jeder Lichtsituation, auch im Wohnzimmer.`,
    fields: ['scene.elements[person1].visible', 'scene.elements[person1].motion', 'scene.elements[person1].distanceM'],
  },
  'element:person2': {
    label: t.elements.person2,
    text: `Wie Person 1. Im vereinfachten Modus ausgeblendet.`,
    fields: ['scene.elements[person2].visible', 'scene.elements[person2].motion', 'scene.elements[person2].distanceM'],
  },
  'element:background': {
    label: t.elements.background,
    text: `Wie die Personen, aber ohne Bewegung (der Hintergrund steht still; er verwischt nur, wenn du dich bewegst).`,
    fields: ['scene.elements[background].visible', 'scene.elements[background].distanceM'],
  },
};

/** Further sections, in order. */
export const SECTIONS: { title: string; text: string }[] = [
  {
    title: 'Gesten',
    text: `- **Fokuslinie** (orange, im Diagramm) seitlich ziehen: stellt scharf.
- **Figur im Diagramm** ziehen: ändert ihre Entfernung; kurz antippen: stellt auf sie scharf.
- **Leere Stelle im Diagramm** antippen: stellt auf diese Entfernung scharf.
- **Person oder Hintergrund im Kamerabild** antippen: stellt darauf scharf (mit ${q(t.controls.autofocus)}: verfolgt sie ab dann).
- Lineares Diagramm: ziehen verschiebt, Mausrad oder zwei Finger zoomen.
- Kamerabild: Griff unten rechts ziehen ändert die Größe.
- Kamera von oben: Räder und Ringe seitlich ziehen, Tasten antippen (siehe unten). Senkrecht wischen scrollt weiterhin.
- Jedes angetippte Element zeigt seinen Erklärtext im Kasten ${q(t.infoFolded)}.
- Alles geht mit Maus und Finger; Regler auch mit den Pfeiltasten.`,
  },
  {
    title: 'Vereinfacht oder alle Einstellungen',
    text: `Fotosim startet **vereinfacht** (${q(t.allSettings)} aus): Sonne, Vollformat mit Profi-Zoom, Modus Av, Auto-ISO, Bildstabilisator an, kein Blitz, Person 1 und Hintergrund (Person 2 ausgeblendet), scharf auf Person 1, kein Gegenlicht. Sichtbar sind nur:
- das Diagramm (meist ohne Details: grüner Bereich, Fokuslinie, Figuren),
- das Kamerabild mit Bildunterschrift, Lupe und den Knöpfen Mond/Sonne für die Lichtsituation,
- drei Regler: ${q(t.controls.aperture)} (bedienbar), ${q(t.controls.shutter)} (von der Kamera gesetzt, zeigt die Verwacklungs-Bereiche) und ${q(t.controls.focalLength)},
- der Erklärkasten.

Fokus und Entfernungen ändert man hier im Diagramm (Fokuslinie, Figuren ziehen) oder durch Antippen im Kamerabild – es gibt keinen Fokusregler.

${q(t.allSettings)} einschalten zeigt alles: Balken, Kasten ${q(t.outputSize.title)}, Szene, Kamera von oben bzw. alle Regler, Kosten. Die Einstellungen bleiben dabei, wie sie sind; nur das theoretische Objektiv wird durch ein passendes echtes Zoom ersetzt. Wieder ausschalten setzt die vereinfachte Ausgangslage (Bildwinkel und Blende bleiben).`,
  },
  {
    title: 'Bedienung: Kamera von oben',
    text: `Mit ${q(t.camera.viewSwitch)} = ${q(t.camera.viewCamera)} (Standard) ist die Kamera von oben gezeichnet, das Objektiv maßstäblich. In dieser Ansicht fehlen die Regler für Modus, Blende, Zeit, ISO, Auto-ISO, Blitz und Fokus; Auswahllisten, Brennweite, Digitalzoom, Stabilisator, ${q(t.controls.cameraMotion)} und ${q(t.controls.autofocus)} bleiben. Unter der Zeichnung steht eine Zeile, was die Räder im aktuellen Modus tun, eine Vorderansicht mit der Blendenöffnung und kurze Meldungen.
- **Digitale Kameras und moderne Filmkamera**: ${q(t.camera.labels.mode)} (antippen oder drehen), Display oben mit Zeit, Blende, ISO (Werte im Display lassen sich auch ziehen), ${q(t.camera.labels.front)} und ${q(t.camera.labels.rear)} (seitlich ziehen). Av: beide Räder = Blende. Tv: beide = Zeit. M: hinten Zeit, vorn Blende, im Display ein Belichtungsbalken −2…+2. P: das hintere Rad verschiebt das Programm (andere Kombination, gleiche Helligkeit). A: Räder ohne Funktion. ${q(t.camera.labels.iso)} drücken, dann ein Rad drehen, nochmal drücken zum Beenden. Blitzschuh antippen steckt den Blitz auf oder ab. ${q(t.camera.labels.zoom)} und ${q(t.camera.labels.focus)} am Objektiv seitlich ziehen; am Ende des Zoombereichs ist Schluss.
- **Kompaktkamera**: wie oben, Einstellring am Objektiv statt vorderem Rad, Klappblitz, das Objektiv zum Zoomen ziehen.
- **Handy**: von oben mit Kamerabuckel, darunter ein Display wie der Pro-Modus einer Kamera-App: Zeit, Blende (fest), ISO – Zeit und ISO seitlich ziehen –, Knöpfe für die eingebauten Kameras (0,5×, 1×, 5×) und für den Blitz.
- **Klassische Filmkameras** (Kleinbild klassisch, 6×4,5, 6×6, 6×7): kein Modusrad, kein Display. ${q(t.camera.labels.speed)} und ${q(t.camera.labels.aperture)}, beide mit Stellung „A“: beide auf A = P, nur das Zeitenrad auf A = Av, nur der Ring = Tv, keins = M. Das ${q(t.camera.labels.filmIso)} muss zum eingelegten Film passen. Daneben der Blick durch den Sucher mit roten Leuchtziffern und Zeigerbelichtungsmesser (zeigt, was die Kamera glaubt).
- Was der Modus der Kamera überlässt, ist gesperrt; Antippen sagt z.B. ${q('In Av wählt die Kamera die Zeit.')}`,
  },
  {
    title: 'Modi',
    text: `- **A** ${t.modes.auto.name}: Kamera wählt Blende, Zeit, ISO und ob sie blitzt. Alle Belichtungs-Regler gesperrt.
- **P** ${t.modes.P.name}: Kamera wählt Blende und Zeit; ISO und Blitz stellst du. Programmverschiebung nur über das hintere Rad der Kamera-Ansicht.
- **Av** ${t.modes.Av.name}: du die Blende, die Kamera die Zeit.
- **Tv** ${t.modes.Tv.name}: du die Zeit, die Kamera die Blende.
- **M** ${t.modes.M.name}: du alles; der Belichtungsbalken zeigt, wie weit du danebenliegst.
- Auto-ISO (P, Av, Tv): die Kamera wählt die ISO.
Gesperrte Regler zeigen ${q(t.controls.autoSetHint)}. Welche Werte die Kamera gerade selbst setzt, steht in \`derived.effective.auto\`; die tatsächlich benutzten Werte in \`derived.effective\` (die gespeicherten in \`state.camera\` sind dann nur der letzte Handwert). Die Automatik belichtet für das Motiv im Fokus und kennt keine Bewegung – wie echte Kameras.`,
  },
  {
    title: 'Handy, Kamera, Film',
    text: `- **Handy**: Blende fest, Objektiv eingebaut, Brennweite = Wahl der eingebauten Kamera, Blitz als LED, sehr kurze Zeiten möglich. Rechnet mehrere Bilder zusammen (weniger Rauschen, HDR gegen ausgebrannten Himmel), filtert aber Details weg.
- **Kompaktkamera (1 Zoll)**: Objektiv eingebaut, sonst wie eine Kamera.
- **Systemkameras** (MFT, APS-C, Vollformat, Mittelformat digital): Objektiv wählbar, wie auch bei Filmkameras.
- **Film**: ${q(t.controls.film)} statt ISO-Wahl, ${q(t.controls.isoDial)} (außer DX), ${q(t.controls.scanner)}, kein Auto-ISO. Filmkorn statt Rauschen, verzeiht Überbelichtung um etwa fünf Stufen. Klassische Kameras haben kurze Höchstzeiten (1/1000 s, 6×6 1/500 s).`,
  },
  {
    title: 'Ergebnisse lesen',
    text: `- **Grüner Bereich im Diagramm** = Schärfentiefe. Personen darin sind scharf.
- **Lächeln**: Eine Person, die im Foto scharf herauskommt, lächelt im Kamerabild (und im Profilkopf des Diagramms); sonst schaut sie neutral. Dafür zählt alles zusammen: Fokus, Bewegung, Verwacklung und was das ganze Bild weicher macht (Beugung, Objektiv, Pixel) – innerhalb der Schärfegrenze. Ein schneller Hinweis, ob das Foto sitzt.
- **Bildunterschrift**: Zeit · Blende · ISO, dazu ${q(t.shake.needsTripod)} / ${q(t.shake.needsIS)}, ausgebrannte oder abgesoffene Flächen, Digitalzoom, Lupe.
- **Bereiche unter der Belichtungszeit**: steht der Regler im roten Bereich ${q(t.shake.zoneTripod)}, verwackelt das Bild aus der Hand; orange ${q(t.shake.zoneIS)} nur mit Stabilisator; grün ${q(t.shake.zoneHand)} geht.
- **${t.infoTitles.loupe}**: In normaler Größe ist die Schärfegrenze kleiner als ein Bildschirmpixel, „knapp scharf“ und „leicht unscharf“ sehen gleich aus. Die Lupe zeigt Unschärfe, Verwacklung, Bewegung, Pixel und Korn vergrößert (Faktor in der Bildunterschrift, ${q('Lupe 6×')}), ohne den Ausschnitt zu ändern – als ginge man an einen riesigen Druck ganz nah heran. Die Belichtung ändert sich nicht.
- **Balken** ${q(t.exposure.title)}, ${q(t.noise.title)}, ${q(t.movement.title)} und der Kasten ${q(t.outputSize.title)}: siehe oben.
- **Blitzzonen** im Diagramm: zu nah (überbelichtet), Reichweite, zu schwach.
- Nicht verraten, aber falls jemand fragt: Mit langer Brennweite (ab 200 mm KB) winkt eine scharf abgebildete, stehende Person manchmal nach einer Weile in die Kamera.`,
  },
  {
    title: 'Zustand und Bildschirm',
    text: `Die Antworten von Fotosim (\`state\`, \`derived\`) und was man dazu auf dem Bildschirm sieht. Einheiten: m, mm, s, Blendenstufen; Unschärfe in Vielfachen der Schärfegrenze (≤ 1 = scharf); \`null\` steht für unendlich.
- \`state.camera\`: die gespeicherten Einstellungen; \`derived.effective\`: was die Kamera wirklich benutzt (Bildunterschrift), \`effective.auto\`: was sie selbst gewählt hat (gesperrte Regler).
- \`derived.subject\`: das Motiv im Fokus, \`subject.sharp\` = im Fokus und nicht durch Bewegung verwischt (Verwacklung und Beugung zählen hier nicht, anders als beim Lächeln); \`derived.elements[]\`: dasselbe für jedes Element (\`focusBlur\` Fokus, \`movementBlur\` Bewegung).
- \`derived.dof\` (\`nearM\`–\`farM\`): der grüne Bereich im Diagramm; \`hyperfocalM\`: bei diesem Fokus reicht er bis unendlich.
- \`derived.exposure.cls\`: Balken ${q(t.exposure.title)}; \`noise.cls\`: Balken ${q(t.noise.title)}; \`subject.movementCls\`: Balken ${q(t.movement.title)}.
- \`derived.shake.cls\`: safe = ${q(t.shake.zoneHand)}, needsIS = ${q(t.shake.zoneIS)}, needsTripod = ${q(t.shake.zoneTripod)} (Bereich unter der Belichtungszeit, Bildunterschrift).
- \`derived.resolution\` und \`outputSize\`: Kasten ${q(t.outputSize.title)}; \`dynamicRange\`: ${q('… ausgebrannt')} / ${q('… abgesoffen')} in der Bildunterschrift; \`flash.zone\`: Blitzzonen im Diagramm; \`framing\`: Brennweite (KB), Bildwinkel, Cropfaktor, Naheinstellgrenze.`,
  },
  {
    title: 'Steuern per fotosim:set',
    text: `- Werte werden auf das gerundet, was eine Kamera anbietet; was gilt, steht in der Antwort.
- Im vereinfachten Modus sind nur Blende, Belichtungszeit, Brennweite, Fokus-Entfernung, Lichtsituation, die Entfernungen der Elemente und alle \`ui\`-Felder erlaubt – sonst Fehler ${q('simple')}. \`ui: { simple: false }\` im selben Patch schaltet vorher auf alle Einstellungen.
- Für Aufgaben mit einzelnen Reglern \`ui.controlView = "sliders"\` setzen.
- Die einbettende Seite kann den Modus für den Nutzer sperren (\`fotosim:config\` mit \`lock: ["mode"]\`); \`set\` ändert ihn weiterhin.
- Ebenso die Abstände von Personen und Hintergrund (\`lock: ["positions"]\`): Im Diagramm lassen sie sich nicht mehr verschieben (Antippen stellt weiter scharf), die Entfernungsfelder sind gesperrt; \`set\` ändert sie weiterhin.
- Mit \`fotosim:wave\` (optional \`person\`) winkt eine Person sofort in die Kamera, etwa 3 s lang und lächelnd; bei langer Belichtungszeit verwischt der Arm zum Fächer. Ohne \`person\` die größte im Bild. Wer ausgeblendet ist oder Auto fährt, winkt nicht (Fehler ${q('wave')}). Von selbst winkt eine Person, wenn eine Weile niemand etwas tut, ab etwa 100 mm (KB) Brennweite und wenn sie groß genug und scharf im Bild ist.
- Was die Kamera im aktuellen Modus selbst wählt, lässt sich zwar speichern, wirkt aber erst in einem Modus, der es dir überlässt.`,
  },
  {
    title: 'Handy-Layout',
    text: `Unter 761 px Breite eine Spalte in dieser Reihenfolge: Diagramm, Kamerabild mit Balken, ${q(t.outputSize.title)}, Szene, Kamera von oben, Regler, Erklärkasten, Kosten. Hochkant bleibt das Kamerabild beim Scrollen oben stehen (zugeklappt stattdessen das Diagramm). Ist das Bildfeld schmaler als 641 px, liegen die Balken als flacher Streifen unter dem Bild. Am Desktop: links Diagramm, Bild und Kästen, rechts Erklärkasten, Kamera und Regler, ab 1400 px eine dritte Spalte für Erklärkasten und Kosten.`,
  },
];
