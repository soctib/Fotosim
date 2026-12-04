// All on-screen text. Code stays English; add texts.en.ts later with `satisfies Texts`.

export const de = {
  /** BCP 47 locale for number formatting. */
  locale: 'de-DE',
  appTitle: 'Fotosim',
  appSubtitle: 'Schärfe, Belichtung und Rauschen zum Ausprobieren',
  /** Header switch: off = simplified mode (sun, full frame, Av; only aperture, shutter and focal length). */
  allSettings: 'Alle Einstellungen',
  kb: 'KB',

  sensors: {
    iphoneXR: 'iPhone XR (2018)',
    iphone15ProMax: 'iPhone 15 Pro Max (2023)',
    fairphone5: 'Fairphone 5 (2023)',
    oneInch: 'Kompaktkamera (1 Zoll)',
    mft: 'Micro Four Thirds',
    apsc: 'APS-C',
    fullFrame: 'Vollformat digital (Mittelklasse)',
    fullFramePro: 'Vollformat digital (Profi)',
    film35: 'Kleinbild analog (klassisch)',
    film35Dx: 'Kleinbild analog (modern, DX)',
    mf4433: 'Mittelformat digital (44×33)',
    mf645: 'Mittelformat 6×4,5 (Film)',
    mf66: 'Mittelformat 6×6 (Film)',
    mf67: 'Mittelformat 6×7 (Film)',
  },

  scanners: {
    lab: 'Labor-Scan (Standard)',
    flatbed: 'Flachbettscanner',
    filmScanner: 'Filmscanner',
    cameraScan: 'Abfotografiert (Digitalkamera)',
    drum: 'Trommelscanner',
  },

  /** A lens's name: focal range on this camera and widest aperture. */
  lensName: '{range} f/{aperture}',
  theoreticalLensName: 'Theoretisches {range} f/{aperture}',
  lensGroups: {
    kit: 'Günstige Zooms',
    pro: 'Profi-Zooms',
    prime: 'Festbrennweiten',
    theoretical: 'Theoretisch – gibt es nicht',
  },

  modes: {
    auto: {
      short: 'A',
      name: 'Vollautomatik',
      description: 'Die Kamera entscheidet alles – auch ISO und ob geblitzt wird.',
    },
    P: {
      short: 'P',
      name: 'Programm',
      description: 'Kamera wählt Blende und Zeit, du bestimmst ISO und Blitz.',
    },
    Av: {
      short: 'Av',
      name: 'Blendenvorwahl (Nikon/Sony: A)',
      description: 'Du wählst die Blende (Schärfentiefe), die Kamera die passende Zeit.',
    },
    Tv: {
      short: 'Tv',
      name: 'Zeitvorwahl (Nikon/Sony: S)',
      description: 'Du wählst die Belichtungszeit (Bewegung), die Kamera die Blende.',
    },
    M: {
      short: 'M',
      name: 'Manuell',
      description: 'Du stellst alles selbst ein. Der Belichtungsbalken zeigt, wie weit du daneben liegst.',
    },
  },

  light: {
    sun: 'Sonne',
    cloudy: 'Bewölkt',
    shade: 'Schatten / stark bewölkt',
    dusk: 'Dämmerung',
    office: 'Helles Büro',
    livingRoom: 'Wohnzimmer abends',
    nightStreet: 'Straße nachts',
    candle: 'Kerzenlicht',
  },

  controls: {
    focalLength: 'Brennweite',
    digitalZoom: 'Digitalzoom',
    /** Digital zoom slider value: factor, the matching full-frame focal length and the pixels left. */
    digitalZoomValue: '{factor}× (≙ {eq} mm {kb}, {mp} MP)',
    digitalZoomOff: 'aus – ganzes Bild',
    phoneModuleHint: 'Die {eq}-mm-Kamera wäre hier schärfer.',
    aperture: 'Blende',
    shutter: 'Belichtungszeit',
    iso: 'ISO',
    autoIso: 'Auto-ISO',
    /** Film cameras: which film is loaded (dropdown) and the camera's ISO dial (slider). */
    film: 'Film (ISO)',
    filmOption: 'ISO {iso}',
    isoDial: 'ISO-Rad an der Kamera',
    isoDialOver: 'Passt nicht zum Film (ISO {film}): {stops} überbelichtet',
    isoDialUnder: 'Passt nicht zum Film (ISO {film}): {stops} unterbelichtet',
    stop: 'Stufe',
    stops: 'Stufen',
    light: 'Lichtsituation',
    backlight: 'Gegenlicht',
    lightDarker: 'dunkler',
    lightBrighter: 'heller',
    mode: 'Modus',
    flash: 'Blitz',
    stabilized: 'Bildstabilisator',
    cameraMotion: 'Du beim Auslösen',
    focus: 'Fokus',
    sectionScene: 'Szene',
    sectionCamera: 'Kamera',
    sectionLens: 'Objektiv',
    cameraType: 'Kameratyp',
    lensType: 'Objektiv',
    scanner: 'Scan',
    builtInLensHint: 'Fest eingebaut.',
    /** Under the list while the theoretical lens is chosen. */
    theoreticalLensHint: 'Dieses Objektiv kann niemand bauen: Es ist überall perfekt scharf und deckt alle Brennweiten ab. Gut zum Ausprobieren.',
    primeHint: 'Festbrennweite: zoomt nicht.',
    zoomRangeHint: 'Dieses Objektiv: {range}',
    autofocus: 'Fokus nachführen',
    autofocusOff: 'Aus',
    autofocusHint: 'folgt {target} – zum Verstellen „Fokus nachführen“ ausschalten',
    autofocusShort: 'AF-C',
    logScale: 'Logarithmisch',
    details: 'Details',
    autoSetHint: 'von der Kamera gesetzt',
    autoIsoCapHint: 'Auto-ISO geht nur bis {iso} – heller wird es nur über Zeit, Blende oder Blitz',
    fixedApertureHint: 'beim Handy fest',
    lensLimitHint: 'Objektiv öffnet bei dieser Brennweite nur bis {aperture}',
    nearLimitHint: 'näher stellt dieses Objektiv nicht scharf: {min}',
    /** The embedding page (e.g. a lesson) fixed the mode. */
    modeLocked: 'Der Modus ist in dieser Aufgabe fest eingestellt.',
    positionsLocked: 'Die Abstände sind in dieser Aufgabe fest eingestellt.',
  },

  /** The camera seen from above (ui/camera), the second view of the controls. */
  camera: {
    viewSwitch: 'Bedienung',
    viewCamera: 'Kamera',
    viewSliders: 'Regler',
    drawing: 'Kamera von oben – Räder, Ringe und Tasten lassen sich bedienen',
    /** Printed on the top display and seven-segment strings. */
    lcdIso: 'ISO',
    /** Printed on the display of film bodies that read the DX code. */
    lcdDx: 'DX',
    lcdAuto: 'AUTO',
    lcdAperture: 'F',
    /** Printed parts. */
    speedlite: 'Blitz',
    waistFinder: 'Lichtschachtsucher',
    filmBack: 'Film-Rückteil',
    isoButton: 'ISO',
    dialAuto: 'A',
    phoneScreen: 'Display (umgeklappt)',
    viewfinder: 'Blick durch den Sucher',
    waistFinderView: 'Blick in den Lichtschacht',
    rearScreen: 'Rückdisplay (umgeklappt)',
    /** Engraving on primes, like on real barrels. */
    engraving: '{f} mm 1:{n}',
    /** Break mark on a lens drawn shorter than it is. */
    /** Labels over the values on the phone's screen card. */
    phoneLabels: { shutter: 'Zeit', aperture: 'Blende', iso: 'ISO', isoAuto: 'ISO auto' },
    phoneZoom: '{factor}×',
    filmIso: 'ASA {iso}',
    frontView: 'Von vorn: Eintrittspupille ⌀ {pupil} mm ({focal} mm ÷ {aperture}), Frontlinse ⌀ {front} mm',
    /** Accessible names of the controls. */
    labels: {
      mode: 'Modusrad',
      front: 'Vorderes Einstellrad',
      rear: 'Hinteres Einstellrad',
      controlRing: 'Einstellring am Objektiv',
      iso: 'ISO-Taste',
      flash: 'Blitzschuh – antippen steckt den Blitz auf oder ab',
      popup: 'Klappblitz',
      zoom: 'Zoomring',
      compactZoom: 'Zoom',
      focus: 'Fokusring',
      lcdShutter: 'Belichtungszeit im Display',
      lcdAperture: 'Blende im Display',
      lcdIso: 'ISO im Display',
      speed: 'Zeitenrad',
      aperture: 'Blendenring',
      filmIso: 'ISO-Rad (ASA)',
      phoneFlash: 'Blitz (LED)',
      phoneModule: 'Kamera {factor}×',
    },
    valueAuto: 'Automatik',
    valueNone: 'ohne Funktion',
    valueOn: 'an',
    valueOff: 'aus',
    /** One line under the drawing: what the dials do in this mode. */
    hints: {
      auto: 'A: Die Kamera wählt alles selbst – die Räder haben keine Funktion.',
      P: 'P: Die Kamera wählt Zeit und Blende. Das hintere Rad verschiebt das Programm: andere Kombination, gleiche Helligkeit.',
      Av: 'Av: Beide Räder stellen die Blende, die Kamera wählt die Zeit.',
      Tv: 'Tv: Beide Räder stellen die Zeit, die Kamera wählt die Blende.',
      M: 'M: Hinteres Rad = Zeit, vorderes Rad = Blende. Der Balken im Display zeigt, wie weit die Belichtung danebenliegt.',
      film: 'Zeitenrad und Blendenring: „A“ überlässt den Wert der Kamera. Beide auf A = P, nur das Zeitenrad = Av, nur der Ring = Tv, keins = M. Das ASA-Fenster ist das ISO-Rad: Es muss zum eingelegten Film passen.',
      phone: 'Beim Handy ist die Blende fest. Zeit und ISO stellst du auf dem Display ein (seitlich ziehen), darunter wählst du die Kamera (0,5×, 1×, …) und den Blitz.',
      /** Appended for lenses without a zoom ring. */
      prime: 'Festbrennweite: kein Zoomring.',
    },
    msg: {
      phoneDrag: 'Zum Verstellen seitlich ziehen.',
      cameraSetsShutter: 'In {mode} wählt die Kamera die Zeit.',
      cameraSetsAperture: 'In {mode} wählt die Kamera die Blende.',
      cameraSetsIso: 'In {mode} wählt die Kamera die ISO.',
      cameraSetsAll: 'In A wählt die Kamera alles selbst.',
      cameraSetsFlash: 'In A entscheidet die Kamera, ob sie blitzt.',
      frontInP: 'In P verschiebt das hintere Rad das Programm.',
      shift: 'Programmverschiebung: andere Kombination, gleiche Helligkeit.',
      isoEdit: 'ISO: jetzt ein Rad drehen. Nochmal ISO drücken zum Beenden.',
      isoDone: 'ISO eingestellt.',
      flashOn: 'Blitz aufgesteckt.',
      flashOff: 'Blitz abgenommen.',
      tracking: 'Der Fokus folgt {target} – zum Drehen „Fokus nachführen“ ausschalten.',
      fixedAperture: 'Beim Handy ist die Blende fest.',
      filmIso: 'ISO-Rad (früher ASA): auf den eingelegten Film stellen, hier ISO {film}. Der Belichtungsmesser rechnet mit dem Wert am Rad – zum Verstellen seitlich ziehen.',
      dxIso: 'Die Kamera liest die ISO selbst von der Filmpatrone ab (DX-Code): ISO {iso}. Den Film wählst du unter „Film (ISO)“.',
      filmMode: 'Modus jetzt: {mode}',
    },
  },

  elements: {
    person1: 'Person 1',
    person2: 'Person 2',
    background: 'Hintergrund',
    visible: 'Anzeigen',
    distance: 'Entfernung',
    focusHere: 'Hierauf fokussieren',
    focusHereShort: 'Fokussieren',
    motion: 'Bewegung',
  },

  motion: {
    // How the photographer holds the camera.
    camera: {
      frozen: 'auf Stativ oder angelehnt',
      still: 'stehend',
      pan: 'mitziehen (Kamera schwenkt mit)',
      walk: 'gehend',
      run: 'rennend',
      drive: 'im fahrenden Auto',
    },
    // How a person moves (shown in their row of the scene panel).
    subject: {
      frozen: 'regungslos',
      still: 'steht',
      walk: 'geht',
      run: 'rennt',
      drive: 'fährt Auto',
    },
    blurred: 'Bewegung verwischt {names}',
    and: ' und ',
  },

  exposure: {
    title: 'Belichtung',
    strongUnder: 'stark unterbelichtet',
    slightUnder: 'leicht unterbelichtet',
    ok: 'passt',
    slightOver: 'leicht überbelichtet',
    strongOver: 'stark überbelichtet',
    stops: '{value} Blendenstufen',
  },

  noise: {
    title: 'Rauschen',
    low: 'gering',
    medium: 'sichtbar',
    high: 'stark',
    veryHigh: 'sehr stark',
    equivalentIso: 'entspricht ISO {iso} an Vollformat',
  },

  movement: {
    title: 'Bewegung',
    sharp: 'scharf',
    slight: 'leicht verwischt',
    visible: 'verwischt',
    strong: 'stark verwischt',
    value: '{name}: {speed} km/h relativ zu dir',
    none: 'nichts im Bild',
  },

  // The flash bar (only while the flash is on): the power TTL fires the flash at, as on a speedlight.
  // The verdict below says whether the ambient light leaves a ghost of a moving subject.
  flashBar: {
    title: 'Blitz',
    // Power on the ticks' scale (1/1 … 1/128), then how long the burst lasts.
    value: '{power}\n{burst}',
    // Infobox: "mit voller Leistung".
    powerFullDative: 'voller',
    clean: 'friert ein',
    faintGhost: 'leichtes Geisterbild',
    ghost: 'Geisterbild',
    ambient: 'wirkt kaum',
    outOfReach: 'zu weit weg',
  },

  resolution: {
    title: 'Auflösung',
    megapixels: '{value} MP',
    /** Box headline: effective megapixels, then how close they come to the medium's ceiling. */
    headlineLabel: 'effektive Auflösung',
    reached: '{pct} % von dem, was der Sensor schafft: {ceiling} MP',
    reachedFilm: '{pct} % von dem, was der Film schafft: {ceiling} MP',
    file: 'Datei: {nominal} MP',
    fileZoom: 'nach {factor}× Digitalzoom · Datei: {nominal} MP',
    fileFilm: 'Scan: {nominal} MP',
    /** Factors in the loss list (pixels and film are the ceiling, never a loss). */
    factors: {
      pixels: 'Pixelraster',
      diffraction: 'Beugung (kleine Blende)',
      lens: 'Objektiv (Schärfe)',
      defocus: 'Nicht im Fokus',
      motion: 'Motiv bewegt sich',
      shake: 'Kamera wackelt',
      processing: 'Rauschfilter',
      film: 'Film',
      scanner: 'Scan',
    },
    /** One sentence on the largest loss; pixels/film: at the ceiling, nothing worth pointing at. */
    because: {
      pixels: 'Mehr holt dieser Sensor nicht heraus – mehr Detail gibt es nur mit mehr Pixeln oder näher dran.',
      diffraction:
        'Am meisten kostet die Beugung bei {aperture}: Je kleiner die Öffnung (je größer die Blendenzahl), desto weicher wird alles. Eine kleinere Blendenzahl hilft, z.B. f/8 statt f/16. Ganz offen ist allerdings das Objektiv am unschärfsten – meist liegt das schärfste Bild irgendwo dazwischen.',
      lens: 'Am meisten kostet das winzige Handy-Objektiv – daran lässt sich nichts ändern.',
      defocus: 'Am meisten kostet die Unschärfe: Das Motiv liegt nicht genau im Fokus.',
      motion: 'Am meisten kostet die Bewegung des Motivs – eine kürzere Zeit hilft.',
      shake: 'Am meisten kostet die Verwacklung – kürzere Zeit, Stabilisator oder Stativ helfen.',
      processing:
        'Am meisten kostet die Rauschunterdrückung: Sie bügelt feine Details weg („Aquarell-Look“). Mehr Licht hilft am meisten; Handys filtern früher und kräftiger als Kameras.',
      film: 'Mehr hält dieser Film nicht fest – feineres Korn und mehr Detail hat ein langsamerer Film (niedrigere ISO).',
      scanner: 'Am meisten kostet der Scan: Auf dem Film steckt mehr, als dieser Scan herausholt.',
    },
    /** Interchangeable lenses: what would make the lens draw sharper (model: lensBlurCause). */
    becauseLens: {
      wideOpen: 'Am meisten kostet das Objektiv: So weit offen ({aperture}) ist es am unschärfsten – eine größere Blendenzahl hilft, z.B. f/8.',
      zoomEnd: 'Am meisten kostet das Objektiv: Am Ende seines Zoombereichs ist es etwas unschärfer – etwas zur Mitte hin zoomen hilft.',
      design: {
        builtIn: 'Am meisten kostet das Objektiv: Mehr gibt das eingebaute Zoom nicht her – ein größerer Sensor mit einem besseren Objektiv wird schärfer.',
        kit: 'Am meisten kostet das Objektiv: Mehr gibt dieses günstige Zoom nicht her – Profi-Zooms und Festbrennweiten sind schärfer.',
        pro: 'Am meisten kostet das Objektiv: Mehr gibt dieses Zoom nicht her – eine Festbrennweite ist schärfer.',
        theoretical: 'Am meisten kostet das Objektiv.',
        prime:
          'Am meisten kostet das Objektiv – und mehr gibt kein Objektiv her: Der {medium} zeigt feinere Details, als selbst sehr gute Objektive liefern. Bei so hoher Auflösung ist das normal.',
      },
    },
    medium: { pixels: 'Sensor', film: 'Film' },
    /** Phones have a fixed aperture: diffraction is just the price of tiny pixels. */
    becauseDiffractionPhone:
      'Am meisten kostet die Beugung: Bei so winzigen Pixeln macht sie schon die offene Blende weich – die Grenze kleiner Sensoren.',
    detailTitle: 'Detail',
    lossesTitle: 'Verlust an Detail durch',
    /** Where noise keeps the photo from looking clean (model: outputSize.noiseShows). */
    noiseShows: {
      never: 'Stört in keiner Größe.',
      close: 'Fällt erst auf, wenn du nah an ein großes Bild gehst.',
      always: 'Stört auch mit Abstand.',
    },
  },

  outputSize: {
    title: 'Wofür reicht das Foto?',
    size: 'Größe',
    close: 'aus 30 cm',
    normal: 'mit Abstand',
    need: 'MP nötig',
    targets: {
      phone: 'Handy',
      fullHd: 'Full-HD-Monitor',
      uhd: '4K-Monitor',
      p10x15: '10 × 15 cm',
      p13x18: '13 × 18 cm',
      a4: 'A4',
      a3: 'A3',
      p50x70: '50 × 70 cm',
      p100x150: '100 × 150 cm',
    },
    verdicts: { sharp: 'gestochen scharf', ok: 'ordentlich', soft: 'weich' },
    /** Next to ~ and ✗: what is missing. */
    limits: { resolution: 'MP', noise: 'Korn' },
    limitsLong: { resolution: 'zu wenig MP', noise: 'körnig' },
    /** Joins several limits. */
    and: '+',
    legend: '✓ gestochen scharf · ~ ordentlich · ✗ schlecht. MP: zu wenig Detail · Korn: Rauschen stört',
    summaryClose: {
      sharp: 'Aus der Nähe gestochen scharf bis {size}{beyond}.',
      ok: 'Aus der Nähe ordentlich bis {size}{beyond}.',
      none: 'Aus der Nähe in jeder Druckgröße {flaw}.',
    },
    beyond: { resolution: ' – größer fehlen MP', noise: ' – größer wird es körnig', both: ' – größer fehlen MP und es wird körnig' },
    flaw: { resolution: 'weich', noise: 'körnig', both: 'weich und körnig' },
    summaryNormal: {
      sharp: 'Mit Abstand betrachtet reicht es für jede Größe.',
      ok: 'Mit Abstand betrachtet ordentlich in jeder Größe.',
      okGrainy: 'Mit Abstand betrachtet etwas körnig, aber scharf genug für jede Größe.',
      soft: 'Auch mit Abstand betrachtet {flaw}.',
    },
  },

  shake: {
    safe: 'aus der Hand',
    needsIS: 'aus der Hand nur mit Stabilisator',
    needsTripod: 'Stativ nötig',
    zoneTripod: 'Stativ',
    zoneIS: 'Hand + IS',
    zoneHand: 'Hand',
  },

  flash: {
    zoneTooClose: 'zu nah',
    zoneRange: 'Blitzreichweite',
    // Ambient light alone is enough: the flash only fills in, at minimum power.
    zoneFill: 'Blitz hellt auf',
    zoneWeak: 'Blitz zu schwach',
  },

  graph: {
    distance: 'Entfernung (m)',
    sharpness: 'Unschärfe',
    sharp: 'scharf',
    unsharp: 'unscharf',
    dof: 'Schärfentiefe',
    dofRange: 'Schärfentiefe {range}',
    infinity: '∞',
    unit: 'm',
    camera: 'Kamera',
    cameraTitle: 'Kamera – von hier aus wird die Entfernung gemessen',
    meters: '{value} m',
    blurTimes: '{value}×',
    resetView: 'Ansicht zurücksetzen',
    hintLog: 'Personen und Fokuslinie ziehen · Antippen stellt scharf',
    hintAutofocus: 'Personen ziehen – der Fokus folgt',
    hintLinear: 'Antippen stellt scharf · Ziehen verschiebt · Mausrad oder zwei Finger zoomen',
    hintLinearAutofocus: 'Personen ziehen – der Fokus folgt · Mausrad oder zwei Finger zoomen',
    // The embedding page locked the distances (lock "positions").
    hintLogLocked: 'Fokuslinie ziehen · Antippen stellt scharf',
    hintAutofocusLocked: 'Die Abstände sind fest eingestellt – der Fokus folgt',
    hintLinearAutofocusLocked: 'Die Abstände sind fest eingestellt · Mausrad oder zwei Finger zoomen',
  },

  sim: {
    title: 'Kamerabild',
    group: 'Kamerabild · Belichtung · Rauschen',
    // Folded: the heading carries the verdict instead.
    groupFolded: 'Kamerabild – {exposure}, {noise}',
    exposureVerdict: {
      strongUnder: 'stark unterbelichtet',
      slightUnder: 'leicht unterbelichtet',
      ok: 'richtig belichtet',
      slightOver: 'leicht überbelichtet',
      strongOver: 'stark überbelichtet',
    },
    noiseVerdict: {
      low: 'rauscharm',
      medium: 'leicht verrauscht',
      high: 'verrauscht',
      veryHigh: 'stark verrauscht',
    },
    caption: '{shutter} · {aperture} · ISO {iso}',
    zoomCaption: '{factor}× Digitalzoom',
    loupe: 'Lupe',
    loupeCaption: 'Lupe {factor}×',
    /** Layers beyond the dynamic range, named in the caption: "Himmel ausgebrannt". */
    layers: { sky: 'Himmel', skyIndoor: 'Wand', person1: 'Person 1', person2: 'Person 2', background: 'Hintergrund' },
    clipped: '{names} ausgebrannt',
    crushed: '{names} abgesoffen',
    resize: 'Größe des Kamerabilds ändern (ziehen oder Pfeiltasten, Doppelklick setzt zurück)',
  },

  costs: {
    title: 'Kosten',
    camera: 'Kamera',
    phone: 'Handy',
    lens: 'Objektiv',
    tripod: 'Stativ',
    total: 'Summe',
    price: '{min} – {max} €',
    builtIn: 'eingebaut',
    used: 'gebraucht',
    intro: 'Grobe Preise für das, was du gerade eingestellt hast – nur Größenordnungen.',
    usedNote: 'Gibt es nur noch gebraucht – die Preise schwanken stark.',
    filmNote: 'Dazu kommt jeder Film: mit Entwicklung und Scan etwa {min}–{max} € für {frames} Bilder, also rund {perFrame} € pro Bild.',
    mediumFormatFilmNote: 'Zooms und sehr lichtstarke Objektive gibt es für Mittelformat-Film kaum – der Preis gilt fürs Nächstbeste.',
    examples: {
      iphoneXR: '',
      iphone15ProMax: '',
      fairphone5: '',
      oneInch: 'z.B. Sony RX100, Canon G7 X',
      mft: 'z.B. OM System OM-5, Panasonic G9 II',
      apsc: 'z.B. Canon R50, Sony A6400, Fujifilm X-T5',
      fullFrame: 'z.B. Canon RP, Nikon Z5 bis Sony A7 IV, Canon R6 II',
      fullFramePro: 'z.B. Nikon Z8, Canon R5 II, Sony A1 II',
      film35: 'z.B. Canon AE-1 Program, Minolta X-700, Pentax ME Super',
      film35Dx: 'z.B. Nikon F100, Canon EOS 3, Nikon F6',
      mf4433: 'z.B. Fujifilm GFX 100S II, Hasselblad X2D',
      mf645: 'z.B. Mamiya 645, Pentax 645',
      mf66: 'z.B. Yashica Mat, Hasselblad 500C/M, Rolleiflex',
      mf67: 'z.B. Pentax 67, Mamiya RZ67, Mamiya 7',
    },
    theoretical: 'theoretisch, nicht erhältlich',
    free: '0 €',
    tripodFor: {
      phone: 'kleines Stativ mit Handyhalter',
      camera: 'vom Reisestativ bis zum stabilen Karbon-Stativ',
    },
  },

  // Infobox titles, keyed like `info`.
  /** Summary of the folded infobox (unfolded it shows the current title). */
  infoFolded: 'Hilfe',

  infoTitles: {
    sensor: 'Kameratyp',
    lens: 'Objektiv',
    focalLength: 'Brennweite',
    digitalZoom: 'Digitalzoom',
    aperture: 'Blende',
    shutter: 'Belichtungszeit',
    iso: 'ISO',
    isoFilm: 'ISO (ASA) beim Film',
    isoFilmDx: 'ISO (ASA) beim Film',
    film: 'Film',
    light: 'Lichtsituation',
    backlight: 'Gegenlicht und Dynamikumfang',
    mode: 'Modus',
    flash: 'Blitz',
    focus: 'Fokus',
    autofocus: 'Fokus nachführen',
    stabilized: 'Bildstabilisator',
    cameraMotion: 'Du beim Auslösen',
    motion: 'Bewegung',
    shutterTripod: 'Belichtungszeit',
    movement: 'Bewegungsunschärfe',
    flashShare: 'Blitzleistung',
    exposure: 'Belichtung',
    noise: 'Rauschen',
    resolution: 'Effektive Auflösung',
    lossDiffraction: 'Verlust: Beugung',
    lossLens: 'Verlust: Objektiv',
    lossDefocus: 'Verlust: Fokus',
    lossMotion: 'Verlust: Motiv bewegt sich',
    lossShake: 'Verlust: Kamera wackelt',
    lossProcessing: 'Verlust: Rauschfilter',
    lossScanner: 'Verlust: Scan',
    output: 'Wofür reicht das Foto?',
    scanner: 'Scan',
    graph: 'Schärfekurve',
    graphSimple: 'Schärfentiefe',
    sim: 'Kamerabild',
    loupe: 'Lupe',
    cameraPanel: 'Kamera von oben',
  },

  // Infobox: shown for the last clicked/tapped element. {placeholders} get live values.
  info: {
    sensor:
      'Der Kameratyp steht für die Sensor- oder Filmgröße. Ein größerer Sensor sammelt mehr Licht: weniger Rauschen und bei gleicher Blende weniger Schärfentiefe, aber dieselbe Belichtungszeit. Faustregel: Brennweite und Blende mal Cropfaktor ergeben den Kleinbild-Wert; f/1.8 am iPhone XR wirkt wie f/11 an Vollformat.',
    lens: 'Das Objektiv legt fest, wie weit die Blende aufgeht. Zooms decken einen Bereich ab, Festbrennweiten nur eine Brennweite – dafür sind sie lichtstärker und schärfer. Günstige Zooms sind lichtschwach, gerade am langen Ende. Lichtstarke Objektive (kleine Blendenzahl) kosten mehr, lassen mehr Licht herein und machen den Hintergrund unschärfer. Gerade: größte Blende {maxAperture}.',
    focalLength:
      'Die Brennweite bestimmt den Bildausschnitt. Angegeben ist die echte Brennweite und in Klammern, was sie an Kleinbild entspricht. Lange Brennweiten verwackeln leichter.',
    digitalZoom:
      'Digitalzoom schneidet nur einen Ausschnitt aus dem Foto und vergrößert ihn – Detail kommt keins dazu. Hier bleiben {mp} MP übrig; Rauschen, Unschärfe und irgendwann die Pixel werden sichtbar. Auch die Schärfentiefe schrumpft (der Rahmen im Graph zeigt sie ohne Zoom): Am Objektiv ändert sich nichts, aber was im ganzen Bild noch als scharf durchging, ist vergrößert sichtbar unscharf. Ein 2×-Ausschnitt aus 50 mm hat etwa die halbe Schärfentiefe, echte 100 mm nur ein Viertel. Mehr Detail gibt es nur näher dran („Zoom mit den Füßen“) oder mit längerer Brennweite.',
    aperture:
      'Kleine Blendenzahl = große Öffnung: mehr Licht, weniger Schärfentiefe. Aktuell: {aperture}, das entspricht {eqAperture} an Kleinbild.',
    shutter:
      'Wie lange der Sensor belichtet wird. Länger = heller, aber Bewegung und Verwacklung werden sichtbar. Aus der Hand bis etwa {handLimit}, mit Stabilisator bis etwa {isLimit}.',
    shutterTripod:
      'Wie lange der Sensor belichtet wird. Länger = heller. Auf dem Stativ verwackelt nichts, auch nicht bei sekundenlangen Zeiten – was sich bewegt, verwischt aber trotzdem.',
    cameraMotion:
      'Wie ruhig du die Kamera hältst. Auf dem Stativ oder fest angelehnt verwackelt nichts. Im Gehen, Rennen oder aus dem Auto wackelt sie stärker: Für Aufnahmen aus der Hand brauchst du kürzere Zeiten – die Bereiche unter der Belichtungszeit rücken mit. Bewegst du dich, verwischt außerdem alles, was stillsteht, und zwar Nahes stärker als Fernes. Wer sich so schnell wie du in dieselbe Richtung bewegt, bleibt dagegen scharf.',
    motion:
      'Wie sich die Person bewegt (quer durchs Bild). Während der Belichtung legt sie ein Stück Weg zurück und verwischt – je schneller, je näher und je länger die Brennweite, desto stärker. Auch wer still steht, schwankt und atmet ein wenig. Gegen Bewegung hilft nur eine kürzere Zeit, weder Stabilisator noch Stativ. Bewegst du dich mit, zählt nur der Unterschied: Gehst du neben jemandem her, bleibt er scharf.',
    flashShare:
      'Wie stark die Kamera den Blitz zündet: gerade mit {power} Leistung, {burst} lang. Die Marken: volle Leistung (1/1), 1/8 und die kleinste (1/128).\n\nDie Kamera misst beim Blitzen mit (TTL) und dosiert den Blitz so, dass {subject} richtig belichtet wird. Ist schon viel Umgebungslicht da – mehr ISO, eine offenere Blende, eine längere Zeit –, blitzt sie schwächer. Steht das Motiv weiter weg, blitzt sie stärker, bis zur vollen Leistung; reicht auch die nicht, wird es zu dunkel ({outOfReach}). Je schwächer der Blitz, desto kürzer leuchtet er.\n\nDer kurze Blitz friert ein, was er beleuchtet. Das Umgebungslicht wirkt dagegen die ganze Belichtungszeit lang und legt über ein bewegtes Motiv ein verwischtes Geisterbild. Gerade kommen {share} des Lichts auf {subject} vom Blitz: ab 95 % sieht man kein Geisterbild, unter 75 % ein deutliches, unter 25 % {ambient}. Darum wird ein bewegtes Motiv mit mehr ISO unschärfer, obwohl die Belichtung stimmt. Weniger ISO, eine kürzere Zeit (bis 1/250 s) oder eine größere Blendenzahl helfen.',
    movement:
      'Wie stark das Motiv im Fokus ({subject}) während der Belichtung verwischt, weil es sich gegenüber dir bewegt. Über der Linie gilt es nicht mehr als scharf. Dagegen hilft eine kürzere Zeit, mehr Abstand, eine kürzere Brennweite, der Blitz – oder du bewegst dich mit. Das Verwackeln deiner Hand zeigt dagegen der Bereich unter der Belichtungszeit.',
    iso: 'Verstärkung des Signals. Höhere ISO = heller, aber mehr Rauschen. Der Name stammt vom Film, wo er die Empfindlichkeit angibt – früher hieß der Wert dort ASA.',
    isoFilm:
      'Beim Film legt der eingelegte Film die Empfindlichkeit fest, nicht die Kamera. Früher hieß der Wert ASA – ISO 400 und ASA 400 sind dasselbe.\n\nAm ISO-Rad der Kamera stellst du ein, welcher Film drin ist; danach richtet sich der Belichtungsmesser. Stimmt das Rad nicht, belichtet die Kamera falsch, ohne es zu merken: Steht es auf 100 bei einem 400er-Film, wird jedes Bild zwei Stufen überbelichtet – die Anzeige sagt trotzdem „passt“. Farbnegativfilm verzeiht Überbelichtung, Unterbelichtung kaum.',
    isoFilmDx:
      'Beim Film legt der eingelegte Film die Empfindlichkeit fest, nicht die Kamera. Früher hieß der Wert ASA – ISO 400 und ASA 400 sind dasselbe.\n\nDiese Kamera liest sie selbst ab: über den DX-Code, das Schachbrettmuster auf der Filmpatrone. Ältere Kameras haben dafür ein ISO-Rad, das du von Hand auf den Film einstellen musst – vergisst du es, ist die ganze Rolle falsch belichtet.',
    film: 'Welcher Film in der Kamera liegt. Die Zahl ist seine Empfindlichkeit (ISO, früher ASA): 100er für Sonne, 400er als Allrounder, 1600 bis 3200 für wenig Licht – mit deutlich gröberem Korn. Ein Film gilt für die ganze Rolle: Wechseln kannst du erst, wenn sie voll ist.',
    light: 'Wie hell die Szene ist. Sonne ist rund 500-mal heller als ein Wohnzimmer am Abend.',
    backlight:
      'Gegenlicht: Die Sonne steht hinter der Person, ihr Gesicht liegt im eigenen Schatten – der Himmel dahinter ist vier, fünf Blendenstufen heller. So viel Kontrast hält ein einzelnes Digitalbild nicht: Belichtet die Kamera fürs Gesicht, brennt der Himmel weiß aus; belichtest du für den Himmel, wird das Gesicht dunkel.\n\nDer Dynamikumfang ist der Bereich zwischen reinem Weiß und Schwarz, in dem noch Zeichnung bleibt. Gerade: {range} Blendenstufen, reines Weiß ab {clip} über der richtigen Belichtung. Größere und neuere Sensoren halten mehr; hohe ISO kostet Umfang in den Schatten. Farbnegativfilm verzeiht etwa fünf Stufen Überbelichtung. Handys tricksen mit HDR: Sie verrechnen mehrere kurz belichtete Bilder, damit der Himmel nicht ausbrennt.\n\nDie klassische Rettung ist der Aufhellblitz: Der Blitz hellt das Gesicht auf, die Kamera kann für den Himmel belichten. Im prallen Sonnenlicht reicht ein eingebauter Blitz aber nur ein, zwei Meter weit – schneller als die Blitzsynchronzeit (1/250 s) geht es nicht.',
    mode: 'Der Modus legt fest, was du einstellst und was die Kamera übernimmt.',
    stabilized:
      'Der Stabilisator gleicht kleine Wackler der Hand aus – etwa zwei Blendenstufen längere Zeiten werden möglich. Gegen Bewegung der Personen hilft er nicht.',
    flash:
      'Der Blitz reicht nur ein paar Meter. Was weiter weg ist, bleibt dunkel. Im Graph siehst du die Reichweite.\n\nDer Blitz ist ein sehr kurzer Lichtblitz – 1/1000 s bei voller Leistung, gedrosselt noch viel kürzer. Was sein Licht abbekommt, friert er ein, auch wenn die Belichtungszeit länger ist. Das restliche Umgebungslicht wirkt aber die ganze Belichtungszeit lang: Ist es hell genug, liegt ein verwischter Schatten über dem eingefrorenen Bild. Im Dunkeln friert der Blitz Bewegung also gut ein, im Sonnenlicht kaum.\n\n Bei Gegenlicht hellt er das Gesicht auf, und die Kamera kann für den hellen Hintergrund belichten (Aufhellblitz).',
    focus:
      'Auf diese Entfernung ist scharfgestellt. Davor und dahinter wird es allmählich unscharf. Schärfentiefe gerade: {dof}.',
    exposure:
      'Zeigt, wie weit die Belichtung des Motivs im Fokus vom Ideal abweicht, in Blendenstufen. Eine Stufe = doppelt bzw. halb so viel Licht.\n\nWas viel heller oder dunkler ist als das Motiv, kann trotzdem ausbrennen (reines Weiß) oder absaufen (Schwarz): Gerade bleibt Zeichnung von {floor} bis {clip} Blendenstufen um die richtige Belichtung – das nennt man Dynamikumfang. Was darüber oder darunter liegt, steht unter dem Kamerabild.',
    noise:
      'Rauschen hängt von ISO und Sensorgröße ab. Ein kleiner Sensor rauscht bei ISO 100 etwa so wie Vollformat bei viel höherer ISO. Handys gleichen einen Teil davon aus: Sie nehmen mehrere Bilder kurz hintereinander auf und verrechnen sie – neuere Handys mehr als ältere.',
    lossDiffraction:
      'Licht läuft hinter einer kleinen Öffnung auseinander. Je größer die Blendenzahl (f/11, f/16 …), desto kleiner die Öffnung und desto weicher jedes Detail – auch mit perfektem Objektiv. Gerade: {aperture}.\n\nEs hilft eine kleinere Blendenzahl, z.B. f/8 statt f/16.',
    lossLens:
      'Kein Objektiv ist perfekt scharf. Mit weit offener Blende (kleine Blendenzahl) und an den Enden des Zoombereichs ist es am unschärfsten.\n\nEs hilft eine etwas größere Blendenzahl (z.B. f/8 statt f/2.8), zur Mitte hin zu zoomen oder ein schärferes Objektiv.\n\nBei sehr großen Blendenzahlen macht dann die Beugung alles wieder weicher.',
    lossDefocus:
      'Das Motiv liegt nicht genau in der Entfernung, auf die scharfgestellt ist.\n\nEs hilft, auf das Motiv scharfzustellen, oder eine größere Blendenzahl: Sie vergrößert den scharfen Bereich.',
    lossMotion:
      'Das Motiv bewegt sich während der Belichtung durchs Bild und verwischt – der Rest bleibt scharf. Auch deine eigene Bewegung zählt, zum Beispiel aus dem fahrenden Auto.\n\nEs hilft eine kürzere Zeit. Ein Stativ oder Stabilisator hilft hier nicht.',
    lossShake:
      'Deine Hände wackeln während der Belichtung: Das ganze Bild verwischt, auch der Hintergrund.\n\nEs hilft eine kürzere Zeit, der Stabilisator, ein Stativ oder eine kürzere Brennweite.',
    lossProcessing:
      'Bei viel Rauschen glättet die Kamera das Bild und wischt dabei feine Details weg. Das Rauschen, das übrig bleibt, steht unter „Rauschen“.\n\nEs hilft mehr Licht auf dem Sensor: längere Zeit oder kleinere Blendenzahl – dann reicht eine niedrigere ISO.',
    lossScanner:
      'Der Scan holt nicht alles vom Film herunter.\n\nEs hilft ein besserer Scan.',
    resolution:
      'Wie viel feine Struktur vom Motiv im Fokus wirklich im Foto steckt. Obergrenze: was der Sensor mit perfektem Objektiv schafft – etwa 80 % seiner Pixel, da jedes nur eine Farbe misst. Erreicht und Verluste ergeben zusammen 100 %.\n\n„Effektive Pixel“ im Datenblatt sind etwas anderes: nur die Pixelzahl der Datei.',
    output:
      'Aus 30 cm (Fotobuch, Abzug, Handy) braucht ein großer Druck viele Pixel. Mit Abstand (so weit, wie das Bild groß ist) genügt jeder Größe dasselbe: etwa {sharpMp} MP.\n\nBildschirme zeigen höchstens ihre eigenen Pixel (6,1″-Handy, nur aus der Hand; 24″ Full HD; 27″ 4K). Für ✓ muss zweierlei stimmen: genug effektive MP („MP nötig“ gilt aus 30 cm) und wenig genug Rauschen. Starkes Rauschen kostet eine Stufe; aus der Nähe fällt es mehr auf.',
    scanner:
      'Ein Negativ wird erst durch den Scan zur Datei – und der Scan entscheidet oft, wie viel vom Film übrig bleibt. Der Standard-Scan vom Labor hat nur etwa 6 MP; ein Filmscanner oder eine abfotografierende Digitalkamera holt deutlich mehr heraus, ein Trommelscanner fast alles. Bei Mittelformat bringt der größere Film mehr Pixel bei gleicher Scan-Dichte.',
    graphSimple:
      'Der grüne Bereich ist die Schärfentiefe: Was darin steht, wird scharf. Personen, Hintergrund und Fokuslinie kannst du verschieben. Mit „Details“ siehst du die ganze Schärfekurve.',
    graph:
      'Die Kurve zeigt, wie unscharf etwas in welcher Entfernung wird. Unter der Linie „scharf“ gilt es als scharf. Personen und Hintergrund kannst du verschieben.',
    autofocus:
      'Beim Nachführen bleibt die Schärfe auf dem gewählten Motiv, auch wenn es sich bewegt – an Kameras heißt das „AF-C“ oder kontinuierlicher Autofokus. Tippst du jetzt im Kamerabild auf etwas anderes, wird das verfolgt. Zum Scharfstellen von Hand: „Aus“.',
    cameraPanel:
      'Die Kamera von oben – so bedienst du sie auch in echt: Modusrad antippen oder drehen, die Einstellräder seitlich ziehen, Zoom- und Fokusring mit dem Finger drehen, ISO drücken und dann ein Rad drehen, den Blitz auf den Blitzschuh stecken. Was ein Rad tut, hängt vom Modus ab; was die Kamera selbst wählt, ist gesperrt.\n\nDas Objektiv ist maßstäblich zum Gehäuse gezeichnet. Die Frontlinse muss mindestens so groß sein wie die Eintrittspupille, Brennweite ÷ größte Blende – gerade {pupil}. Deshalb ist ein 400 mm f/2,8 so riesig, schwer und teuer.',
    loupe:
      'In normaler Größe ist der Zerstreuungskreis – die größte Unschärfe, die noch als scharf gilt – kleiner als ein Bildschirmpixel. Ob etwas knapp scharf oder schon leicht unscharf ist, siehst du deshalb kaum. Die Lupe zeigt Unschärfe, Verwacklung, Bewegung, Pixel und Korn vergrößert (um wie viel, steht unter dem Bild), als wäre das Foto riesig gedruckt und du gingst ganz nah heran – ohne den Ausschnitt zu ändern. Die Grenze „scharf“ wird so gut einen Pixel breit: Was knapp scharf ist, wirkt gerade noch knackig, doppelt so unscharf sieht man deutlich.\n\nStarke Unschärfe wächst weniger mit, damit das Bild erkennbar bleibt. Die Belichtung ändert sich nicht. Übertrieben ist nur, wie genau du hinsiehst – die Rechnung bleibt dieselbe.',
    sim: 'Tippe auf eine Person oder den Hintergrund, um darauf scharfzustellen. So ungefähr sähe das Foto aus. Unschärfe, Helligkeit, Rauschen und Bildausschnitt kommen direkt aus den Einstellungen – die Figuren sind Comic, die Rechnung dahinter nicht.\n\nDie Figuren basieren auf „Personas“ von Draftbit (verändert), Lizenz CC BY 4.0.',
  },
};

export type Texts = typeof de;

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));
}
