import assert from 'node:assert/strict';
import test from 'node:test';

import {
  describeMaterial,
  guidedPrism,
  shadowGeometry,
  SHADOW_START,
  refract,
  intersectRayCircle,
  intersectRayObstacle,
  intersectRaySegment,
  magnitude,
  prismSpread,
  reflect,
  refractedAngle,
  targetReached,
  traceLightScene,
  traceReflections,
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

void test('a guided mission succeeds only when its calculated ray crosses the target', () => {
  const result = traceReflections({
    source: { x: 0, y: 0 },
    mirrors: [
      {
        id: 'first',
        center: { x: 10, y: 0 },
        angleDeg: 0,
        length: 12,
      },
    ],
    target: { x: 50, y: 0 },
    targetRadius: 3,
  });
  assert.equal(result.success, true);
  assert.equal(result.stopReason, 'target');
  assert.deepEqual(result.segments.at(-1)?.to, { x: 50, y: 0 });
});

void test('an opaque wall stops the guided ray before a later mirror', () => {
  const result = traceReflections({
    source: { x: 0, y: 0 },
    mirrors: [
      {
        id: 'first',
        center: { x: 10, y: 0 },
        angleDeg: 0,
        length: 12,
      },
      {
        id: 'second',
        center: { x: 30, y: 0 },
        angleDeg: 0,
        length: 12,
      },
    ],
    target: { x: 50, y: 0 },
    obstacles: [{ x: 20, y: -5, width: 2, height: 10 }],
  });
  assert.equal(result.success, false);
  assert.equal(result.stopReason, 'wall');
  assert.deepEqual(result.segments.at(-1)?.to, { x: 20, y: 0 });
});

void test('ray helpers return the first circle and wall crossings', () => {
  assert.deepEqual(
    intersectRayCircle({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 10, y: 0 }, 2)
      ?.point,
    { x: 8, y: 0 },
  );
  assert.deepEqual(
    intersectRayObstacle(
      { x: 0, y: 5 },
      { x: 1, y: 0 },
      { x: 12, y: 0, width: 3, height: 10 },
    )?.point,
    { x: 12, y: 5 },
  );
});

void test('material descriptions preserve the three learning categories', () => {
  assert.equal(describeMaterial('clear-glass').term, 'Transparent');
  assert.equal(describeMaterial('frosted-glass').term, 'Translucent');
  assert.equal(describeMaterial('cardboard').term, 'Opaque');
});

void test('scene tracing chooses the closest mirror independent of object order', () => {
  const near = {
    kind: 'mirror' as const,
    id: 'near',
    center: { x: 5, y: 5 },
    angleDeg: 90,
    length: 8,
  };
  const far = {
    kind: 'mirror' as const,
    id: 'far',
    center: { x: 8, y: 5 },
    angleDeg: 90,
    length: 8,
  };
  const options = {
    source: { origin: { x: 1, y: 5 }, direction: { x: 1, y: 0 } },
    bounds: { x: 0, y: 0, width: 10, height: 10 },
  };

  const forward = traceLightScene({ ...options, objects: [near, far] });
  const reverse = traceLightScene({ ...options, objects: [far, near] });

  assert.equal(forward.hits[0]?.objectId, 'near');
  assert.equal(forward.hits[0]?.interaction, 'reflection');
  assert.deepEqual(forward, reverse);
  assert.deepEqual(forward.segments[0]?.to, { x: 5, y: 5 });
  assert.ok(Math.abs((forward.segments[1]?.to.x ?? 1) - 0) < 1e-10);
  assert.ok(Math.abs((forward.segments[1]?.to.y ?? 0) - 5) < 1e-10);
  assert.equal(forward.terminations[0]?.reason, 'bounds');
});

void test('white light splits by wavelength and exits a prism before reaching bounds', () => {
  const result = traceLightScene({
    source: {
      origin: { x: 1, y: 4 },
      direction: { x: 1, y: 0.2 },
      color: 'white',
    },
    objects: [
      {
        kind: 'prism',
        id: 'glass-block',
        medium: 'glass',
        points: [
          { x: 3, y: 2 },
          { x: 7, y: 2 },
          { x: 7, y: 8 },
          { x: 3, y: 8 },
        ],
      },
    ],
    bounds: { x: 0, y: 0, width: 10, height: 10 },
  });

  assert.deepEqual(
    result.hits.slice(0, 3).map(({ color, objectId }) => ({ color, objectId })),
    [
      { color: 'red', objectId: 'glass-block' },
      { color: 'green', objectId: 'glass-block' },
      { color: 'blue', objectId: 'glass-block' },
    ],
  );
  for (const color of ['red', 'green', 'blue'] as const) {
    const prismHits = result.hits.filter(
      (hit) => hit.color === color && hit.objectId === 'glass-block',
    );
    assert.equal(prismHits.length, 2);
    assert.deepEqual(
      prismHits.map((hit) => hit.transition),
      ['entry', 'exit'],
    );
    assert.equal(
      result.terminations.find((termination) => termination.color === color)
        ?.reason,
      'bounds',
    );
  }
  const redEnd = result.terminations.find(
    ({ color }) => color === 'red',
  )!.point;
  const blueEnd = result.terminations.find(
    ({ color }) => color === 'blue',
  )!.point;
  assert.ok(Math.abs(redEnd.y - blueEnd.y) > 1e-3);
  assert.equal(
    result.segments.filter((segment) => segment.color === 'white').length,
    1,
  );
  assert.ok(result.segments.some((segment) => segment.medium === 'glass'));
});

void test('scene tracing enforces interaction and distance limits', () => {
  const mirror = {
    kind: 'mirror' as const,
    id: 'mirror',
    center: { x: 5, y: 5 },
    angleDeg: 90,
    length: 8,
  };
  const limitedBounces = traceLightScene({
    source: { origin: { x: 1, y: 5 }, direction: { x: 1, y: 0 } },
    objects: [mirror],
    bounds: { x: 0, y: 0, width: 10, height: 10 },
    maxBounces: 0,
  });
  assert.equal(limitedBounces.terminations[0]?.reason, 'max-bounces');

  const limitedDistance = traceLightScene({
    source: { origin: { x: 1, y: 5 }, direction: { x: 1, y: 0 } },
    objects: [],
    bounds: { x: 0, y: 0, width: 10, height: 10 },
    maxDistance: 3,
  });
  assert.equal(limitedDistance.terminations[0]?.reason, 'max-distance');
  assert.deepEqual(limitedDistance.segments[0]?.to, { x: 4, y: 5 });
});

void test('a thin converging lens redirects a collimated ray toward its focal point', () => {
  const result = traceLightScene({
    source: { origin: { x: 1, y: 3 }, direction: { x: 1, y: 0 } },
    objects: [
      {
        kind: 'lens',
        id: 'lens',
        center: { x: 5, y: 5 },
        angleDeg: 90,
        length: 8,
        focalLength: 3,
      },
    ],
    bounds: { x: 0, y: 0, width: 10, height: 10 },
  });

  const lensHit = result.hits.find(({ objectId }) => objectId === 'lens')!;
  assert.equal(lensHit.interaction, 'focusing');
  assert.deepEqual(lensHit.point, { x: 5, y: 3 });
  const outgoing = lensHit.outgoingDirection!;
  const toFocus = { x: 8 - lensHit.point.x, y: 5 - lensHit.point.y };
  assert.ok(Math.abs(outgoing.x * toFocus.y - outgoing.y * toFocus.x) < 1e-10);
  assert.ok(outgoing.x > 0 && outgoing.y > 0);
});

void test('workshop materials transmit, scatter deterministically, and absorb', () => {
  const objects = [
    {
      kind: 'material' as const,
      id: 'clear',
      center: { x: 3, y: 5 },
      angleDeg: 90,
      length: 20,
      material: 'clear-glass' as const,
    },
    {
      kind: 'material' as const,
      id: 'frosted',
      center: { x: 5, y: 5 },
      angleDeg: 90,
      length: 20,
      material: 'frosted-glass' as const,
    },
    {
      kind: 'material' as const,
      id: 'cardboard',
      center: { x: 8, y: 5 },
      angleDeg: 90,
      length: 20,
      material: 'cardboard' as const,
    },
  ];
  const options = {
    source: { origin: { x: 1, y: 5 }, direction: { x: 1, y: 0 } },
    objects,
    bounds: { x: 0, y: 0, width: 10, height: 10 },
  };
  const result = traceLightScene(options);

  assert.deepEqual(
    result.hits.map(({ objectId, interaction }) => ({ objectId, interaction })),
    [
      { objectId: 'clear', interaction: 'transmission' },
      { objectId: 'frosted', interaction: 'scatter' },
      { objectId: 'cardboard', interaction: 'absorption' },
    ],
  );
  assert.equal(result.segments[1]?.intensity, 0.92);
  assert.ok(
    Math.abs((result.segments[2]?.intensity ?? 0) - 0.92 * 0.42) < 1e-12,
  );
  const scattered = result.hits[1]?.outgoingDirection;
  assert.ok(scattered);
  assert.ok(scattered.x > Math.cos((13 * Math.PI) / 180));
  assert.ok(Math.abs(scattered.y) > 0.05);
  assert.equal(result.terminations[0]?.reason, 'absorbed');
  assert.deepEqual(result, traceLightScene(options));
});

void test('guided prism rays follow movement, rotation and laser color', () => {
  const position = { x: 500, y: 210 };
  const white = guidedPrism(position, 0, 'white');
  assert.equal(white.spots.length, 3);
  assert.equal(new Set(white.spots.map((spot) => spot.point.y)).size, 3);
  assert.notDeepEqual(white.spots, guidedPrism(position, 16, 'white').spots);
  const blue = guidedPrism(position, 0, 'blue');
  assert.deepEqual(
    blue.spots.map((spot) => spot.color),
    ['blue'],
  );
  const miss = guidedPrism({ x: 500, y: 105 }, 0, 'white');
  assert.equal(miss.entered, false);
  assert.equal(miss.segments.length, 1);
  assert.equal(miss.segments[0].color, 'white');
});

void test('point-source shadows use similar triangles with an unchanged baseline', () => {
  assert.equal(shadowGeometry(SHADOW_START).answer, 2);
  assert.equal(shadowGeometry(54).answer, 0);
  assert.equal(shadowGeometry(56).answer, 1);
  for (let position = 20; position <= 80; position++) {
    const g = shadowGeometry(position);
    assert.ok(
      Math.abs(
        g.size * (g.x - g.sourceX) - g.height * (g.screenX - g.sourceX),
      ) < 1e-9,
    );
    assert.ok(g.size <= 290 && g.size > g.height);
  }
});

void test('ideal lens leaves an oblique center ray undeviated in either direction', () => {
  for (const sign of [1, -1]) {
    const result = traceLightScene({
      source: {
        origin: { x: 5 - 4 * sign, y: 5 - sign },
        direction: { x: 4 * sign, y: sign },
      },
      objects: [
        {
          kind: 'lens',
          id: 'center',
          center: { x: 5, y: 5 },
          angleDeg: 90,
          length: 8,
          focalLength: 3,
        },
      ],
      bounds: { x: 0, y: 0, width: 10, height: 10 },
    });
    const hit = result.hits[0];
    assert.equal(hit.objectId, 'center');
    assert.ok(
      Math.abs(hit.outgoingDirection!.y - hit.incomingDirection.y) < 1e-12,
    );
  }
});

void test('Snell law below critical angle and total internal reflection above it', () => {
  const normal = { x: 0, y: -1 };
  const low = refract({ x: 0.5, y: Math.sqrt(0.75) }, normal, 1.5, 1);
  assert.ok(Math.abs(low.direction.x - 0.75) < 1e-12);
  assert.equal(low.totalInternalReflection, false);
  const high = refract({ x: 0.8, y: 0.6 }, normal, 1.5, 1);
  assert.equal(high.totalInternalReflection, true);
  assert.deepEqual(high.direction, { x: 0.8, y: -0.6 });
});
