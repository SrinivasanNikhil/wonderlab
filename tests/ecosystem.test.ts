import assert from 'node:assert/strict';
import test from 'node:test';

import {
  DEFAULT_ENVIRONMENT,
  DEFAULT_POPULATIONS,
  GUIDED_SPECIES,
  applyEcosystemEvent,
  ecosystemInsights,
  simulateSeason,
  simulateSeasons,
  SPECIES,
  starterAssessment,
  type Populations,
} from '../lib/ecosystem.ts';

void test('starter food web requires all four learning roles', () => {
  const incomplete = starterAssessment(['grass', 'rabbit']);
  assert.equal(incomplete.ready, false);
  assert.ok(incomplete.missing.includes('a predator'));
  assert.ok(incomplete.missing.includes('a decomposer'));
  assert.ok(
    incomplete.reasons.some((reason) => /energy|nutrients/.test(reason)),
  );

  const complete = starterAssessment(['grass', 'rabbit', 'fox', 'fungi']);
  assert.equal(complete.ready, true);
  assert.ok(complete.links.length >= 2);
});

void test('guided library offers several choices for every required role', () => {
  assert.ok(GUIDED_SPECIES.length >= 15);
  for (const role of ['producer', 'predator', 'decomposer'] as const) {
    assert.ok(
      GUIDED_SPECIES.filter((species) => species.role === role).length >= 3,
    );
  }
  assert.ok(
    GUIDED_SPECIES.filter(
      (species) => species.role === 'herbivore' || species.role === 'omnivore',
    ).length >= 4,
  );
});

void test('season simulation stays finite and bounded', () => {
  let populations: Populations = { ...DEFAULT_POPULATIONS };
  for (let season = 0; season < 60; season += 1)
    populations = simulateSeason(populations, DEFAULT_ENVIRONMENT);
  for (const species of SPECIES) {
    assert.ok(Number.isFinite(populations[species.id]));
    assert.ok(populations[species.id] >= 0 && populations[species.id] <= 180);
  }
});

void test('multi-season simulation preserves each intermediate season', () => {
  const results = simulateSeasons(DEFAULT_POPULATIONS, DEFAULT_ENVIRONMENT, 5);
  assert.equal(results.length, 5);

  let repeated = { ...DEFAULT_POPULATIONS };
  for (let season = 0; season < 5; season += 1)
    repeated = simulateSeason(repeated, DEFAULT_ENVIRONMENT);

  assert.deepEqual(results.at(-1), repeated);
});

void test('drought reduces producer populations compared with ordinary rainfall', () => {
  const drought = applyEcosystemEvent(
    DEFAULT_POPULATIONS,
    DEFAULT_ENVIRONMENT,
    'drought',
  );
  let dry = { ...drought.populations };
  let ordinary = { ...DEFAULT_POPULATIONS };
  for (let season = 0; season < 3; season += 1) {
    dry = simulateSeason(dry, drought.environment);
    ordinary = simulateSeason(ordinary, DEFAULT_ENVIRONMENT);
  }
  assert.ok(
    dry.grass + dry.wildflowers < ordinary.grass + ordinary.wildflowers,
  );
});

void test('events make explicit, local changes to the model', () => {
  const rabbitBoom = applyEcosystemEvent(
    DEFAULT_POPULATIONS,
    DEFAULT_ENVIRONMENT,
    'invasive-rabbits',
  );
  assert.ok(rabbitBoom.populations.rabbit > DEFAULT_POPULATIONS.rabbit);
  assert.equal(rabbitBoom.environment.rainfall, DEFAULT_ENVIRONMENT.rainfall);
});

void test('insights flag a food web with almost no producer energy', () => {
  const depleted = { ...DEFAULT_POPULATIONS, grass: 2, wildflowers: 1 };
  assert.equal(ecosystemInsights(depleted).tone, 'danger');
});

void test('two feeding links without a plant-to-predator path cannot win', () => {
  const web = starterAssessment([
    'grass',
    'rabbit',
    'caterpillar',
    'frog',
    'fungi',
  ]);
  assert.equal(web.links.length, 2);
  assert.equal(web.ready, false);
  assert.match(web.reasons.join(' '), /Caterpillar/);
  assert.equal(
    starterAssessment(['clover', 'caterpillar', 'frog', 'snake', 'fungi'])
      .ready,
    true,
  );
  assert.equal(
    starterAssessment(['grass', 'rabbit', 'fox', 'fungi', 'owl']).ready,
    false,
  );
});

void test('no prey means even a small predator population eventually dies out', () => {
  const starved = simulateSeasons(
    { ...DEFAULT_POPULATIONS, rabbit: 0, mouse: 0 },
    DEFAULT_ENVIRONMENT,
    10,
  ).at(-1)!;
  assert.equal(starved.fox + starved.hawk + starved.rabbit + starved.mouse, 0);
  assert.notEqual(ecosystemInsights(starved).tone, 'healthy');
});

void test('fungi need other organic matter and support nutrient recycling', () => {
  const barren = Object.fromEntries(
    SPECIES.map((s) => [s.id, s.id === 'fungi' ? 10 : 0]),
  ) as Populations;
  assert.equal(
    simulateSeasons(barren, DEFAULT_ENVIRONMENT, 10).at(-1)!.fungi,
    0,
  );
  const noFungi = { ...DEFAULT_POPULATIONS, fungi: 0 };
  const deprived = simulateSeason(noFungi, DEFAULT_ENVIRONMENT);
  assert.ok(
    deprived.grass <
      simulateSeason(DEFAULT_POPULATIONS, DEFAULT_ENVIRONMENT).grass,
  );
  assert.equal(deprived.fungi, 0);
  assert.notEqual(ecosystemInsights(noFungi).tone, 'healthy');
});

void test('Meadow Keeper is attainable and drought changes the outcome', () => {
  const wins = (p: Populations) =>
    p.grass >= 65 && Object.values(p).every((n) => n >= 5);
  assert.ok(
    simulateSeasons(DEFAULT_POPULATIONS, DEFAULT_ENVIRONMENT, 3).every(wins),
  );
  assert.ok(
    !simulateSeasons(
      DEFAULT_POPULATIONS,
      { ...DEFAULT_ENVIRONMENT, rainfall: 20 },
      3,
    ).every(wins),
  );
});
