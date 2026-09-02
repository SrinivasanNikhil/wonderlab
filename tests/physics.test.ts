import assert from 'node:assert/strict';
import test from 'node:test';

import {
  EARTH_MASS_SOLAR,
  accelerations,
  circularOrbitSpeed,
  centerMomentumFrame,
  createSolarSystem,
  distanceBetween,
  moveBodyToOrbit,
  orbitalPeriod,
  stepSystem,
  surfaceGravityMS2,
  systemEnergy,
  systemMomentum,
  type Body,
} from '../lib/physics.ts';

void test('Kepler scaling: 2 AU takes sqrt(8) years', () => {
  const period = orbitalPeriod(1, EARTH_MASS_SOLAR, 2);
  assert.ok(Math.abs(period - Math.sqrt(8)) / Math.sqrt(8) < 0.002);
});

void test('Earth preset has real surface gravity', () => {
  const earth = createSolarSystem(['earth']).find((body) => body.id === 'earth');
  assert.ok(earth);
  assert.ok(Math.abs(surfaceGravityMS2(earth) - 9.80665) < 0.001);
});

void test('pair accelerations conserve momentum', () => {
  const bodies = createSolarSystem(['earth']);
  const acceleration = accelerations(bodies);
  const residualX = bodies[0].mass * acceleration[0].x + bodies[1].mass * acceleration[1].x;
  const residualY = bodies[0].mass * acceleration[0].y + bodies[1].mass * acceleration[1].y;
  assert.ok(Math.hypot(residualX, residualY) < 1e-13);
});

void test('one circular Earth orbit stays circular and conserves energy', () => {
  let bodies = createSolarSystem(['earth']);
  const initialEnergy = systemEnergy(bodies);
  const initialRadius = distanceBetween(bodies[0].position, bodies[1].position);
  const dt = 1 / 2048;
  for (let index = 0; index < 2048; index += 1) bodies = stepSystem(bodies, dt).bodies;
  const radiusError = Math.abs(distanceBetween(bodies[0].position, bodies[1].position) - initialRadius) / initialRadius;
  const energyError = Math.abs((systemEnergy(bodies) - initialEnergy) / initialEnergy);
  assert.ok(radiusError < 1e-4, `radius error ${radiusError}`);
  assert.ok(energyError < 1e-5, `energy error ${energyError}`);
});

void test('preserve mode moves position but keeps velocity bit-identical', () => {
  const bodies = createSolarSystem(['earth']);
  const original = bodies.find((body) => body.id === 'earth');
  assert.ok(original);
  const moved = moveBodyToOrbit(bodies, 'earth', 1.7, 'preserve').find((body) => body.id === 'earth');
  assert.ok(moved);
  assert.notDeepEqual(moved.position, original.position);
  assert.deepEqual(moved.velocity, original.velocity);
});

void test('merge collisions conserve mass and linear momentum', () => {
  const a: Body = { id: 'a', name: 'A', color: '#fff', mass: 2e-6, radius: 0.01, density: 5, position: { x: 1, y: 0 }, velocity: { x: 0, y: 2 }, visualRadius: 4 };
  const b: Body = { id: 'b', name: 'B', color: '#fff', mass: 3e-6, radius: 0.01, density: 4, position: { x: 1.01, y: 0 }, velocity: { x: 0, y: -1 }, visualRadius: 4 };
  const before = systemMomentum([a, b]);
  const result = stepSystem([a, b], 0, 'merge');
  const after = systemMomentum(result.bodies);
  assert.equal(result.bodies.length, 1);
  assert.equal(result.bodies[0].mass, a.mass + b.mass);
  assert.ok(Math.hypot(before.x - after.x, before.y - after.y) < 1e-15);
});

void test('circular speed gives negative bound-orbit energy', () => {
  const speed = circularOrbitSpeed(1, EARTH_MASS_SOLAR, 1);
  assert.ok(speed > 6.28 && speed < 6.29);
  assert.ok(speed * speed / 2 - 4 * Math.PI * Math.PI * (1 + EARTH_MASS_SOLAR) < 0);
});

void test('extreme-mass systems can be recentered without changing relative motion', () => {
  const bodies = createSolarSystem(['earth']);
  const earth = bodies.find((body) => body.id === 'earth');
  assert.ok(earth);
  earth.mass = 1;
  const beforeRelative = { x: earth.velocity.x - bodies[0].velocity.x, y: earth.velocity.y - bodies[0].velocity.y };
  const centered = centerMomentumFrame(bodies);
  const afterMomentum = systemMomentum(centered);
  const afterRelative = { x: centered[1].velocity.x - centered[0].velocity.x, y: centered[1].velocity.y - centered[0].velocity.y };
  assert.ok(Math.hypot(afterMomentum.x, afterMomentum.y) < 1e-15);
  assert.deepEqual(afterRelative, beforeRelative);
});
