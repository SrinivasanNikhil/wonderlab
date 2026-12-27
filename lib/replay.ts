import { z } from 'zod';
import { PLANET_PRESETS } from './physics.ts';
import { DEFAULT_POPULATIONS, GUIDED_SPECIES, SPECIES } from './ecosystem.ts';
import { ELEMENTS } from './chemistry.ts';
import type { NotebookEntry } from './notebook.ts';

const percent = z.number().min(0).max(100);
const angle = z.number().finite();
const point = z.object({
  x: z.number().min(-100).max(900),
  y: z.number().min(-100).max(600),
});
const color = z.enum(['white', 'red', 'green', 'blue']);
const material = z.enum(['clear-glass', 'frosted-glass', 'cardboard']);
const species = z.enum([
  'grass',
  'wildflowers',
  'rabbit',
  'mouse',
  'fox',
  'hawk',
  'fungi',
]);
const population = z.number().int().min(0).max(180);
const schema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('orbit'),
    stage: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    selectedId: z
      .string()
      .refine((id) => PLANET_PRESETS.some((p) => p.id === id)),
    massScale: z.number().min(0.24).max(10000000),
    extremeMass: z.boolean(),
    distanceScale: z.number().min(0.35).max(1.8),
    density: z.number().min(0.3).max(15),
    velocityScale: z.number().min(0.2).max(1.8),
    setupMode: z.enum(['preserve', 'circular']),
    collisionMode: z.enum(['none', 'bounce', 'merge']),
  }),
  z.object({
    kind: z.literal('elements'),
    mode: z.enum(['starter', 'expanded']),
    counts: z
      .record(
        z.string().refine((s) => ELEMENTS.some((e) => e.symbol === s)),
        z.number().int().min(1).max(6),
      )
      .refine((c) => Object.keys(c).length <= 3),
    conditions: z
      .array(z.enum(['heat', 'electricity', 'water', 'oxygen']))
      .max(4),
  }),
  z.object({
    kind: z.literal('web'),
    selected: z
      .array(
        species.or(
          z.enum([
            'clover',
            'berry-bush',
            'caterpillar',
            'deer',
            'squirrel',
            'frog',
            'snake',
            'owl',
            'bacteria',
            'earthworm',
          ]),
        ),
      )
      .max(8),
  }),
  z.object({
    kind: z.literal('seasons'),
    populations: z.object({
      grass: population,
      wildflowers: population,
      rabbit: population,
      mouse: population,
      fox: population,
      hawk: population,
      fungi: population,
    }),
    environment: z.object({
      rainfall: percent,
      temperature: percent,
      habitat: percent,
    }),
    focus: species,
    season: z.number().int().nonnegative(),
    runLength: z.union([z.literal(1), z.literal(3), z.literal(5)]),
  }),
  z.object({
    kind: z.literal('guided'),
    missionIndex: z.number().int().min(0).max(6),
    mirrorAngles: z.tuple([angle, angle]),
    shadowPosition: z.number().min(20).max(80),
    material,
    starterColor: color,
    prismAngle: angle,
    prismPosition: point,
  }),
  z.object({
    kind: z.literal('optics'),
    sourceColor: color,
    sourceAngle: angle,
    selectedId: z.string().max(40),
    objects: z
      .array(
        z.object({
          id: z.string().regex(/^optic-\d{1,9}$/),
          optic: z.enum(['mirror', 'prism', 'lens', 'material']),
          position: point,
          angle,
          scale: z.number().min(0.4).max(1.5),
          material,
        }),
      )
      .max(8),
  }),
  z.object({
    kind: z.literal('mix'),
    round: z.number().int().min(0).max(4),
    levels: z.array(percent).length(3),
  }),
]);
export type Setup = z.infer<typeof schema>;
const labs = {
  orbit: 'space',
  elements: 'chemistry',
  web: 'ecosystem',
  seasons: 'ecosystem',
  guided: 'light',
  optics: 'light',
  mix: 'light',
};
export function readSetup(lab: string, value: unknown) {
  const parsed = schema.safeParse(value);
  return parsed.success && labs[parsed.data.kind] === lab
    ? parsed.data
    : undefined;
}

