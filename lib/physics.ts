export type Vec2 = { x: number; y: number };

export type Body = {
  id: string;
  name: string;
  color: string;
  mass: number;
  radius: number;
  density: number;
  position: Vec2;
  velocity: Vec2;
  visualRadius: number;
};

export type CollisionMode = 'none' | 'merge' | 'bounce';

export type CollisionEvent = {
  kind: 'merge' | 'bounce';
  names: string[];
  message: string;
};

export type StepResult = { bodies: Body[]; events: CollisionEvent[] };

export const G = 4 * Math.PI * Math.PI;
export const EARTH_MASS_SOLAR = 3.0034896e-6;
export const EARTH_RADIUS_AU = 4.26352e-5;
export const EARTH_DENSITY = 5.514;
export const DAYS_PER_YEAR = 365.256;

export type PlanetPreset = {
  id: string;
  name: string;
  color: string;
  massEarth: number;
  radiusEarth: number;
  density: number;
  distanceAU: number;
  angle: number;
};

export const PLANET_PRESETS: PlanetPreset[] = [
  { id: 'mercury', name: 'Mercury', color: '#b9afa4', massEarth: 0.0553, radiusEarth: 0.383, density: 5.43, distanceAU: 0.387, angle: 0.1 },
  { id: 'venus', name: 'Venus', color: '#edae61', massEarth: 0.815, radiusEarth: 0.949, density: 5.24, distanceAU: 0.723, angle: 2.05 },
  { id: 'earth', name: 'Earth', color: '#3b82f6', massEarth: 1, radiusEarth: 1, density: 5.514, distanceAU: 1, angle: 3.55 },
  { id: 'mars', name: 'Mars', color: '#df6946', massEarth: 0.1074, radiusEarth: 0.532, density: 3.93, distanceAU: 1.524, angle: 5.1 },
  { id: 'jupiter', name: 'Jupiter', color: '#d6a374', massEarth: 317.83, radiusEarth: 11.21, density: 1.33, distanceAU: 5.203, angle: 1.18 },
  { id: 'saturn', name: 'Saturn', color: '#e2c481', massEarth: 95.16, radiusEarth: 9.45, density: 0.687, distanceAU: 9.537, angle: 4.25 },
  { id: 'uranus', name: 'Uranus', color: '#73d6de', massEarth: 14.54, radiusEarth: 4.01, density: 1.27, distanceAU: 19.19, angle: 2.76 },
  { id: 'neptune', name: 'Neptune', color: '#4e72e8', massEarth: 17.15, radiusEarth: 3.88, density: 1.64, distanceAU: 30.07, angle: 5.72 },
];

const cloneVec = (vector: Vec2): Vec2 => ({ x: vector.x, y: vector.y });
export const cloneBody = (body: Body): Body => ({ ...body, position: cloneVec(body.position), velocity: cloneVec(body.velocity) });
export const cloneBodies = (bodies: Body[]): Body[] => bodies.map(cloneBody);
export const magnitude = (vector: Vec2) => Math.hypot(vector.x, vector.y);
export const distanceBetween = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

export function createSolarSystem(planetIds?: string[]): Body[] {
  const chosen = planetIds ? PLANET_PRESETS.filter((planet) => planetIds.includes(planet.id)) : PLANET_PRESETS;
  const sun: Body = {
    id: 'sun', name: 'Sun', color: '#ffc63d', mass: 1, radius: 0.00465047, density: 1.408,
    position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 }, visualRadius: 18,
  };
  const planets = chosen.map((planet) => {
    const position = { x: Math.cos(planet.angle) * planet.distanceAU, y: Math.sin(planet.angle) * planet.distanceAU };
    const speed = circularOrbitSpeed(sun.mass, planet.massEarth * EARTH_MASS_SOLAR, planet.distanceAU);
    return {
      id: planet.id,
      name: planet.name,
      color: planet.color,
      mass: planet.massEarth * EARTH_MASS_SOLAR,
      radius: planet.radiusEarth * EARTH_RADIUS_AU,
      density: planet.density,
      position,
      velocity: { x: -Math.sin(planet.angle) * speed, y: Math.cos(planet.angle) * speed },
      visualRadius: Math.max(3.2, Math.min(10, 3 + Math.sqrt(planet.radiusEarth) * 1.75)),
    } satisfies Body;
  });
  // Velocities above are relative to the Sun. Shift every body equally.
  return centerMomentumFrame([sun, ...planets]);
}

export function circularOrbitSpeed(primaryMass: number, orbitingMass: number, radiusAU: number) {
  return Math.sqrt(G * (primaryMass + orbitingMass) / radiusAU);
}

export function orbitalPeriod(primaryMass: number, orbitingMass: number, radiusAU: number) {
  return Math.sqrt((4 * Math.PI * Math.PI * radiusAU ** 3) / (G * (primaryMass + orbitingMass)));
}

export function radiusFromMassAndDensity(massSolar: number, densityGcm3: number) {
  const massEarth = massSolar / EARTH_MASS_SOLAR;
  return EARTH_RADIUS_AU * Math.cbrt(massEarth * EARTH_DENSITY / densityGcm3);
}

