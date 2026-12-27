export type SpeciesRole =
  | 'producer'
  | 'herbivore'
  | 'omnivore'
  | 'predator'
  | 'decomposer';
export type SpeciesId =
  | 'grass'
  | 'wildflowers'
  | 'rabbit'
  | 'mouse'
  | 'fox'
  | 'hawk'
  | 'fungi';
export type GuidedSpeciesId =
  | SpeciesId
  | 'clover'
  | 'berry-bush'
  | 'caterpillar'
  | 'deer'
  | 'squirrel'
  | 'frog'
  | 'snake'
  | 'owl'
  | 'bacteria'
  | 'earthworm';
export type EcosystemEvent =
  | 'drought'
  | 'rainy-season'
  | 'invasive-rabbits'
  | 'habitat-restoration';

export type Species = {
  id: GuidedSpeciesId;
  name: string;
  role: SpeciesRole;
  description: string;
  eats: GuidedSpeciesId[];
  color: string;
};

export type Environment = {
  rainfall: number;
  temperature: number;
  habitat: number;
};
export type Populations = Record<SpeciesId, number>;
export type EcosystemSnapshot = { season: number; populations: Populations };

type SimulationSpecies = Omit<Species, 'id' | 'eats'> & {
  id: SpeciesId;
  eats: SpeciesId[];
};

export const SPECIES: SimulationSpecies[] = [
  {
    id: 'grass',
    name: 'Meadow grass',
    role: 'producer',
    description: 'Uses sunlight, water and air to grow.',
    eats: [],
    color: '#4ade80',
  },
  {
    id: 'wildflowers',
    name: 'Wildflowers',
    role: 'producer',
    description: 'Feed pollinators and shelter small animals.',
    eats: [],
    color: '#f472b6',
  },
  {
    id: 'rabbit',
    name: 'Rabbit',
    role: 'herbivore',
    description: 'Eats grasses and flowering plants.',
    eats: ['grass', 'wildflowers'],
    color: '#fbbf24',
  },
  {
    id: 'mouse',
    name: 'Field mouse',
    role: 'omnivore',
    description: 'Eats plants and other small food sources.',
    eats: ['grass', 'wildflowers'],
    color: '#c4b5fd',
  },
  {
    id: 'fox',
    name: 'Fox',
    role: 'predator',
    description: 'Hunts rabbits and mice.',
    eats: ['rabbit', 'mouse'],
    color: '#fb7185',
  },
  {
    id: 'hawk',
    name: 'Hawk',
    role: 'predator',
    description: 'Hunts small animals from above.',
    eats: ['rabbit', 'mouse'],
    color: '#60a5fa',
  },
  {
    id: 'fungi',
    name: 'Fungi',
    role: 'decomposer',
    description: 'Return nutrients from dead material to the soil.',
    eats: [],
    color: '#f59e0b',
  },
];

export const GUIDED_SPECIES: Species[] = [
  ...SPECIES.map(
    (item): Species =>
      item.id === 'rabbit' ? { ...item, eats: [...item.eats, 'clover'] } : item,
  ),
  {
    id: 'clover',
    name: 'Clover',
    role: 'producer',
    description: 'Uses sunlight to make food and enriches meadow soil.',
    eats: [],
    color: '#22c55e',
  },
  {
    id: 'berry-bush',
    name: 'Berry bush',
    role: 'producer',
    description: 'Makes leaves, flowers and fruit using sunlight.',
    eats: [],
    color: '#e879f9',
  },
  {
    id: 'caterpillar',
    name: 'Caterpillar',
    role: 'herbivore',
    description: 'Eats leaves from clover and wildflowers.',
    eats: ['clover', 'wildflowers'],
    color: '#a3e635',
  },
  {
    id: 'deer',
    name: 'Deer',
    role: 'herbivore',
    description: 'Browses on grasses, clover and other plants.',
    eats: ['grass', 'clover'],
    color: '#d6a06c',
  },
  {
    id: 'squirrel',
    name: 'Squirrel',
    role: 'omnivore',
    description: 'Eats seeds, fruit and several other foods.',
    eats: ['berry-bush', 'wildflowers'],
    color: '#f97316',
  },
  {
    id: 'frog',
    name: 'Adult frog',
    role: 'predator',
    description: 'Eats small animals and is eaten by larger predators.',
    eats: ['caterpillar'],
    color: '#2dd4bf',
  },
  {
    id: 'snake',
    name: 'Snake',
    role: 'predator',
    description: 'Hunts mice, frogs and other small animals.',
    eats: ['mouse', 'frog'],
    color: '#84cc16',
  },
  {
    id: 'owl',
    name: 'Owl',
    role: 'predator',
    description: 'Hunts mice, squirrels and other animals.',
    eats: ['mouse', 'squirrel'],
    color: '#818cf8',
  },
  {
    id: 'bacteria',
    name: 'Soil bacteria',
    role: 'decomposer',
    description: 'Break down dead material and recycle nutrients.',
    eats: [],
    color: '#facc15',
  },
  {
    id: 'earthworm',
    name: 'Earthworm',
    role: 'decomposer',
    description: 'Helps break down dead plant material in soil.',
    eats: [],
    color: '#fb7185',
  },
];

