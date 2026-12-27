import assert from 'node:assert/strict';
import test from 'node:test';

import {
  EARTH_MASS_SOLAR,
  accelerations,
  advanceSystem,
  displayRadius,
  orbitPreview,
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
  assert.ok(distanceBetween(afterRelative, beforeRelative) < 1e-14);
});

void test('preview size reacts to mass and density without changing the model', () => {
  const normal = displayRadius(5, 1, 1);
  assert.ok(displayRadius(5, 0.25, 1) < normal);
  assert.ok(displayRadius(5, 5, 1) > normal);
  assert.ok(displayRadius(5, 1, 2) < normal);
});

void test('preview follows the new starting point and covers one circular orbit', () => {
  for (const id of ['mercury', 'earth', 'neptune']) {
    const system = createSolarSystem([id]);
    for (const scale of [0.35, 1, 1.8]) {
      const distance = distanceBetween(system[0].position, system[1].position) * scale;
      const moved = moveBodyToOrbit(system, id, distance, 'circular');
      const path = orbitPreview(moved, id, true);
      assert.deepEqual(path[0], moved[1].position);
      assert.ok(Math.abs(Math.hypot(path[0].x, path[0].y) - distance) < 1e-8);
      assert.ok(distanceBetween(path[0], path[180]) > 1.95 * distance);
      assert.ok(distanceBetween(path[0], path[360]) < 0.01 * distance);
    }
  }
});

void test('Newton: inertia, inverse-square acceleration and equal opposite forces', () => {
  const [sun, earth] = createSolarSystem(['earth']);
  const lone = stepSystem([earth], 2).bodies[0];
  assert.deepEqual(lone.velocity, earth.velocity);
  for (const axis of ['x', 'y'] as const) {
    assert.equal(lone.position[axis], earth.position[axis] + 2 * earth.velocity[axis]);
  }
  const [a,b] = accelerations([sun, earth]);
  const far = accelerations(moveBodyToOrbit([sun,earth], 'earth', 2, 'circular'))[1];
  assert.ok(Math.abs(Math.hypot(b.x,b.y) - 4*Math.PI**2) < 1e-10);
  for (const axis of ['x','y'] as const) {
    assert.ok(Math.abs(b[axis] - 4*far[axis]) < 1e-10);
    assert.ok(Math.abs(a[axis]*sun.mass + b[axis]*earth.mass) < 1e-14);
  }
});

void test('Kepler: focus, equal swept areas and return time in eccentric relative orbits', () => {
  for (const a of [0.5, 1, 2]) {
    const e = 0.45;
    const initial = createSolarSystem(['earth']);
    const totalMass = initial[0].mass + initial[1].mass;
    const radius = a*(1-e);
    initial[1].position = {x:radius, y:0};
    initial[1].velocity = {x:0,y:Math.sqrt(4*Math.PI**2 * totalMass*(1+e)/radius)};
    initial[0].velocity = {x:0,y:0};
    let state = centerMomentumFrame(initial);
    const dt = Math.sqrt(a**3 / totalMass) / 4096;
    let prior = {x:radius,y:0};
    const areas = Array(8).fill(0);
    for (let i=0; i<4096; i++) {
      state = advanceSystem(state,dt,'none').bodies;
      const x = state[1].position.x-state[0].position.x;
      const y = state[1].position.y-state[0].position.y;
      areas[Math.floor(i/512)] += (prior.x*y-prior.y*x)/2;
      assert.ok(Math.abs(Math.hypot(x,y)+Math.hypot(x+2*a*e,y)-2*a) < 0.0001*a);
      prior = {x,y};
    }
    assert.ok(Math.max(...areas)/Math.min(...areas)-1 < 0.00001);
    assert.ok(Math.hypot(prior.x-radius,prior.y) < 0.0002*a);
  }
});
