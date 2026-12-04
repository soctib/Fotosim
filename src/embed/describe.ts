// Embed API: Fotosim describes itself for assistants that drive or explain it (a tutor that can't see
// the screen). The build writes it to dist/describe.json (vite.config.ts); it is not in the app bundle.
// - manual: German Markdown, from data/manual.de.ts (labels from texts.de.ts).
// - patchSchema: JSON Schema of `StatePatch` (the body of fotosim:set without type/v/id), with German
//   descriptions, usable as an LLM tool's input schema. Built from protocol.ts, so it can't drift.
// - configSchema: the same for the body of fotosim:config (show/hide parts and controls, locks).

import { CAMERA_LENSES } from '../data/cameraLenses';
import { CONTROLS, MANUAL_INTRO, PARTS, SECTIONS, type ManualEntry } from '../data/manual.de';
import {
  APERTURES,
  CONTROL_VIEWS,
  DIGITAL_ZOOM_RANGE,
  DISTANCE_RANGE_M,
  ELEMENT_IDS,
  EQUIVALENT_FOCAL_STEPS_MM,
  FILM_ISOS,
  ISOS,
  LENS_IDS,
  LIGHT_PRESET_IDS,
  LOCK_IDS,
  MODES,
  MOTIONS,
  CAMERA_MOTIONS,
  PROGRAM_SHIFT_RANGE,
  PROTOCOL_VERSION,
  SCANNER_IDS,
  SENSOR_IDS,
  SHUTTER_SPEEDS_S,
  SIMPLE_MODE_FIELDS,
  type ControlId,
  type PartId,
} from './protocol';
import { CONTROL_IDS, PART_IDS } from './visibility';

export interface Description {
  v: typeof PROTOCOL_VERSION;
  /** App version and build, e.g. "1.0.0+3028bea". */
  fotosim: string;
  manual: string;
  patchSchema: JsonSchema;
  configSchema: JsonSchema;
}

type JsonSchema = { [k: string]: unknown };

const SIMPLE_OK = 'Auch im vereinfachten Modus erlaubt.';
const SIMPLE_NO = 'Im vereinfachten Modus nur zusammen mit ui.simple = false (sonst Fehler "simple").';
const simpleNote = (list: readonly string[], k: string) => (list.includes(k) ? SIMPLE_OK : SIMPLE_NO);

const LENS_LIST = LENS_IDS.map((id) => {
  const l = CAMERA_LENSES[id];
  const range = l.teleEqMm > l.wideEqMm ? `${l.wideEqMm}–${l.teleEqMm}` : `${l.wideEqMm}`;
  const f = l.maxApertureWide === l.maxApertureTele ? `${l.maxApertureWide}` : `${l.maxApertureWide}–${l.maxApertureTele}`;
  return `${id} = ${range} mm f/${f}${id === 'theoretical' ? ' (gibt es nicht, perfekt scharf)' : ''}`;
}).join(', ');

const fmtShutter = (s: number) => (s >= 0.3 ? `${s}` : `1/${Math.round(1 / s)}`);

/** A property with a German description and a note on simplified mode. */
function prop(schema: JsonSchema, description: string, simple: string): JsonSchema {
  return { ...schema, description: `${description} ${simple}` };
}

