import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createStarterNotebook,
  makeEntry,
  mergeNotebooks,
  parseNotebookFile,
} from '../lib/notebook.ts';

void test('a valid exported notebook can be read again', () => {
  const notebook = createStarterNotebook();
  notebook.entries.push(
    makeEntry(notebook.activeProfileId, {
      lab: 'space',
      title: 'Earth orbit',
      question: 'What changes when Earth moves farther away?',
      prediction: 'The year will take longer.',
      result: 'The orbital period increased.',
      details: { Distance: '2× real' },
    }),
  );
  assert.deepEqual(parseNotebookFile(JSON.stringify(notebook)), notebook);
});

void test('light lab discoveries are valid notebook entries', () => {
  const notebook = createStarterNotebook();
  notebook.entries.push(
    makeEntry(notebook.activeProfileId, {
      lab: 'light',
      title: 'Mirror target',
      question: 'Can a mirror guide light to the target?',
      prediction: 'The beam will bounce upward.',
      result: 'The target lit up.',
      details: { Angle: '45°' },
    }),
  );
  assert.equal(
    parseNotebookFile(JSON.stringify(notebook)).entries[0].lab,
    'light',
  );
});

void test('imports reject malformed files and unknown lab types', () => {
  assert.throws(
    () => parseNotebookFile('not json'),
    /not a Wonderlab notebook/,
  );
  const notebook = createStarterNotebook();
  const invalid = {
    ...notebook,
    entries: [
      {
        ...makeEntry(notebook.activeProfileId, {
          lab: 'space',
          title: 'Test',
          question: 'Question',
          prediction: '',
          result: 'Result',
          details: {},
        }),
        lab: 'unknown',
      },
    ],
  };
  assert.throws(
    () => parseNotebookFile(JSON.stringify(invalid)),
    /unknown lab/,
  );
});

void test('imported text and collections are safely capped', () => {
  const notebook = createStarterNotebook();
  notebook.profiles[0].nickname = 'x'.repeat(100);
  const parsed = parseNotebookFile(JSON.stringify(notebook));
  assert.equal(parsed.profiles[0].nickname.length, 24);
});

void test('notebook merge adds discoveries without duplicating ids', () => {
  const current = createStarterNotebook();
  const entry = makeEntry(current.activeProfileId, {
    lab: 'ecosystem',
    title: 'Rabbit watch',
    question: 'What happens after drought?',
    prediction: 'Rabbits shrink.',
    result: 'Rabbits decreased.',
    details: {},
  });
  current.entries.push(entry);
  const incoming = parseNotebookFile(JSON.stringify(current));
  const merged = mergeNotebooks(current, incoming);
  assert.equal(merged.profiles.length, 1);
  assert.equal(merged.entries.length, 1);
});

import { compareTrials } from '../lib/notebook.ts';
void test('observations survive export separately from predictions and reflections in every lab', () => {
  const book = createStarterNotebook();
  for (const lab of ['light', 'chemistry', 'space', 'ecosystem'] as const) {
    const entry = makeEntry(book.activeProfileId, {
      lab,
      title: 'A',
      question: 'What changes?',
      prediction: 'It grows',
      result: 'Smaller',
      details: {},
    });
    book.entries.push({
      ...entry,
      observation: 'I saw a change',
      reflection: 'I wonder why',
    });
  }
  assert.deepEqual(parseNotebookFile(JSON.stringify(book)), book);
});
void test('old notebooks without observations drop system-generated predictions', () => {
  const book = createStarterNotebook();
  const entry = makeEntry(book.activeProfileId, {
    lab: 'space',
    title: 'Earth',
    question: 'Why?',
    prediction: 'Dashed path shown at launch.',
    result: 'Orbits',
    details: {},
  });
  const parsed = parseNotebookFile(
    JSON.stringify({
      ...book,
      entries: [{ ...entry, observation: undefined }],
    }),
  );
  assert.equal(parsed.entries[0].prediction, '');
  assert.equal(parsed.entries[0].observation, '');
});
void test('comparison highlights only changes to shared fields and keeps missing readings separate', () => {
  const a = makeEntry('1', {
    lab: 'light',
    title: 'Test',
    question: 'Why?',
    prediction: '',
    result: '',
    details: { Light: 'red', Angle: '30°', Material: 'glass' },
  });
  assert.deepEqual(
    compareTrials(a, { ...a, details: { Light: 'red', Angle: '50°' } }),
    [
      { label: 'Angle', left: '30°', right: '50°', changed: true },
      { label: 'Light', left: 'red', right: 'red', changed: false },
      { label: 'Material', left: 'glass', right: undefined, changed: false },
    ],
  );
});