export function surfaceGravityMS2(body: Body) {
  const massEarth = body.mass / EARTH_MASS_SOLAR;
  const radiusEarth = body.radius / EARTH_RADIUS_AU;
  return 9.80665 * massEarth / (radiusEarth * radiusEarth);
}

export function accelerations(bodies: Body[], softening = 1e-7): Vec2[] {
  const result = bodies.map(() => ({ x: 0, y: 0 }));
  for (let i = 0; i < bodies.length; i += 1) {
    for (let j = i + 1; j < bodies.length; j += 1) {
      const dx = bodies[j].position.x - bodies[i].position.x;
      const dy = bodies[j].position.y - bodies[i].position.y;
      const distanceSquared = dx * dx + dy * dy + softening * softening;
      const inverseDistanceCubed = 1 / (distanceSquared * Math.sqrt(distanceSquared));
      const factor = G * inverseDistanceCubed;
      result[i].x += factor * bodies[j].mass * dx;
      result[i].y += factor * bodies[j].mass * dy;
      result[j].x -= factor * bodies[i].mass * dx;
      result[j].y -= factor * bodies[i].mass * dy;
    }
  }
  return result;
}

export function stepSystem(input: Body[], dtYears: number, collisionMode: CollisionMode = 'none', collisionScale = 1): StepResult {
  const bodies = cloneBodies(input);
  const firstAcceleration = accelerations(bodies);
  for (let i = 0; i < bodies.length; i += 1) {
    bodies[i].velocity.x += firstAcceleration[i].x * dtYears * 0.5;
    bodies[i].velocity.y += firstAcceleration[i].y * dtYears * 0.5;
    bodies[i].position.x += bodies[i].velocity.x * dtYears;
    bodies[i].position.y += bodies[i].velocity.y * dtYears;
  }
  const secondAcceleration = accelerations(bodies);
  for (let i = 0; i < bodies.length; i += 1) {
    bodies[i].velocity.x += secondAcceleration[i].x * dtYears * 0.5;
    bodies[i].velocity.y += secondAcceleration[i].y * dtYears * 0.5;
  }
  const collisionResult = resolveCollisions(bodies, collisionMode, collisionScale);
  return collisionResult;
}

function resolveCollisions(input: Body[], mode: CollisionMode, scale: number): StepResult {
  if (mode === 'none') return { bodies: input, events: [] };
  const bodies = cloneBodies(input);
  const events: CollisionEvent[] = [];
  for (let i = 0; i < bodies.length; i += 1) {
    for (let j = i + 1; j < bodies.length; j += 1) {
      const a = bodies[i];
      const b = bodies[j];
      if (distanceBetween(a.position, b.position) > (a.radius + b.radius) * scale) continue;
      if (mode === 'merge') {
        const mass = a.mass + b.mass;
        const position = { x: (a.position.x * a.mass + b.position.x * b.mass) / mass, y: (a.position.y * a.mass + b.position.y * b.mass) / mass };
        const velocity = { x: (a.velocity.x * a.mass + b.velocity.x * b.mass) / mass, y: (a.velocity.y * a.mass + b.velocity.y * b.mass) / mass };
        const merged: Body = {
          ...a,
          id: `${a.id}-${b.id}`,
          name: `${a.name} + ${b.name}`,
          mass,
          radius: Math.cbrt(a.radius ** 3 + b.radius ** 3),
          density: (a.density * a.mass + b.density * b.mass) / mass,
          visualRadius: Math.min(24, Math.cbrt(a.visualRadius ** 3 + b.visualRadius ** 3)),
          position,
          velocity,
        };
        bodies.splice(j, 1);
        bodies.splice(i, 1, merged);
        events.push({ kind: 'merge', names: [a.name, b.name], message: `${a.name} and ${b.name} merged. Momentum was conserved.` });
        j = i;
      } else {
        const nx = b.position.x - a.position.x;
        const ny = b.position.y - a.position.y;
        const length = Math.max(Math.hypot(nx, ny), 1e-12);
        const normal = { x: nx / length, y: ny / length };
        const relative = { x: b.velocity.x - a.velocity.x, y: b.velocity.y - a.velocity.y };
        const alongNormal = relative.x * normal.x + relative.y * normal.y;
        if (alongNormal >= 0) continue;
        const impulse = (-2 * alongNormal) / (1 / a.mass + 1 / b.mass);
        a.velocity.x -= (impulse / a.mass) * normal.x;
        a.velocity.y -= (impulse / a.mass) * normal.y;
        b.velocity.x += (impulse / b.mass) * normal.x;
        b.velocity.y += (impulse / b.mass) * normal.y;
        events.push({ kind: 'bounce', names: [a.name, b.name], message: `${a.name} and ${b.name} bounced apart.` });
      }
    }
  }
  return { bodies, events };
}

