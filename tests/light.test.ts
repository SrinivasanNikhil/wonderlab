import assert from 'node:assert/strict';
import test from 'node:test';

import {
  describeMaterial,
  intersectRaySegment,
  magnitude,
  prismSpread,
  reflect,
  refractedAngle,
  targetReached,
} from '../lib/light.ts';

void test('a horizontal ray hits a vertical mirror at the expected point', () => {
  const hit = intersectRaySegment(
    { x: 0, y: 2 },
    { x: 1, y: 0 },
    { x: 5, y: 0 },
    { x: 5, y: 4 },
  );
  assert.deepEqual(hit?.point, { x: 5, y: 2 });
});

void test('parallel and backwards surfaces are ignored', () => {
  assert.equal(
    intersectRaySegment(
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 1 },
      { x: 6, y: 1 },
    ),
    null,
  );
  assert.equal(
    intersectRaySegment(
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: -2, y: -1 },
      { x: -2, y: 1 },
    ),
    null,
  );
});

void test('a 45 degree mirror turns a rightward ray upward', () => {
  const reflected = reflect({ x: 1, y: 0 }, { x: -1, y: 1 });
  assert.ok(Math.abs(reflected.x) < 1e-10);
  assert.ok(reflected.y > 0.999999);
  assert.ok(Math.abs(magnitude(reflected) - 1) < 1e-10);
});

void test('light bends toward the normal when it enters glass', () => {
  const angle = refractedAngle(40, 'air', 'glass');
  assert.ok(angle !== null && angle < 40);
});

void test('blue light bends slightly more than red in a prism', () => {
  const spread = prismSpread(42);
  const red = spread.find((ray) => ray.color === 'red')!;
  const blue = spread.find((ray) => ray.color === 'blue')!;
  assert.ok(blue.angle < red.angle);
});

void test('target detection uses ray geometry rather than rendered pixels', () => {
  assert.equal(
    targetReached({ x: 50, y: 10 }, { x: 0, y: 0 }, { x: 1, y: 0 }, 12),
    true,
  );
  assert.equal(
    targetReached({ x: 50, y: 20 }, { x: 0, y: 0 }, { x: 1, y: 0 }, 12),
    false,
  );
});

void test('material descriptions preserve the three learning categories', () => {
  assert.equal(describeMaterial('clear-glass').term, 'Transparent');
  assert.equal(describeMaterial('frosted-glass').term, 'Translucent');
  assert.equal(describeMaterial('cardboard').term, 'Opaque');
});
