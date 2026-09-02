import assert from 'node:assert/strict';
import test from 'node:test';

import { ELEMENTS, evaluateChemistry, starterPartners } from '../lib/chemistry.ts';

void test('periodic table contains 118 uniquely positioned named elements', () => {
  assert.equal(ELEMENTS.length, 118);
  assert.equal(new Set(ELEMENTS.map((element) => element.symbol)).size, 118);
  assert.ok(ELEMENTS.every((element) => element.column >= 1 && element.column <= 18));
  assert.equal(ELEMENTS.find((element) => element.symbol === 'B')?.column, 13);
  assert.equal(ELEMENTS.find((element) => element.symbol === 'Ne')?.column, 18);
  assert.equal(ELEMENTS.find((element) => element.symbol === 'Og')?.number, 118);
});

void test('starter lab recognizes water without requiring ratio controls', () => {
  const result = evaluateChemistry({ H: 1, O: 1 }, 'starter', []);
  assert.equal(result.kind, 'compound');
  assert.equal(result.formula, 'H₂O');
});

void test('expanded lab distinguishes carbon oxides by atom ratio', () => {
  assert.equal(evaluateChemistry({ C: 1, O: 2 }, 'expanded', []).formula, 'CO₂');
  assert.equal(evaluateChemistry({ C: 1, O: 1 }, 'expanded', []).formula, 'CO');
});

void test('expanded lab explains a known combination with the wrong ratio', () => {
  const result = evaluateChemistry({ C: 2, O: 3 }, 'expanded', []);
  assert.equal(result.kind, 'multiple');
  assert.match(result.why, /CO₂/);
});

void test('conditions change iron oxide from possible to reviewed outcome', () => {
  assert.equal(evaluateChemistry({ Fe: 2, O: 3 }, 'expanded', []).kind, 'possible');
  assert.equal(evaluateChemistry({ Fe: 2, O: 3 }, 'expanded', ['water','oxygen']).kind, 'compound');
});

void test('noble gases get an honest no-reaction explanation', () => {
  const result = evaluateChemistry({ He: 1, O: 1 }, 'expanded', []);
  assert.equal(result.kind, 'unsupported');
  assert.match(result.summary, /Noble gases/);
});

void test('variable-composition materials are identified as alloys', () => {
  const result = evaluateChemistry({ Cu: 2, Zn: 1 }, 'expanded', []);
  assert.equal(result.kind, 'mixture');
  assert.match(result.title, /Brass/);
});

void test('three-element reviewed outcome uses exact atom counts', () => {
  const result = evaluateChemistry({ Ca: 1, C: 1, O: 3 }, 'expanded', []);
  assert.equal(result.kind, 'compound');
  assert.equal(result.formula, 'CaCO₃');
});

void test('starter partner suggestions are symmetric and reviewed', () => {
  const hydrogenPartners = starterPartners('H');
  assert.ok(hydrogenPartners.includes('O'));
  assert.ok(hydrogenPartners.includes('N'));
  assert.ok(starterPartners('O').includes('H'));
  for (const partner of hydrogenPartners) assert.equal(evaluateChemistry({ H: 1, [partner]: 1 }, 'starter', []).kind, 'compound');
});

void test('starter suggestions include educational alloys', () => {
  assert.ok(starterPartners('Cu').includes('Zn'));
  assert.ok(starterPartners('Fe').includes('C'));
});

void test('every common starter element offers at least three guided partners', () => {
  const commonSymbols = ELEMENTS.filter((element) => element.common).map((element) => element.symbol);
  for (const symbol of commonSymbols) {
    assert.ok(starterPartners(symbol).length >= 3, `${symbol} has too few starter partners`);
  }
});
