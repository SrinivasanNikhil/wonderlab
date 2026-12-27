import assert from 'node:assert/strict';
import test from 'node:test';

import {
  RULES,
  ELEMENTS,
  evaluateChemistry,
  starterPartners,
} from '../lib/chemistry.ts';

void test('periodic table contains 118 uniquely positioned named elements', () => {
  assert.equal(ELEMENTS.length, 118);
  assert.equal(new Set(ELEMENTS.map((element) => element.symbol)).size, 118);
  assert.ok(
    ELEMENTS.every((element) => element.column >= 1 && element.column <= 18),
  );
  assert.equal(ELEMENTS.find((element) => element.symbol === 'B')?.column, 13);
  assert.equal(ELEMENTS.find((element) => element.symbol === 'Ne')?.column, 18);
  assert.equal(
    ELEMENTS.find((element) => element.symbol === 'Og')?.number,
    118,
  );
});

void test('starter lab recognizes water without requiring ratio controls', () => {
  const result = evaluateChemistry({ H: 1, O: 1 }, 'starter', []);
  assert.equal(result.kind, 'compound');
  assert.equal(result.formula, 'H₂O');
});

void test('expanded lab distinguishes carbon oxides by atom ratio', () => {
  assert.equal(
    evaluateChemistry({ C: 1, O: 2 }, 'expanded', []).formula,
    'CO₂',
  );
  assert.equal(evaluateChemistry({ C: 1, O: 1 }, 'expanded', []).formula, 'CO');
});

void test('expanded lab explains a known combination with the wrong ratio', () => {
  const result = evaluateChemistry({ C: 2, O: 3 }, 'expanded', []);
  assert.equal(result.kind, 'multiple');
  assert.match(result.why, /CO₂/);
});

void test('conditions change iron oxide from possible to reviewed outcome', () => {
  assert.equal(
    evaluateChemistry({ Fe: 2, O: 3 }, 'expanded', []).kind,
    'possible',
  );
  assert.equal(
    evaluateChemistry({ Fe: 2, O: 3 }, 'expanded', ['water', 'oxygen']).kind,
    'compound',
  );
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
  for (const partner of hydrogenPartners)
    assert.equal(
      evaluateChemistry({ H: 1, [partner]: 1 }, 'starter', []).kind,
      'compound',
    );
});

void test('starter suggestions include educational alloys', () => {
  assert.ok(starterPartners('Cu').includes('Zn'));
  assert.ok(starterPartners('Fe').includes('C'));
});

void test('every common starter element offers at least three guided partners', () => {
  const commonSymbols = ELEMENTS.filter((element) => element.common).map(
    (element) => element.symbol,
  );
  for (const symbol of commonSymbols) {
    assert.ok(
      starterPartners(symbol).length >= 3,
      `${symbol} has too few starter partners`,
    );
  }
});

// Read the displayed notation independently of the lookup table.
function tally(side: string) {
  const atoms: Record<string, number> = {};
  let charge = 0;
  for (const term of side.split(' + ')) {
    const coefficient = Number(term.match(/^\d+/)?.[0] ?? 1);
    const ion = term.match(/([²³]?)([⁺⁻])$/);
    if (ion)
      charge +=
        coefficient *
        (ion[1] === '²' ? 2 : ion[1] === '³' ? 3 : 1) *
        (ion[2] === '⁺' ? 1 : -1);
    const formula = term
      .replace(/^\d+/, '')
      .replace(/[²³]?[⁺⁻]$/, '')
      .replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080))
      .replace(/\(([A-Za-z]+)\)(\d+)/g, (_, group: string, n: string) =>
        group.repeat(Number(n)),
      );
    const pieces = [...formula.matchAll(/([A-Z][a-z]?)(\d*)/g)];
    assert.equal(pieces.map((p) => p[0]).join(''), formula);
    for (const [, symbol, n] of pieces) {
      assert.ok(ELEMENTS.some((item) => item.symbol === symbol));
      atoms[symbol] = (atoms[symbol] ?? 0) + coefficient * Number(n || 1);
    }
  }
  return { atoms, charge };
}

void test('every formula matches its atom counts and every balance conserves atoms and charge', () => {
  for (const rule of RULES) {
    assert.deepEqual(tally(rule.formula!).atoms, rule.ratio, rule.formula);
    const sides = rule.equation!.split(/ [→⇌≙] /);
    assert.equal(sides.length, 2, rule.equation);
    assert.deepEqual(tally(sides[0]), tally(sides[1]), rule.equation);
    const product = tally(sides[1]).atoms;
    const first = Object.keys(product)[0];
    for (const symbol of Object.keys(rule.ratio))
      assert.equal(
        product[symbol] * rule.ratio[first],
        rule.ratio[symbol] * product[first],
        rule.formula,
      );
  }
});

void test('proportional counts preserve composition without inventing molecular identities', () => {
  assert.equal(
    evaluateChemistry({ H: 4, O: 2 }, 'expanded', []).formula,
    'H₂O',
  );
  assert.equal(
    evaluateChemistry({ H: 2, O: 2 }, 'expanded', []).formula,
    undefined,
  );
  assert.equal(
    evaluateChemistry({ Fe: 4, O: 6 }, 'expanded', ['oxygen', 'water']).formula,
    'Fe₂O₃',
  );
  assert.match(
    evaluateChemistry({ Fe: 2, O: 3 }, 'expanded', []).summary,
    /hydrated/,
  );
});