export const DEFAULT_ENVIRONMENT: Environment = {
  rainfall: 62,
  temperature: 55,
  habitat: 82,
};
export const DEFAULT_POPULATIONS: Populations = {
  grass: 90,
  wildflowers: 58,
  rabbit: 28,
  mouse: 24,
  fox: 7,
  hawk: 5,
  fungi: 36,
};

const clamp = (value: number, minimum: number, maximum: number) =>
  Math.min(maximum, Math.max(minimum, value));

export function starterAssessment(selected: GuidedSpeciesId[]) {
  const roles = new Set(selected.map((id) => speciesById(id)?.role));
  const missing: string[] = [];
  const reasons: string[] = [];
  if (!roles.has('producer')) {
    missing.push('a producer');
    reasons.push(
      'A producer is needed because it brings new energy into the food web by using sunlight.',
    );
  }
  if (!roles.has('herbivore') && !roles.has('omnivore')) {
    missing.push('a plant eater');
    reasons.push(
      'A plant eater is needed to move energy from producers into the animal part of the web.',
    );
  }
  if (!roles.has('predator')) {
    missing.push('a predator');
    reasons.push(
      'For this challenge, connect a predator to prey that has food.',
    );
  }
  if (!roles.has('decomposer')) {
    missing.push('a decomposer');
    reasons.push(
      'A decomposer is needed to return nutrients from dead material to the soil.',
    );
  }
  const links = foodWebLinks(selected);
  // Every consumer needs a chain that starts at a selected producer.
  const fed = new Set(
    selected.filter((id) => speciesById(id)?.role === 'producer'),
  );
  for (let pass = 0; pass < selected.length; pass++) {
    const size = fed.size;
    for (const link of links) if (fed.has(link.from)) fed.add(link.to);
    if (size === fed.size) break;
  }
  const unfed = selected.filter(
    (id) => !fed.has(id) && speciesById(id)?.role !== 'decomposer',
  );
  for (const id of unfed) {
    const consumer = speciesById(id)!;
    reasons.push(
      consumer.name +
        ' needs a food path from a plant. Check for ' +
        consumer.eats.map((food) => speciesById(food)?.name).join(' or ') +
        '.',
    );
  }
  if (!missing.length && !unfed.length)
    return {
      ready: true,
      title: 'A complete meadow food web!',
      summary:
        'Energy can enter through plants, move to animals, and nutrients can return through decomposers.',
      missing,
      links,
      reasons: [
        'Every major role is represented, and the selected organisms include connected feeding relationships.',
      ],
    };
  return {
    ready: false,
    title: missing.length ? 'Find the missing roles' : 'Bridge the food gap',
    summary: missing.length
      ? `The web is missing ${missing.join(', ')}.`
      : 'All four roles are here. Some animals still have no path to a plant.',
    missing,
    links,
    reasons,
  };
}

export function foodWebLinks(selected: GuidedSpeciesId[]) {
  const chosen = new Set(selected);
  return GUIDED_SPECIES.flatMap((consumer) =>
    consumer.eats
      .filter((food) => chosen.has(consumer.id) && chosen.has(food))
      .map((food) => ({ from: food, to: consumer.id })),
  );
}

