
/*
 * My Worship Songbook
 * Chart Engine - Version 1
 * Structured measures, chord positions and transposition.
 */

(function () {
  'use strict';

  const NOTES = [
    'C', 'C#', 'D', 'D#', 'E', 'F',
    'F#', 'G', 'G#', 'A', 'A#', 'B'
  ];

  const NOTE_MAP = {
    C: 0, 'B#': 0,
    'C#': 1, Db: 1,
    D: 2,
    'D#': 3, Eb: 3,
    E: 4, Fb: 4,
    F: 5, 'E#': 5,
    'F#': 6, Gb: 6,
    G: 7,
    'G#': 8, Ab: 8,
    A: 9,
    'A#': 10, Bb: 10,
    B: 11, Cb: 11
  };

  function normalizeShift(amount) {
    return ((Number(amount) || 0) % 12 + 12) % 12;
  }

  function transposeNote(note, amount) {
    if (NOTE_MAP[note] === undefined) return note;

    return NOTES[
      (NOTE_MAP[note] + normalizeShift(amount)) % 12
    ];
  }

  /*
   * Supports:
   * C, Am, Cmaj7, Dsus4, F#m7,
   * G/B, D/F#, C#m7/G#
   */
  function transposeChord(chord, amount) {
    const value = String(chord || '').trim();

    if (!value || !amount) return value;

    const match = value.match(
      /^([A-G](?:#|b)?)([^/]*)(?:\/([A-G](?:#|b)?))?$/
    );

    if (!match) return value;

    const root = match[1];
    const suffix = match[2];
    const bass = match[3];

    if (NOTE_MAP[root] === undefined) return value;

    const newRoot = transposeNote(root, amount);
    const newBass = bass
      ? '/' + transposeNote(bass, amount)
      : '';

    return newRoot + suffix + newBass;
  }

  /*
   * Chart data structure:
   *
   * {
   *   version: 1,
   *   timeSignature: { beats: 4, unit: 4 },
   *   sections: [
   *     {
   *       id: "section-1",
   *       name: "Verse",
   *       measures: [
   *         {
   *           id: "measure-1",
   *           number: 1,
   *           chords: [
   *             { beat: 1, subdivision: 0, symbol: "G" },
   *             { beat: 3, subdivision: 0, symbol: "D" }
   *           ],
   *           rhythm: "",
   *           lyrics: ""
   *         }
   *       ]
   *     }
   *   ]
   * }
   */

  function createEmptyChart() {
    return {
      version: 1,
      timeSignature: {
        beats: 4,
        unit: 4
      },
      sections: []
    };
  }

  function createSection(name) {
    return {
      id: 'sec-' + Date.now() + '-' +
        Math.random().toString(36).slice(2, 7),
      name: name || 'Verse',
      measures: []
    };
  }

  function createMeasure(number, beats) {
    return {
      id: 'bar-' + Date.now() + '-' +
        Math.random().toString(36).slice(2, 7),
      number: Number(number) || 1,
      beats: Number(beats) || 4,
      chords: [],
      rhythm: '',
      lyrics: ''
    };
  }

  function addChord(measure, symbol, beat, subdivision) {
    if (!measure || !Array.isArray(measure.chords)) {
      throw new Error('Invalid measure');
    }

    const position = Number(beat);
    const sub = Number(subdivision) || 0;

    if (!symbol || !Number.isFinite(position)) {
      throw new Error('Invalid chord or beat');
    }

    if (position < 1 || position > measure.beats) {
      throw new Error('Beat is outside this measure');
    }

    if (sub < 0 || sub >= 1) {
      throw new Error('Subdivision must be from 0 up to, but not including, 1');
    }

    measure.chords.push({
      beat: position,
      subdivision: sub,
      symbol: String(symbol).trim()
    });

    measure.chords.sort((a, b) =>
      (a.beat + a.subdivision) -
      (b.beat + b.subdivision)
    );

    return measure;
  }

  function transposeChart(chart, amount) {
    const copy = JSON.parse(JSON.stringify(chart || createEmptyChart()));

    copy.sections = (copy.sections || []).map(section => ({
      ...section,
      measures: (section.measures || []).map(measure => ({
        ...measure,
        chords: (measure.chords || []).map(item => ({
          ...item,
          symbol: transposeChord(item.symbol, amount)
        }))
      }))
    }));

    return copy;
  }

  function validateChart(chart) {
    if (!chart || !Array.isArray(chart.sections)) {
      return {
        valid: false,
        message: 'Chart sections are missing.'
      };
    }

    for (const section of chart.sections) {
      if (!Array.isArray(section.measures)) {
        return {
          valid: false,
          message: 'A section has invalid measures.'
        };
      }

      for (const measure of section.measures) {
        if (!Array.isArray(measure.chords)) {
          return {
            valid: false,
            message: 'A measure has invalid chords.'
          };
        }

        for (const chord of measure.chords) {
          const position =
            Number(chord.beat) + Number(chord.subdivision || 0);

          if (
            !chord.symbol ||
            !Number.isFinite(position) ||
            position < 1 ||
            position >= Number(measure.beats) + 1
          ) {
            return {
              valid: false,
              message: 'A chord has an invalid beat position.'
            };
          }
        }
      }
    }

    return {
      valid: true,
      message: 'Chart is valid.'
    };
  }

  window.ChartEngine = {
    version: 1,
    createEmptyChart,
    createSection,
    createMeasure,
    addChord,
    transposeNote,
    transposeChord,
    transposeChart,
    validateChart
  };

})();