function cameraSchema(): JsonSchema {
  const c = (k: string, schema: JsonSchema, d: string) => prop(schema, d, simpleNote(SIMPLE_MODE_FIELDS.camera, k));
  const pos = { type: 'number', exclusiveMinimum: 0 };
  const distance = { type: 'number', minimum: DISTANCE_RANGE_M.min, maximum: DISTANCE_RANGE_M.max };
  return {
    type: 'object',
    additionalProperties: false,
    properties: {
      sensorId: c('sensorId', { enum: [...SENSOR_IDS] }, 'Kameratyp (Sensor- bzw. Filmgröße). Ohne Brennweite im selben Patch bleibt der Bildwinkel erhalten.'),
      lensId: c('lensId', { enum: [...LENS_IDS] }, `Objektiv, Brennweiten als Kleinbild-Entsprechung: ${LENS_LIST}. Ohne Brennweite im selben Patch bleibt der Bildwinkel, soweit das Objektiv reicht. Bei Handys und der Kompaktkamera ignoriert.`),
      equivalentFocalMm: c(
        'equivalentFocalMm',
        pos,
        `Brennweite als Kleinbild-Entsprechung in mm (bequemer als focalLengthMm), z.B. ${EQUIVALENT_FOCAL_STEPS_MM.join(', ')}. Begrenzt auf den Bereich des Objektivs (Festbrennweiten haben nur eine) – für andere Brennweiten lensId mitschicken. Handys nehmen die nächste eingebaute Kamera. Nicht zusammen mit focalLengthMm.`,
      ),
      focalLengthMm: c('focalLengthMm', pos, 'Echte Brennweite in mm (nicht Kleinbild-Entsprechung). Nicht zusammen mit equivalentFocalMm.'),
      aperture: c(
        'aperture',
        { type: 'number', minimum: APERTURES[0], maximum: APERTURES[APERTURES.length - 1] },
        `Blendenzahl (f/…), wird auf Drittelstufen gerundet: ${APERTURES.join(', ')}. Das Objektiv begrenzt die größte Öffnung; in Tv, P und A wählt die Kamera (siehe derived.effective).`,
      ),
      shutterS: c(
        'shutterS',
        { type: 'number', minimum: SHUTTER_SPEEDS_S[SHUTTER_SPEEDS_S.length - 1], maximum: SHUTTER_SPEEDS_S[0] },
        `Belichtungszeit in Sekunden (1/250 s = 0.004), wird auf Drittelstufen gerundet (${fmtShutter(SHUTTER_SPEEDS_S[0])} s … ${fmtShutter(SHUTTER_SPEEDS_S[SHUTTER_SPEEDS_S.length - 1])} s; die Kamera begrenzt auf ihre kürzeste Zeit). In Av, P und A wählt die Kamera.`,
      ),
      iso: c(
        'iso',
        { type: 'number', minimum: ISOS[0], maximum: ISOS[ISOS.length - 1] },
        `Digital: ISO-Einstellung, gerundet auf Drittelstufen (${ISOS[0]}–${ISOS[ISOS.length - 1]}). Filmkamera: legt den Film ein (${FILM_ISOS.join(', ')}) und stellt das ISO-Rad passend.`,
      ),
      autoIso: c('autoIso', { type: 'boolean' }, 'Auto-ISO (wirkt in P, Av, Tv; nicht bei Film).'),
      filmDialIso: c('filmDialIso', { type: 'number', minimum: ISOS[0], maximum: ISOS[ISOS.length - 1] }, 'Filmkameras ohne DX: das ISO-Rad, nach dem der Belichtungsmesser rechnet. Weicht es vom Film ab, wird falsch belichtet.'),
      mode: c('mode', { enum: [...MODES] }, 'Modus: auto = Vollautomatik (A), P = Programm, Av = Blendenvorwahl, Tv = Zeitvorwahl, M = Manuell.'),
      flashOn: c('flashOn', { type: 'boolean' }, 'Blitz an (in auto entscheidet die Kamera).'),
      stabilized: c('stabilized', { type: 'boolean' }, 'Bildstabilisator.'),
      motion: c(
        'motion',
        { enum: [...CAMERA_MOTIONS] },
        'Du beim Auslösen: frozen = Stativ/angelehnt, still = stehend, pan = mitziehen (du stehst und schwenkst die Kamera mit dem bewegten Motiv: dem AF-Ziel, sonst der bewegten Person nächst der Fokus-Entfernung; sie bleibt fast scharf, alles andere verwischt mit dem Schwenk, der Hintergrund umso mehr, je weiter weg; bewegt sich nichts, wie stehend), walk = gehend, run = rennend, drive = im fahrenden Auto (Kamera auf Sitzhöhe).',
      ),
      focusDistanceM: c('focusDistanceM', distance, 'Fokus-Entfernung in m (wie die Fokuslinie). Näher als die Naheinstellgrenze wird begrenzt; wirkungslos, solange afTarget gesetzt ist.'),
      afTarget: c('afTarget', { enum: [...ELEMENT_IDS, null] }, 'Fokus nachführen (AF-C) auf ein Element, null = aus (Fokus von Hand).'),
      digitalZoom: c('digitalZoom', { type: 'number', minimum: DIGITAL_ZOOM_RANGE.min, maximum: DIGITAL_ZOOM_RANGE.max }, 'Digitalzoom-Faktor, 1 = ganzes Bild.'),
      scanner: c('scanner', { enum: [...SCANNER_IDS] }, 'Filmkameras: wie die Negative gescannt werden (lab = Labor-Scan, flatbed, filmScanner, cameraScan = abfotografiert, drum = Trommelscanner).'),
      programShift: c(
        'programShift',
        { type: 'integer', minimum: PROGRAM_SHIFT_RANGE.min, maximum: PROGRAM_SHIFT_RANGE.max },
        'Programmverschiebung in P, in Drittelstufen-Klicks (+ = längere Zeit und kleinere Öffnung, − = kürzere Zeit und offenere Blende).',
      ),
    },
  };
}