export function simulateSeason(
  populations: Populations,
  environment: Environment,
): Populations {
  const rainFactor = clamp(environment.rainfall / 60, 0.2, 1.55);
  const temperatureFactor = clamp(
    1 - Math.abs(environment.temperature - 55) / 75,
    0.28,
    1,
  );
  const habitatFactor = clamp(environment.habitat / 80, 0.2, 1.35);
  const next = {} as Populations;
  // A proxy for litter supplied by normal turnover. Fungi cannot feed on their
  // own living population. Recycling boosts available nutrients up to a limit.
  const litter =
    (populations.grass + populations.wildflowers) * 0.2 +
    (populations.rabbit +
      populations.mouse +
      populations.fox +
      populations.hawk) *
      0.1;
  const recycling =
    Math.min(litter, populations.fungi) /
    (18 + Math.min(litter, populations.fungi));
  const soil = 0.6 + 0.6 * recycling;

  for (const species of SPECIES) {
    const population = populations[species.id];
    let capacity: number;
    let growthRate: number;
    if (species.role === 'producer') {
      capacity = 115 * rainFactor * temperatureFactor * habitatFactor * soil;
      growthRate = 0.34;
    } else if (species.role === 'decomposer') {
      capacity = litter * rainFactor;
      growthRate = 0.2;
    } else {
      const food = species.eats.reduce((sum, id) => sum + populations[id], 0);
      const foodEfficiency = species.role === 'predator' ? 0.22 : 0.42;
      capacity = food * foodEfficiency * habitatFactor;
      growthRate = species.role === 'predator' ? 0.16 : 0.24;
    }

    if (population === 0 || capacity === 0) {
      // No immigration. Avoid rounding a starving last group into immortality.
      next[species.id] = Math.floor(population * 0.65);
      continue;
    }
    // Bounded density dependence, even after a sudden loss of habitat.
    const supported =
      (population * (1 + growthRate)) /
      (1 + (growthRate * population) / capacity);
    const predators = SPECIES.filter((candidate) =>
      candidate.eats.includes(species.id),
    ).reduce((sum, candidate) => sum + populations[candidate.id], 0);
    const predation = population * predators * 0.0018;
    const climateStress = population * (1 - temperatureFactor) * 0.1;
    next[species.id] = Math.round(
      clamp(supported - predation - climateStress, 0, 180),
    );
  }
  return next;
}

export function simulateSeasons(
  populations: Populations,
  environment: Environment,
  count: number,
): Populations[] {
  const seasonCount = clamp(Math.floor(count), 1, 20);
  const results: Populations[] = [];
  let current = { ...populations };

  for (let season = 0; season < seasonCount; season += 1) {
    current = simulateSeason(current, environment);
    results.push(current);
  }

  return results;
}

export function applyEcosystemEvent(
  populations: Populations,
  environment: Environment,
  event: EcosystemEvent,
) {
  const nextPopulations = { ...populations };
  const nextEnvironment = { ...environment };
  if (event === 'drought') nextEnvironment.rainfall = 20;
  if (event === 'rainy-season') nextEnvironment.rainfall = 88;
  if (event === 'invasive-rabbits')
    nextPopulations.rabbit = clamp(nextPopulations.rabbit + 55, 0, 180);
  if (event === 'habitat-restoration')
    nextEnvironment.habitat = clamp(nextEnvironment.habitat + 28, 0, 100);
  return { populations: nextPopulations, environment: nextEnvironment };
}

export function ecosystemInsights(populations: Populations) {
  const producers = populations.grass + populations.wildflowers;
  const plantEaters = populations.rabbit + populations.mouse;
  const predators = populations.fox + populations.hawk;
  const livingSpecies = SPECIES.filter(
    (species) => populations[species.id] >= 2,
  ).length;
  if (producers < 18)
    return {
      tone: 'danger' as const,
      title: 'Plant energy is running low',
      explanation:
        'Plant eaters will have less food next season. More rain, habitat or fewer herbivores may help.',
    };
  if (plantEaters < 6 && predators > 5)
    return {
      tone: 'warning' as const,
      title: 'Predators may run short of prey',
      explanation:
        'Foxes and hawks depend on rabbits and mice in this simplified meadow.',
    };
  if (plantEaters > producers * 0.7)
    return {
      tone: 'warning' as const,
      title: 'Heavy grazing pressure',
      explanation:
        'There are many grazers for the available plants. Watch whether the plants recover next season.',
    };
  if (!populations.fungi || !predators || !plantEaters)
    return {
      tone: 'warning' as const,
      title: 'A meadow role is missing',
      explanation: !populations.fungi
        ? 'Without fungi, fewer nutrients return to plants. Try restoring the fungi.'
        : !plantEaters
          ? 'Plants have no grazers left in this meadow.'
          : 'With no predators, watch how grazing changes.',
    };
  if (livingSpecies <= 4)
    return {
      tone: 'warning' as const,
      title: 'Few populations are thriving',
      explanation:
        'Fewer kinds of organisms can make the food web less resilient to change.',
    };
  return {
    tone: 'healthy' as const,
    title: 'The food web is functioning',
    explanation:
      'Plants, consumers, predators and decomposers are all still represented. Keep watching—ecosystems naturally change.',
  };
}

export function speciesById(id: GuidedSpeciesId) {
  return GUIDED_SPECIES.find((species) => species.id === id);
}
