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