import { changes, recoverSetup, readSetup, type Setup } from '../lib/replay.ts';
import {
  DEFAULT_POPULATIONS,
  DEFAULT_ENVIRONMENT,
  simulateSeasons,
} from '../lib/ecosystem.ts';
import type { NotebookLab } from '../lib/notebook.ts';
const setups: [NotebookLab, Setup][] = [
  [
    'space',
    {
      kind: 'orbit',
      stage: 3,
      selectedId: 'mars',
      massScale: 2.7,
      extremeMass: false,
      distanceScale: 1.31,
      density: 4,
      velocityScale: 0.82,
      setupMode: 'circular',
      collisionMode: 'bounce',
    },
  ],
  [
    'chemistry',
    {
      kind: 'elements',
      mode: 'expanded',
      counts: { H: 2, O: 1 },
      conditions: ['heat'],
    },
  ],
  ['ecosystem', { kind: 'web', selected: ['rabbit', 'grass', 'fox'] }],
  [
    'ecosystem',
    {
      kind: 'seasons',
      focus: 'rabbit',
      season: 5,
      runLength: 3,
      populations: { ...DEFAULT_POPULATIONS, fox: 11 },
      environment: { ...DEFAULT_ENVIRONMENT, rainfall: 22 },
    },
  ],
  [
    'light',
    {
      kind: 'guided',
      missionIndex: 2,
      mirrorAngles: [150, 44],
      shadowPosition: 50,
      material: 'clear-glass',
      starterColor: 'white',
      prismAngle: 0,
      prismPosition: { x: 500, y: 210 },
    },
  ],
  [
    'light',
    {
      kind: 'optics',
      sourceColor: 'red',
      sourceAngle: 12,
      selectedId: 'optic-4',
      objects: [
        {
          id: 'optic-4',
          optic: 'lens',
          position: { x: 351.2, y: 210 },
          angle: 23,
          scale: 0.79,
          material: 'clear-glass',
        },
      ],
    },
  ],
  ['light', { kind: 'mix', round: 2, levels: [90, 10, 60] }],
];
for (const [lab, setup] of setups)
  void test(
    'rerun links and starting values survive a notebook backup for ' +
      setup.kind,
    () => {
      const book = createStarterNotebook();
      const draft = {
        lab,
        title: 'Test',
        question: 'What will change?',
        prediction: '',
        result: 'Measured',
        details: {},
        setup,
      };
      const original = makeEntry(book.activeProfileId, draft);
      const next = makeEntry(book.activeProfileId, {
        ...draft,
        originalId: original.id,
      });
      book.entries.push(original, next);
      const [a, b] = parseNotebookFile(JSON.stringify(book)).entries;
      assert.equal(b.originalId, a.id);
      assert.notEqual(a.id, b.id);
      assert.deepEqual(recoverSetup(a), setup);
      assert.deepEqual(changes(a.setup!, b.setup!), []);
      if (setup.kind === 'seasons') {
        const result = simulateSeasons(
          setup.populations,
          setup.environment,
          setup.runLength,
        );
        assert.notDeepEqual(result.at(-1), setup.populations);
        assert.deepEqual(
          changes(setup, {
            ...setup,
            environment: { ...setup.environment, rainfall: 80 },
          }),
          [{ key: 'rainfall', from: 22, to: 80 }],
        );
      }
      if (setup.kind === 'elements')
        assert.deepEqual(changes(setup, { ...setup, counts: { H: 1, O: 1 } }), [
          { key: 'H count', from: 2, to: 1 },
        ]);
    },
  );
void test('legacy trials recover available settings and reject incompatible setups', () => {
  const entry = makeEntry('a', {
    lab: 'light',
    title: 'Shadow maker',
    question: '',
    prediction: '',
    result: '',
    details: { Mission: '3 of 7', 'Toy position': '50' },
  });
  const setup = recoverSetup(entry);
  assert.equal(setup?.kind === 'guided' && setup.shadowPosition, 50);
  assert.equal(readSetup('space', setup), undefined);
  assert.equal(readSetup('light', { ...setup, missionIndex: 500 }), undefined);
});