function sceneSchema(): JsonSchema {
  const element = (k: string, schema: JsonSchema, d: string) => prop(schema, d, simpleNote(SIMPLE_MODE_FIELDS.sceneElement, k));
  return {
    type: 'object',
    additionalProperties: false,
    properties: {
      lightPresetId: prop(
        { enum: [...LIGHT_PRESET_IDS] },
        'Lichtsituation, hell nach dunkel: sun = Sonne, cloudy = bewölkt, shade = Schatten, dusk = Dämmerung, office = helles Büro, livingRoom = Wohnzimmer abends, nightStreet = Straße nachts, candle = Kerzenlicht.',
        simpleNote(SIMPLE_MODE_FIELDS.scene, 'lightPresetId'),
      ),
      backlight: prop({ type: 'boolean' }, 'Gegenlicht.', simpleNote(SIMPLE_MODE_FIELDS.scene, 'backlight')),
      elements: {
        type: 'array',
        description: 'Änderungen an Person 1, Person 2 und Hintergrund, je Element über id; nur die angegebenen Felder ändern sich.',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['id'],
          properties: {
            id: { enum: [...ELEMENT_IDS], description: 'person1, person2 oder background.' },
            distanceM: element('distanceM', { type: 'number', minimum: DISTANCE_RANGE_M.min, maximum: DISTANCE_RANGE_M.max }, 'Entfernung von der Kamera in m.'),
            visible: element('visible', { type: 'boolean' }, 'Element anzeigen.'),
            motion: element('motion', { enum: [...MOTIONS] }, 'Wie sich die Person quer durchs Bild bewegt (frozen = regungslos, still = steht, walk = geht, run = rennt, drive = fährt Auto: dann im Bild als Auto mit der Person am offenen Fenster, in jeder Lichtsituation). Der Hintergrund nimmt nur frozen.'),
          },
        },
      },
    },
  };
}

function uiSchema(): JsonSchema {
  const u = (schema: JsonSchema, d: string) => prop(schema, d, SIMPLE_OK);
  return {
    type: 'object',
    additionalProperties: false,
    properties: {
      simple: u({ type: 'boolean' }, 'Vereinfachter Modus („Alle Einstellungen“ aus). true setzt die vereinfachte Ausgangslage; false zeigt alles.'),
      controlView: u({ enum: [...CONTROL_VIEWS] }, 'Bedienung: camera = Kamera von oben, sliders = Regler.'),
      logScale: u({ type: 'boolean' }, 'Diagramm: logarithmische Entfernungsachse.'),
      showDetails: u({ type: 'boolean' }, 'Diagramm: Unschärfekurve, Linie „scharf“ und y-Achse.'),
      loupe: u({ type: 'boolean' }, 'Kamerabild: Lupe (Unschärfe und Korn vergrößert gezeigt).'),
    },
  };
}