// Earlier entries have display values only. Recover available controls, never a previous result.
export function recoverSetup(entry: NotebookEntry) {
  if (entry.setup) return entry.setup;
  const d = entry.details;
  const num = (key: string, fallback = 0) =>
    Number.isFinite(parseFloat(d[key])) ? parseFloat(d[key]) : fallback;
  const read = (value: unknown) => readSetup(entry.lab, value);
  if (entry.lab === 'space') {
    const planet = PLANET_PRESETS.find((p) =>
      entry.title.startsWith(p.name + ' '),
    );
    const velocityScale = num('Starting speed', 1);
    const massScale = num('Planet mass', 1);
    return read({
      kind: 'orbit',
      stage: velocityScale === 1 ? 1 : 3,
      selectedId: planet?.id,
      massScale,
      extremeMass: massScale > 5,
      distanceScale: num('Orbital distance', 1),
      density: planet?.density,
      velocityScale,
      setupMode:
        d['Starting speed'] === 'Original speed' ? 'preserve' : 'circular',
      collisionMode: 'merge',
    });
  }
  if (entry.lab === 'chemistry' && d.Elements) {
    const counts = Object.fromEntries(
      d.Elements.split(' + ').map((part) => {
        const [symbol, n] = part.split(' ').reverse();
        return [symbol, Number(n ?? 1)];
      }),
    );
    return read({
      kind: 'elements',
      mode: d.Mode?.startsWith('Expanded') ? 'expanded' : 'starter',
      counts,
      conditions:
        d.Conditions && d.Conditions !== 'None' ? d.Conditions.split(', ') : [],
    });
  }
  if (entry.lab === 'ecosystem') {
    if (d.Organisms)
      return read({
        kind: 'web',
        selected: GUIDED_SPECIES.filter((s) =>
          d.Organisms.split(', ').includes(s.name),
        ).map((s) => s.id),
      });
    const focus = SPECIES.find(
      (s) => s.name === d.Species || entry.title.startsWith(s.name + ' '),
    )?.id;
    if (!focus) return;
    return read({
      kind: 'seasons',
      season: num('Seasons', 1) - 1,
      focus,
      runLength: Number(entry.title.match(/over (\d+)/)?.[1] ?? 1),
      populations: {
        ...DEFAULT_POPULATIONS,
        [focus]: num(
          'Starting population',
          Number(
            entry.result.match(/from (\d+)/)?.[1] ?? DEFAULT_POPULATIONS[focus],
          ),
        ),
      },
      environment: {
        rainfall: num('Rainfall', 62),
        temperature: num('Temperature', 55),
        habitat: num('Habitat quality', 82),
      },
    });
  }
  if (d.Red)
    return read({
      kind: 'mix',
      round: ['Sunshine', 'Lagoon', 'Orchid', 'Apricot', 'Moonlight'].findIndex(
        (n) => entry.title.endsWith(n),
      ),
      levels: ['Red', 'Green', 'Blue'].map((k) => num(k)),
    });
  if (d.Mission) {
    const [a, x, y] = d['Prism pose']?.match(/-?[\d.]+/g)?.map(Number) ?? [
      0, 500, 210,
    ];
    return read({
      kind: 'guided',
      missionIndex: num('Mission') - 1,
      mirrorAngles: [
        num('Mirror angles', 150),
        parseFloat(d['Mirror angles']?.split(', ')[1]) || 0,
      ],
      shadowPosition: num('Toy position', 55),
      starterColor: d['Light source']?.split(' ')[0].toLowerCase() ?? 'white',
      material: d.Material?.toLowerCase().replace(' ', '-') ?? 'clear-glass',
      prismAngle: a,
      prismPosition: { x, y },
    });
  }
  if (d.Light) {
    const [x, y, angle, scale] = d.Selected?.match(/-?[\d.]+/g)?.map(
      Number,
    ) ?? [385, 205, 38, 78];
    const objects = (d.Optics ? d.Optics.split(', ') : []).map((optic, i) => ({
      id: 'optic-' + (i + 1),
      optic,
      position: { x: 300 + i * 45, y: 200 },
      angle: 0,
      scale: 0.78,
      material: 'clear-glass',
    }));
    const selected = objects.find((o) => d.Selected?.startsWith(o.optic));
    if (selected)
      Object.assign(selected, {
        position: { x, y },
        angle,
        scale: scale / 100,
      });
    return read({
      kind: 'optics',
      sourceColor: d.Light,
      sourceAngle: num('Source angle'),
      selectedId: selected?.id ?? '',
      objects,
    });
  }
}

export function variables(setup: Setup): Record<string, string | number> {
  switch (setup.kind) {
    case 'orbit':
      return {
        Planet: setup.selectedId,
        Stage: setup.stage,
        Mass: setup.massScale,
        Distance: setup.distanceScale,
        Density: setup.density,
        Speed: setup.velocityScale,
        'Speed rule': setup.setupMode,
        Collisions: setup.collisionMode,
      };
    case 'elements':
      return {
        Mode: setup.mode,
        Elements: Object.keys(setup.counts).sort().join(', '),
        ...Object.fromEntries(
          Object.entries(setup.counts)
            .filter(([, n]) => n !== 1)
            .map(([s, n]) => [s + ' count', n]),
        ),
        ...Object.fromEntries(setup.conditions.map((c) => [c, 'on'])),
      };
    case 'web':
      return Object.fromEntries(setup.selected.map((id) => [id, 'present']));
    case 'seasons':
      return {
        ...setup.environment,
        ...setup.populations,
        'Run length': setup.runLength,
        Focus: setup.focus,
      };
    case 'mix':
      return {
        Target: setup.round + 1,
        Red: setup.levels[0],
        Green: setup.levels[1],
        Blue: setup.levels[2],
      };
    case 'guided':
      return {
        Mission: setup.missionIndex + 1,
        'Mirror 1': setup.mirrorAngles[0],
        'Mirror 2': setup.mirrorAngles[1],
        'Toy position': setup.shadowPosition,
        Material: setup.material,
        Color: setup.starterColor,
        'Prism angle': setup.prismAngle,
        'Prism position': setup.prismPosition.x + ', ' + setup.prismPosition.y,
      };
    case 'optics':
      return {
        Color: setup.sourceColor,
        'Beam angle': setup.sourceAngle,
        ...Object.fromEntries(
          setup.objects.flatMap((o, i) =>
            Object.entries({
              type: o.optic,
              angle: o.angle,
              size: o.scale,
              position: o.position.x + ', ' + o.position.y,
              material: o.material,
            }).map(([k, v]) => ['Optic ' + (i + 1) + ' ' + k, v]),
          ),
        ),
      };
  }
}
export function changes(before: Setup, after: Setup) {
  const a = variables(before),
    b = variables(after);
  if (before.kind === 'elements' && after.kind === 'elements') {
    for (const symbol of Object.keys(before.counts)) {
      if (after.counts[symbol]) {
        a[symbol + ' count'] = before.counts[symbol];
        b[symbol + ' count'] = after.counts[symbol];
      }
    }
  }
  const absent =
    before.kind === 'web' ? 'absent' : before.kind === 'elements' ? 'off' : '—';
  return [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .filter((key) => a[key] !== b[key])
    .map((key) => ({ key, from: a[key] ?? absent, to: b[key] ?? absent }));
}
