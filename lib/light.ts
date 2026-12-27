export type Point = { x: number; y: number };
export type LightColor = 'white' | 'red' | 'green' | 'blue';
export type MediumId = 'air' | 'water' | 'glass';
export type MaterialId = 'clear-glass' | 'frosted-glass' | 'cardboard';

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

export type SceneMirror = Mirror & { kind: 'mirror' };

export type Prism = {
  kind: 'prism';
  id: string;
  points: Point[];
  medium?: Exclude<MediumId, 'air'>;
};

export type ThinLens = {
  kind: 'lens';
  id: string;
  center: Point;
  angleDeg: number;
  length: number;
  focalLength: number;
};

export type SceneMaterial = {
  kind: 'material';
  id: string;
  center: Point;
  angleDeg: number;
  length: number;
  material: MaterialId;
};

export type LightSceneObject = SceneMirror | Prism | ThinLens | SceneMaterial;

export type StageBounds = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type LightSource = {
  origin: Point;
  direction: Point;
  color?: LightColor;
  intensity?: number;
};

export type SceneRaySegment = RaySegment & {
  branchId: string;
  medium: MediumId;
};

export type RayHitEvent = {
  branchId: string;
  objectId: string;
  objectType: LightSceneObject['kind'] | 'bounds';
  interaction:
    | 'reflection'
    | 'refraction'
    | 'total-internal-reflection'
    | 'focusing'
    | 'transmission'
    | 'scatter'
    | 'absorption'
    | 'exit';
  transition?: 'entry' | 'exit';
  point: Point;
  normal: Point;
  incomingDirection: Point;
  outgoingDirection?: Point;
  color: LightColor;
  distance: number;
  bounce: number;
};

export type RayTermination = {
  branchId: string;
  point: Point;
  color: LightColor;
  reason:
    | 'bounds'
    | 'absorbed'
    | 'max-bounces'
    | 'max-distance'
    | 'invalid-direction';
};

export type LightSceneTrace = {
  segments: SceneRaySegment[];
  hits: RayHitEvent[];
  terminations: RayTermination[];
};

export type LightObstacle = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type GuidedTrace = {
  segments: { from: Point; to: Point }[];
  success: boolean;
  stopReason: 'target' | 'wall' | 'missed-next-mirror' | 'missed-target';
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
  return orientedSegmentEndpoints(mirror);
}

