export type Point = { x: number; y: number };
export type LightColor = 'white' | 'red' | 'green' | 'blue';
export type MediumId = 'air' | 'water' | 'glass';

export type RaySegment = {
  from: Point;
  to: Point;
  color: LightColor;
  intensity: number;
};

export type Mirror = {
  id: string;
  center: Point;
  angleDeg: number;
  length: number;
};

const EPSILON = 1e-7;

export const REFRACTIVE_INDEX: Record<
  MediumId,
  Record<Exclude<LightColor, 'white'>, number>
> = {
  air: { red: 1, green: 1, blue: 1 },
  water: { red: 1.331, green: 1.335, blue: 1.34 },
  glass: { red: 1.51, green: 1.517, blue: 1.528 },
};

export function add(a: Point, b: Point): Point {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function subtract(a: Point, b: Point): Point {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(vector: Point, amount: number): Point {
  return { x: vector.x * amount, y: vector.y * amount };
}

export function dot(a: Point, b: Point) {
  return a.x * b.x + a.y * b.y;
}

export function cross(a: Point, b: Point) {
  return a.x * b.y - a.y * b.x;
}

export function magnitude(vector: Point) {
  return Math.hypot(vector.x, vector.y);
}

export function normalize(vector: Point): Point {
  const length = magnitude(vector);
  return length < EPSILON
    ? { x: 0, y: 0 }
    : { x: vector.x / length, y: vector.y / length };
}

export function directionBetween(from: Point, to: Point) {
  return normalize(subtract(to, from));
}

export function reflect(direction: Point, normal: Point): Point {
  const d = normalize(direction);
  const n = normalize(normal);
  return normalize(subtract(d, scale(n, 2 * dot(d, n))));
}

export function mirrorEndpoints(mirror: Mirror): [Point, Point] {
  const radians = (mirror.angleDeg * Math.PI) / 180;
  const half = scale(
    { x: Math.cos(radians), y: Math.sin(radians) },
    mirror.length / 2,
  );
  return [subtract(mirror.center, half), add(mirror.center, half)];
}

export function mirrorNormal(mirror: Mirror): Point {
  const radians = (mirror.angleDeg * Math.PI) / 180;
  return normalize({ x: -Math.sin(radians), y: Math.cos(radians) });
}

export function intersectRaySegment(
  origin: Point,
  direction: Point,
  start: Point,
  end: Point,
) {
  const ray = normalize(direction);
  const segment = subtract(end, start);
  const denominator = cross(ray, segment);
  if (Math.abs(denominator) < EPSILON) return null;
  const delta = subtract(start, origin);
  const distance = cross(delta, segment) / denominator;
  const along = cross(delta, ray) / denominator;
  if (distance <= EPSILON || along < -EPSILON || along > 1 + EPSILON)
    return null;
  return {
    point: add(origin, scale(ray, distance)),
    distance,
    along: Math.min(1, Math.max(0, along)),
  };
}

export function refract(
  direction: Point,
  normal: Point,
  fromIndex: number,
  toIndex: number,
): { direction: Point; totalInternalReflection: boolean } {
  const incoming = normalize(direction);
  let n = normalize(normal);
  if (dot(incoming, n) > 0) n = scale(n, -1);
  const ratio = fromIndex / toIndex;
  const cosine = Math.min(1, Math.max(-1, -dot(n, incoming)));
  const discriminant = 1 - ratio * ratio * (1 - cosine * cosine);
  if (discriminant < 0) {
    return {
      direction: reflect(incoming, n),
      totalInternalReflection: true,
    };
  }
  return {
    direction: normalize(
      add(
        scale(incoming, ratio),
        scale(n, ratio * cosine - Math.sqrt(discriminant)),
      ),
    ),
    totalInternalReflection: false,
  };
}

export function refractedAngle(
  incidenceDeg: number,
  from: MediumId,
  to: MediumId,
  color: Exclude<LightColor, 'white'> = 'green',
) {
  const incidence = (incidenceDeg * Math.PI) / 180;
  const ratio = REFRACTIVE_INDEX[from][color] / REFRACTIVE_INDEX[to][color];
  const sine = ratio * Math.sin(incidence);
  if (Math.abs(sine) > 1) return null;
  return (Math.asin(sine) * 180) / Math.PI;
}

export function prismSpread(
  incidenceDeg: number,
  medium: Exclude<MediumId, 'air'> = 'glass',
) {
  return (['red', 'green', 'blue'] as const).map((color) => ({
    color,
    angle: refractedAngle(incidenceDeg, 'air', medium, color) ?? 0,
  }));
}

export function angleForReflection(
  incomingDirection: Point,
  outgoingDirection: Point,
) {
  const incoming = normalize(incomingDirection);
  const outgoing = normalize(outgoingDirection);
  const normal = normalize(subtract(incoming, outgoing));
  const tangent = { x: -normal.y, y: normal.x };
  const angle = (Math.atan2(tangent.y, tangent.x) * 180) / Math.PI;
  return ((angle % 180) + 180) % 180;
}

export function pointDistanceToRay(
  point: Point,
  origin: Point,
  direction: Point,
) {
  const ray = normalize(direction);
  const offset = subtract(point, origin);
  const forward = dot(offset, ray);
  if (forward < 0) return magnitude(offset);
  return Math.abs(cross(offset, ray));
}

export function targetReached(
  point: Point,
  rayOrigin: Point,
  rayDirection: Point,
  radius = 22,
) {
  return pointDistanceToRay(point, rayOrigin, rayDirection) <= radius;
}

export function describeMaterial(
  material: 'clear-glass' | 'frosted-glass' | 'cardboard',
) {
  if (material === 'clear-glass')
    return {
      term: 'Transparent',
      transmission: 0.92,
      summary: 'It lets most light pass through clearly.',
    };
  if (material === 'frosted-glass')
    return {
      term: 'Translucent',
      transmission: 0.42,
      summary: 'It lets some light through but scatters the beam.',
    };
  return {
    term: 'Opaque',
    transmission: 0,
    summary: 'It blocks the light, creating a shadow behind it.',
  };
}