export function patchSchema(): JsonSchema {
  return {
    type: 'object',
    additionalProperties: false,
    description:
      'Änderung am Zustand von Fotosim (Nachricht fotosim:set). Nur angegebene Felder ändern sich; Werte werden auf das gerundet, was eine Kamera anbietet – was wirklich gilt, steht in der Antwort (state und derived.effective). ui wird zuerst angewendet, also gilt ui.simple = false schon für den Rest desselben Patches.',
    properties: { camera: cameraSchema(), scene: sceneSchema(), ui: uiSchema() },
  };
}

export function configSchema(): JsonSchema {
  return {
    type: 'object',
    additionalProperties: false,
    description:
      'Was die Seite zeigt und was gesperrt ist (Nachricht fotosim:config). Jede Konfiguration ersetzt die vorige komplett: Was fehlt, ist wieder sichtbar bzw. entsperrt; {} zeigt alles und entsperrt alles. Die aktuelle Konfiguration steht in jeder Antwort unter config.',
    properties: {
      show: {
        type: 'object',
        additionalProperties: false,
        description:
          'Positivliste: Nur was genannt ist, wird gezeigt, alles andere ist ganz ausgeblendet. show = {} zeigt alles. Die Teile und Bedienelemente erklärt die Anleitung. Der Titel ist eingebettet ohnehin ausgeblendet.',
        properties: {
          parts: {
            type: 'array',
            items: { enum: [...PART_IDS] },
            description: 'Gezeigte Teile der Seite. Weggelassen = alle Teile.',
          },
          controls: {
            type: 'array',
            items: { enum: [...CONTROL_IDS] },
            description:
              'Gezeigte Bedienelemente (Regler-Spalte und Szene). Weggelassen = alle Bedienelemente der gezeigten Teile. Einzelne Regler wie Blende, Zeit, ISO, Blitz und Fokus gibt es nur mit ui.controlView = "sliders" (fotosim:set).',
          },
        },
      },
      lock: {
        type: 'array',
        items: { enum: [...LOCK_IDS] },
        description:
          'Gesperrte Funktionen: sichtbar, aber der Lernende kann sie nicht ändern (fotosim:set kann es weiterhin). mode = Modus (Tasten, Moduswahlrad, bei Filmkameras „A“ an Zeitrad und Blendenring). Dazu allSettings ausblenden, denn der vereinfachte Modus stellt Av ein. positions = Abstände von Personen und Hintergrund (im Diagramm nicht mehr verschiebbar, Entfernungsfelder gesperrt; Antippen stellt weiter scharf).',
      },
      autoWave: {
        type: 'boolean',
        description:
          'false: Niemand winkt von sich aus (das Winken nach einer Weile Stillstand mit Teleobjektiv, danach 15 Minuten Pause). Dann winkt nur, wen fotosim:wave darum bittet. Weggelassen = true.',
      },
    },
  };
}

const entry = (id: string, e: ManualEntry) =>
  `### ${e.label} (\`${id}\`)\n\n${e.text}${e.fields ? `\n\nZustand: ${e.fields.map((f) => `\`${f}\``).join(', ')}` : ''}`;

export function manual(): string {
  return [
    `# Fotosim – Anleitung für Assistenten\n\n${MANUAL_INTRO}`,
    `## Teile der Seite\n\nIn Klammern die Kennung für fotosim:config (\`show.parts\`).\n\n${(Object.keys(PARTS) as PartId[]).map((id) => entry(id, PARTS[id])).join('\n\n')}`,
    `## Bedienelemente\n\nIn Klammern die Kennung für fotosim:config (\`show.controls\`). Eingebettete Aufgaben mit Einzelreglern brauchen \`ui.controlView = "sliders"\`, sonst zeigt die Kamera-Ansicht statt Blende, Zeit, ISO, Blitz und Fokus die gezeichnete Kamera.\n\n${(Object.keys(CONTROLS) as ControlId[]).map((id) => entry(id, CONTROLS[id])).join('\n\n')}`,
    ...SECTIONS.map((s) => `## ${s.title}\n\n${s.text}`),
  ].join('\n\n');
}

export function describe(build: string): Description {
  return { v: PROTOCOL_VERSION, fotosim: build, manual: manual(), patchSchema: patchSchema(), configSchema: configSchema() };
}