export function orientedSegmentEndpoints({
  center,
  angleDeg,
  length,
}: {
  center: Point;
  angleDeg: number;
  length: number;
}): [Point, Point] {
  const radians = (angleDeg * Math.PI) / 180;
  const half = scale(
    { x: Math.cos(radians), y: Math.sin(radians) },
    length / 2,
  );
  return [subtract(center, half), add(center, half)];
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

export function intersectRayCircle(
  origin: Point,
  direction: Point,
  center: Point,
  radius: number,
) {
  const ray = normalize(direction);
  const offset = subtract(origin, center);
  const b = 2 * dot(offset, ray);
  const c = dot(offset, offset) - radius * radius;
  const discriminant = b * b - 4 * c;
  if (discriminant < 0) return null;
  const root = Math.sqrt(discriminant);
  const distances = [(-b - root) / 2, (-b + root) / 2].filter(
    (distance) => distance > EPSILON,
  );
  if (!distances.length) return null;
  const distance = Math.min(...distances);
  return { point: add(origin, scale(ray, distance)), distance };
}

export function intersectRayObstacle(
  origin: Point,
  direction: Point,
  obstacle: LightObstacle,
) {
  const topLeft = { x: obstacle.x, y: obstacle.y };
  const topRight = { x: obstacle.x + obstacle.width, y: obstacle.y };
  const bottomRight = {
    x: obstacle.x + obstacle.width,
    y: obstacle.y + obstacle.height,
  };
  const bottomLeft = { x: obstacle.x, y: obstacle.y + obstacle.height };
  const hits = [
    intersectRaySegment(origin, direction, topLeft, topRight),
    intersectRaySegment(origin, direction, topRight, bottomRight),
    intersectRaySegment(origin, direction, bottomRight, bottomLeft),
    intersectRaySegment(origin, direction, bottomLeft, topLeft),
  ].filter((hit): hit is NonNullable<typeof hit> => hit !== null);
  return hits.sort((a, b) => a.distance - b.distance)[0] ?? null;
}

type SceneHitCandidate = {
  key: string;
  point: Point;
  distance: number;
  normal: Point;
  objectId: string;
  objectType: LightSceneObject['kind'] | 'bounds';
  object?: LightSceneObject;
};

type ActiveSceneRay = {
  branchId: string;
  origin: Point;
  segmentFrom: Point;
  direction: Point;
  color: LightColor;
  intensity: number;
  medium: MediumId;
  prismId: string | null;
  bounce: number;
  splitDepth: number;
  distanceTravelled: number;
};

function polygonCenter(points: Point[]): Point {
  if (!points.length) return { x: 0, y: 0 };
  return scale(
    points.reduce((sum, point) => add(sum, point), { x: 0, y: 0 }),
    1 / points.length,
  );
}

function outwardEdgeNormal(start: Point, end: Point, center: Point): Point {
  const edge = subtract(end, start);
  let normal = normalize({ x: edge.y, y: -edge.x });
  const midpoint = scale(add(start, end), 0.5);
  if (dot(normal, subtract(midpoint, center)) < 0) normal = scale(normal, -1);
  return normal;
}

function sceneCandidates(
  origin: Point,
  direction: Point,
  objects: LightSceneObject[],
  bounds: StageBounds,
  currentPrismId: string | null,
): SceneHitCandidate[] {
  const candidates: SceneHitCandidate[] = [];

  for (const object of objects) {
    if (object.kind !== 'prism') {
      const [start, end] = orientedSegmentEndpoints(object);
      const hit = intersectRaySegment(origin, direction, start, end);
      if (hit) {
        candidates.push({
          ...hit,
          key: `${object.kind}:${object.id}`,
          normal: mirrorNormal(object),
          objectId: object.id,
          objectType: object.kind,
          object,
        });
      }
      continue;
    }

    // A branch already inside one prism must leave it before another prism can
    // affect its medium. Overlapping prisms are intentionally not modelled.
    if (currentPrismId && currentPrismId !== object.id) continue;
    if (object.points.length < 3) continue;
    const center = polygonCenter(object.points);
    object.points.forEach((start, edgeIndex) => {
      const end = object.points[(edgeIndex + 1) % object.points.length];
      const hit = intersectRaySegment(origin, direction, start, end);
      if (!hit) return;
      candidates.push({
        ...hit,
        key: `prism:${object.id}:${edgeIndex.toString().padStart(6, '0')}`,
        normal: outwardEdgeNormal(start, end, center),
        objectId: object.id,
        objectType: 'prism',
        object,
      });
    });
  }

  const corners = [
    { x: bounds.x, y: bounds.y },
    { x: bounds.x + bounds.width, y: bounds.y },
    { x: bounds.x + bounds.width, y: bounds.y + bounds.height },
    { x: bounds.x, y: bounds.y + bounds.height },
  ];
  const boundsCenter = polygonCenter(corners);
  corners.forEach((start, edgeIndex) => {
    const end = corners[(edgeIndex + 1) % corners.length];
    const hit = intersectRaySegment(origin, direction, start, end);
    if (!hit) return;
    candidates.push({
      ...hit,
      key: `bounds:${edgeIndex}`,
      normal: outwardEdgeNormal(start, end, boundsCenter),
      objectId: 'bounds',
      objectType: 'bounds',
    });
  });

  return candidates;
}

function closestSceneHit(candidates: SceneHitCandidate[]) {
  return candidates.sort((a, b) => {
    if (Math.abs(a.distance - b.distance) > EPSILON)
      return a.distance - b.distance;
    return a.key.localeCompare(b.key);
  })[0];
}

function colorIndex(color: LightColor, medium: MediumId) {
  return REFRACTIVE_INDEX[medium][color === 'white' ? 'green' : color];
}

function rotate(vector: Point, angleRad: number): Point {
  const cosine = Math.cos(angleRad);
  const sine = Math.sin(angleRad);
  return normalize({
    x: vector.x * cosine - vector.y * sine,
    y: vector.x * sine + vector.y * cosine,
  });
}

function deterministicScatter(direction: Point, objectId: string): Point {
  let hash = 2166136261;
  for (const character of objectId) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  const sign = (hash & 1) === 0 ? -1 : 1;
  const magnitudeDeg = 6 + ((hash >>> 1) % 601) / 100;
  return rotate(direction, (sign * magnitudeDeg * Math.PI) / 180);
}

// Paraxial thin lens: outgoing slope = incoming slope - ray height / f.
// In particular, an oblique ray through the optical center stays straight.
function thinLensDirection(
  incoming: Point,
  hitPoint: Point,
  lens: ThinLens,
): Point {
  let opticalAxis = mirrorNormal(lens);
  if (dot(opticalAxis, incoming) < 0) opticalAxis = scale(opticalAxis, -1);
  if (Math.abs(lens.focalLength) < EPSILON) return normalize(incoming);
  const transverse = { x: -opticalAxis.y, y: opticalAxis.x };
  const height = dot(subtract(hitPoint, lens.center), transverse);
  const change = (-height * dot(incoming, opticalAxis)) / lens.focalLength;
  return normalize(add(incoming, scale(transverse, change)));
}

export const SHADOW_START = 55;
export function shadowGeometry(position: number) {
  const sourceX = 95,
    screenX = 690,
    height = 64;
  const center = (value: number) => 145 + value * 4.4;
  const projected = (value: number) =>
    (height * (screenX - sourceX)) / (center(value) - sourceX);
  const initial = projected(SHADOW_START);
  const size = projected(position);
  return {
    sourceX,
    screenX,
    height,
    x: center(position),
    size,
    initial,
    ratio: size / initial,
    answer: size === initial ? 2 : size > initial ? 0 : 1,
  };
}

/**
 * Traces a static 2D optical scene. Call this when scene state changes; it is
 * deterministic geometry and does not need its own animation loop.
 */
export function traceLightScene({
  source,
  objects,
  bounds,
  maxBounces = 12,
  maxSplits = 1,
  maxDistance = 10_000,
  epsilon = 1e-5,
}: {
  source: LightSource;
  objects: LightSceneObject[];
  bounds: StageBounds;
  maxBounces?: number;
  maxSplits?: number;
  maxDistance?: number;
  epsilon?: number;
}): LightSceneTrace {
  const segments: SceneRaySegment[] = [];
  const hits: RayHitEvent[] = [];
  const terminations: RayTermination[] = [];
  const initialDirection = normalize(source.direction);
  const safeEpsilon = Math.max(EPSILON * 10, Math.abs(epsilon));

  if (magnitude(initialDirection) < EPSILON) {
    terminations.push({
      branchId: 'ray',
      point: source.origin,
      color: source.color ?? 'white',
      reason: 'invalid-direction',
    });
    return { segments, hits, terminations };
  }

  const queue: ActiveSceneRay[] = [
    {
      branchId: 'ray',
      origin: source.origin,
      segmentFrom: source.origin,
      direction: initialDirection,
      color: source.color ?? 'white',
      intensity: Math.max(0, source.intensity ?? 1),
      medium: 'air',
      prismId: null,
      bounce: 0,
      splitDepth: 0,
      distanceTravelled: 0,
    },
  ];

  while (queue.length) {
    const ray = queue.shift()!;
    const remainingDistance = Math.max(0, maxDistance - ray.distanceTravelled);
    const hit = closestSceneHit(
      sceneCandidates(ray.origin, ray.direction, objects, bounds, ray.prismId),
    );
    const visibleDistance = hit
      ? magnitude(subtract(hit.point, ray.segmentFrom))
      : Number.POSITIVE_INFINITY;

    if (!hit || visibleDistance > remainingDistance) {
      const point = add(
        ray.segmentFrom,
        scale(ray.direction, remainingDistance),
      );
      if (remainingDistance > EPSILON) {
        segments.push({
          from: ray.segmentFrom,
          to: point,
          color: ray.color,
          intensity: ray.intensity,
          branchId: ray.branchId,
          medium: ray.medium,
        });
      }
      terminations.push({
        branchId: ray.branchId,
        point,
        color: ray.color,
        reason: 'max-distance',
      });
      continue;
    }

    segments.push({
      from: ray.segmentFrom,
      to: hit.point,
      color: ray.color,
      intensity: ray.intensity,
      branchId: ray.branchId,
      medium: ray.medium,
    });

    if (hit.objectType === 'bounds') {
      hits.push({
        branchId: ray.branchId,
        objectId: 'bounds',
        objectType: 'bounds',
        interaction: 'exit',
        point: hit.point,
        normal: hit.normal,
        incomingDirection: ray.direction,
        color: ray.color,
        distance: visibleDistance,
        bounce: ray.bounce,
      });
      terminations.push({
        branchId: ray.branchId,
        point: hit.point,
        color: ray.color,
        reason: 'bounds',
      });
      continue;
    }

    if (ray.bounce >= Math.max(0, maxBounces)) {
      terminations.push({
        branchId: ray.branchId,
        point: hit.point,
        color: ray.color,
        reason: 'max-bounces',
      });
      continue;
    }

    if (hit.objectType === 'mirror') {
      const outgoing = reflect(ray.direction, hit.normal);
      hits.push({
        branchId: ray.branchId,
        objectId: hit.objectId,
        objectType: 'mirror',
        interaction: 'reflection',
        point: hit.point,
        normal: hit.normal,
        incomingDirection: ray.direction,
        outgoingDirection: outgoing,
        color: ray.color,
        distance: visibleDistance,
        bounce: ray.bounce,
      });
      queue.push({
        ...ray,
        origin: add(hit.point, scale(outgoing, safeEpsilon)),
        segmentFrom: hit.point,
        direction: outgoing,
        intensity: ray.intensity * 0.98,
        bounce: ray.bounce + 1,
        distanceTravelled: ray.distanceTravelled + visibleDistance,
      });
      continue;
    }

    if (hit.objectType === 'lens') {
      const lens = hit.object as ThinLens;
      const outgoing = thinLensDirection(ray.direction, hit.point, lens);
      hits.push({
        branchId: ray.branchId,
        objectId: lens.id,
        objectType: 'lens',
        interaction: 'focusing',
        point: hit.point,
        normal: hit.normal,
        incomingDirection: ray.direction,
        outgoingDirection: outgoing,
        color: ray.color,
        distance: visibleDistance,
        bounce: ray.bounce,
      });
      queue.push({
        ...ray,
        origin: add(hit.point, scale(outgoing, safeEpsilon)),
        segmentFrom: hit.point,
        direction: outgoing,
        intensity: ray.intensity * 0.96,
        bounce: ray.bounce + 1,
        distanceTravelled: ray.distanceTravelled + visibleDistance,
      });
      continue;
    }

    if (hit.objectType === 'material') {
      const materialObject = hit.object as SceneMaterial;
      const material = describeMaterial(materialObject.material);
      if (materialObject.material === 'cardboard') {
        hits.push({
          branchId: ray.branchId,
          objectId: materialObject.id,
          objectType: 'material',
          interaction: 'absorption',
          point: hit.point,
          normal: hit.normal,
          incomingDirection: ray.direction,
          color: ray.color,
          distance: visibleDistance,
          bounce: ray.bounce,
        });
        terminations.push({
          branchId: ray.branchId,
          point: hit.point,
          color: ray.color,
          reason: 'absorbed',
        });
        continue;
      }

      const scattered = materialObject.material === 'frosted-glass';
      const outgoing = scattered
        ? deterministicScatter(ray.direction, materialObject.id)
        : ray.direction;
      hits.push({
        branchId: ray.branchId,
        objectId: materialObject.id,
        objectType: 'material',
        interaction: scattered ? 'scatter' : 'transmission',
        point: hit.point,
        normal: hit.normal,
        incomingDirection: ray.direction,
        outgoingDirection: outgoing,
        color: ray.color,
        distance: visibleDistance,
        bounce: ray.bounce,
      });
      queue.push({
        ...ray,
        origin: add(hit.point, scale(outgoing, safeEpsilon)),
        segmentFrom: hit.point,
        direction: outgoing,
        intensity: ray.intensity * material.transmission,
        bounce: ray.bounce + 1,
        distanceTravelled: ray.distanceTravelled + visibleDistance,
      });
      continue;
    }

    const prism = hit.object as Prism;
    const entering = ray.prismId !== prism.id;
    const nextMedium: MediumId = entering ? (prism.medium ?? 'glass') : 'air';
    const colors: LightColor[] =
      entering &&
      ray.color === 'white' &&
      ray.splitDepth < Math.max(0, maxSplits)
        ? ['red', 'green', 'blue']
        : [ray.color];

    colors.forEach((color) => {
      const refraction = refract(
        ray.direction,
        entering ? hit.normal : scale(hit.normal, -1),
        colorIndex(color, ray.medium),
        colorIndex(color, nextMedium),
      );
      const outgoing = refraction.direction;
      const childId =
        colors.length > 1 ? `${ray.branchId}.${color}` : ray.branchId;
      hits.push({
        branchId: childId,
        objectId: prism.id,
        objectType: 'prism',
        interaction: refraction.totalInternalReflection
          ? 'total-internal-reflection'
          : 'refraction',
        transition: refraction.totalInternalReflection
          ? undefined
          : entering
            ? 'entry'
            : 'exit',
        point: hit.point,
        normal: hit.normal,
        incomingDirection: ray.direction,
        outgoingDirection: outgoing,
        color,
        distance: visibleDistance,
        bounce: ray.bounce,
      });
      queue.push({
        ...ray,
        branchId: childId,
        origin: add(hit.point, scale(outgoing, safeEpsilon)),
        segmentFrom: hit.point,
        direction: outgoing,
        color,
        intensity:
          (ray.intensity * (refraction.totalInternalReflection ? 1 : 0.96)) /
          colors.length,
        medium: refraction.totalInternalReflection ? ray.medium : nextMedium,
        prismId: refraction.totalInternalReflection
          ? ray.prismId
          : entering
            ? prism.id
            : null,
        bounce: ray.bounce + 1,
        splitDepth: ray.splitDepth + (colors.length > 1 ? 1 : 0),
        distanceTravelled: ray.distanceTravelled + visibleDistance,
      });
    });
  }

  return { segments, hits, terminations };
}

export function traceReflections({
  source,
  mirrors,
  target,
  targetRadius = 27,
  obstacles = [],
  maxDistance = 620,
}: {
  source: Point;
  mirrors: Mirror[];
  target: Point;
  targetRadius?: number;
  obstacles?: LightObstacle[];
  maxDistance?: number;
}): GuidedTrace {
  if (!mirrors.length) {
    return { segments: [], success: false, stopReason: 'missed-target' };
  }

  const segments = [{ from: source, to: mirrors[0].center }];
  let origin = mirrors[0].center;
  let direction = reflect(
    directionBetween(source, origin),
    mirrorNormal(mirrors[0]),
  );

  for (let index = 1; index < mirrors.length; index += 1) {
    const [start, end] = mirrorEndpoints(mirrors[index]);
    const mirrorHit = intersectRaySegment(origin, direction, start, end);
    const wallHit = obstacles
      .map((obstacle) => intersectRayObstacle(origin, direction, obstacle))
      .filter((hit): hit is NonNullable<typeof hit> => hit !== null)
      .sort((a, b) => a.distance - b.distance)[0];

    if (wallHit && (!mirrorHit || wallHit.distance < mirrorHit.distance)) {
      segments.push({ from: origin, to: wallHit.point });
      return { segments, success: false, stopReason: 'wall' };
    }
    if (!mirrorHit) {
      segments.push({
        from: origin,
        to: add(origin, scale(direction, maxDistance)),
      });
      return { segments, success: false, stopReason: 'missed-next-mirror' };
    }

    segments.push({ from: origin, to: mirrorHit.point });
    origin = mirrorHit.point;
    direction = reflect(direction, mirrorNormal(mirrors[index]));
  }

  const targetHit = intersectRayCircle(origin, direction, target, targetRadius);
  const wallHit = obstacles
    .map((obstacle) => intersectRayObstacle(origin, direction, obstacle))
    .filter((hit): hit is NonNullable<typeof hit> => hit !== null)
    .sort((a, b) => a.distance - b.distance)[0];

  if (wallHit && (!targetHit || wallHit.distance < targetHit.distance)) {
    segments.push({ from: origin, to: wallHit.point });
    return { segments, success: false, stopReason: 'wall' };
  }
  if (targetHit) {
    segments.push({ from: origin, to: target });
    return { segments, success: true, stopReason: 'target' };
  }
  segments.push({
    from: origin,
    to: add(origin, scale(direction, maxDistance)),
  });
  return { segments, success: false, stopReason: 'missed-target' };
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

export function describeMaterial(material: MaterialId) {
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

// The same vertices drive both the draggable prism and its ray intersections.
export function guidedPrism(position: Point, angle: number, color: LightColor) {
  const theta = (angle * Math.PI) / 180;
  const points = [
    [-58, 60],
    [0, -70],
    [58, 60],
  ].map(([x, y]) => ({
    x: position.x + x * Math.cos(theta) - y * Math.sin(theta),
    y: position.y + x * Math.sin(theta) + y * Math.cos(theta),
  }));
  const trace = traceLightScene({
    source: { origin: { x: 94, y: 210 }, direction: { x: 1, y: 0 }, color },
    objects: [{ kind: 'prism', id: 'glass', points, medium: 'glass' }],
    bounds: { x: 0, y: 0, width: 690, height: 400 },
    maxBounces: 12,
    maxSplits: 1,
    maxDistance: 2400,
  });
  const spots = trace.terminations.filter(
    ({ point }) =>
      Math.abs(point.x - 690) < 0.01 && point.y >= 55 && point.y <= 345,
  );
  return {
    ...trace,
    points,
    spots,
    entered: trace.hits.some((hit) => hit.transition === 'entry'),
  };
}