export function moveBodyToOrbit(bodies: Body[], bodyId: string, distanceAU: number, mode: 'circular' | 'preserve', velocityScale = 1) {
  const next = cloneBodies(bodies);
  const sun = next.find((body) => body.id === 'sun');
  const body = next.find((candidate) => candidate.id === bodyId);
  if (!sun || !body) return next;
  const relative = { x: body.position.x - sun.position.x, y: body.position.y - sun.position.y };
  const angle = Math.atan2(relative.y, relative.x);
  body.position = { x: sun.position.x + Math.cos(angle) * distanceAU, y: sun.position.y + Math.sin(angle) * distanceAU };
  if (mode === 'circular') {
    const speed = circularOrbitSpeed(sun.mass, body.mass, distanceAU) * velocityScale;
    body.velocity = { x: sun.velocity.x - Math.sin(angle) * speed, y: sun.velocity.y + Math.cos(angle) * speed };
  } else {
    const relativeVelocity = { x: body.velocity.x - sun.velocity.x, y: body.velocity.y - sun.velocity.y };
    body.velocity = { x: sun.velocity.x + relativeVelocity.x * velocityScale, y: sun.velocity.y + relativeVelocity.y * velocityScale };
  }
  return next;
}

export function systemMomentum(bodies: Body[]): Vec2 {
  return bodies.reduce((sum, body) => ({ x: sum.x + body.mass * body.velocity.x, y: sum.y + body.mass * body.velocity.y }), { x: 0, y: 0 });
}

export function centerMomentumFrame(input: Body[]): Body[] {
  const bodies = cloneBodies(input);
  const momentum = systemMomentum(bodies);
  const totalMass = bodies.reduce((sum, body) => sum + body.mass, 0);
  for (const body of bodies) {
    body.velocity.x -= momentum.x / totalMass;
    body.velocity.y -= momentum.y / totalMass;
  }
  return bodies;
}

export function systemEnergy(bodies: Body[]) {
  let kinetic = 0;
  let potential = 0;
  for (let i = 0; i < bodies.length; i += 1) {
    kinetic += 0.5 * bodies[i].mass * (bodies[i].velocity.x ** 2 + bodies[i].velocity.y ** 2);
    for (let j = i + 1; j < bodies.length; j += 1) {
      potential -= G * bodies[i].mass * bodies[j].mass / Math.max(distanceBetween(bodies[i].position, bodies[j].position), 1e-9);
    }
  }
  return kinetic + potential;
}

export function centerOfMass(bodies: Body[]): Vec2 {
  const totalMass = bodies.reduce((sum, body) => sum + body.mass, 0);
  return bodies.reduce((sum, body) => ({ x: sum.x + body.position.x * body.mass / totalMass, y: sum.y + body.position.y * body.mass / totalMass }), { x: 0, y: 0 });
}

export function predictPath(input: Body[], bodyId: string, dtYears: number, steps: number): Vec2[] {
  let bodies = cloneBodies(input);
  const path: Vec2[] = [];
  for (let step = 0; step < steps; step += 1) {
    bodies = stepSystem(bodies, dtYears, 'none').bodies;
    const body = bodies.find((candidate) => candidate.id === bodyId);
    if (!body) break;
    path.push(cloneVec(body.position));
  }
  return path;
}

// Compress the range for display only. Keep each planet's baseline recognizable.
export function displayRadius(base: number, massScale: number, densityRatio: number) {
  const relativeRadius = Math.cbrt(massScale / densityRatio);
  const size = (base + 3) * Math.pow(relativeRadius, 0.85);
  return size <= 16 ? Math.max(3, size) : 16 + 3 * Math.log(size / 16);
}

// Resolve the shortest local gravitational timescale, including close approaches.
// If a frame runs out of steps, advance the clock only by the integrated time.
export function advanceSystem(input: Body[], years: number, mode: CollisionMode, budget = 160) {
  let bodies = input;
  let elapsed = 0;
  let events: CollisionEvent[] = [];
  for (let step = 0; step < budget && elapsed < years; step++) {
    let dt = years - elapsed;
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i], b = bodies[j];
        const r = Math.max(1e-7, distanceBetween(a.position, b.position));
        dt = Math.min(dt, orbitalPeriod(a.mass, b.mass, r) / 1024);
      }
    }
    const result = stepSystem(bodies, dt, mode);
    elapsed += dt;
    bodies = result.bodies;
    events = result.events;
    if (events.length) break;
  }
  return { bodies, elapsed, events };
}

export function orbitPreview(input: Body[], id: string, singlePlanet: boolean, mode: CollisionMode = 'merge') {
  let bodies = input;
  const planet = bodies.find(body => body.id === id);
  const sun = bodies.find(body => body.id === 'sun');
  if (!planet || !sun) return [];
  const period = orbitalPeriod(sun.mass, planet.mass, distanceBetween(sun.position, planet.position));
  const interval = Math.min(period / 360, singlePlanet ? Infinity : 0.001);
  const path = [{ ...planet.position }];
  for (let i = 0; i < 360; i++) {
    const result = advanceSystem(bodies, interval, mode, 12);
    bodies = result.bodies;
    const body = bodies.find(item => item.id === id);
    if (!body || result.events.length) break;
    path.push({ ...body.position });
  }
  return path;
}
