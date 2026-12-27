'use client';
import { switchLabTab } from './lab-keys';
import { LiveStage } from './live-stage';
import { Replay, ReplayGuide, useSetup } from './replay';

import { useState } from 'react';
import {
  Bird,
  BookOpen,
  CheckCircle2,
  CircleDot,
  CloudRain,
  Droplets,
  Eye,
  EyeOff,
  Flower2,
  FlaskConical,
  Leaf,
  Lightbulb,
  Minus,
  Orbit,
  PawPrint,
  Play,
  Plus,
  Rabbit,
  Recycle,
  RefreshCw,
  Sparkles,
  Sprout,
  Sun,
  SunMedium,
  ThermometerSun,
  Trees,
  TrendingDown,
  TrendingUp,
  Wheat,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StaticLink } from '@/components/static-link';
import { Card, CardContent } from '@/components/ui/card';
import {
  Predict,
  SaveExperimentButton,
} from '@/components/save-experiment-button';
import { Slider } from '@/components/ui/slider';
import {
  applyEcosystemEvent,
  DEFAULT_ENVIRONMENT,
  DEFAULT_POPULATIONS,
  ecosystemInsights,
  GUIDED_SPECIES,
  simulateSeasons,
  SPECIES,
  speciesById,
  starterAssessment,
  type EcosystemEvent,
  type Environment,
  type GuidedSpeciesId,
  type Populations,
  type SpeciesId,
  type SpeciesRole,
} from '@/lib/ecosystem';
import type { NotebookEntryDraft } from '@/lib/notebook';

type LabMode = 'starter' | 'expanded';
type Prediction = 'grow' | 'shrink' | 'steady';
type RunLength = 1 | 3 | 5;

const ROLE_ORDER: { role: SpeciesRole; label: string; hint: string }[] = [
  {
    role: 'producer',
    label: 'Producer',
    hint: 'Captures energy from sunlight',
  },
  {
    role: 'herbivore',
    label: 'Plant eater',
    hint: 'Moves plant energy to animals',
  },
  { role: 'predator', label: 'Predator', hint: 'Depends on other animals' },
  {
    role: 'decomposer',
    label: 'Decomposer',
    hint: 'Returns nutrients to the soil',
  },
];

const EVENTS: { id: EcosystemEvent; label: string; icon: React.ReactNode }[] = [
  { id: 'drought', label: 'Drought', icon: <Sun /> },
  { id: 'rainy-season', label: 'Rainy season', icon: <CloudRain /> },
  { id: 'invasive-rabbits', label: 'Rabbit boom', icon: <Rabbit /> },
  { id: 'habitat-restoration', label: 'Restore habitat', icon: <Trees /> },
];

export function EcosystemLab() {
  return (
    <Replay lab="ecosystem">
      <Activity />
    </Replay>
  );
}
function Activity() {
  const [mode, setMode] = useState<LabMode>(
    useSetup('seasons') ? 'expanded' : 'starter',
  );
  return (
    <main className="min-h-screen bg-background text-foreground">
      <EcosystemHeader />
      <div className="mx-auto max-w-[1500px] px-4 pb-16 pt-5 sm:px-6 lg:px-8">
        <div className="ecosystem-hero">
          <div>
            <Badge>Life science · Systems & change</Badge>
            <h1>Build a living ecosystem</h1>
            <p>
              Follow energy through a food web, then change resources and
              populations to discover how living systems respond.
            </p>
          </div>
          <div className="ecosystem-hero-cycle">
            <Sun />
            <span>Energy</span>
            <Leaf />
            <span>Life</span>
            <Recycle />
            <span>Matter</span>
          </div>
        </div>
        <div
          className="ecosystem-mode-switcher"
          role="tablist"
          tabIndex={-1}
          onKeyDown={switchLabTab}
          aria-label="Ecosystem lab difficulty"
        >
          <button
            role="tab"
            tabIndex={mode === 'starter' ? 0 : -1}
            id="starter-tab"
            aria-controls="starter-panel"
            aria-selected={mode === 'starter'}
            className={mode === 'starter' ? 'active' : ''}
            onClick={() => setMode('starter')}
          >
            <span>A</span>
            <div>
              <strong>Guided Food Web</strong>
              <small>Learn each role and build a complete meadow</small>
            </div>
            <Badge>Starter</Badge>
          </button>
          <button
            role="tab"
            tabIndex={mode === 'expanded' ? 0 : -1}
            id="expanded-tab"
            aria-controls="expanded-panel"
            aria-selected={mode === 'expanded'}
            className={mode === 'expanded' ? 'active expanded' : ''}
            onClick={() => setMode('expanded')}
          >
            <span>B</span>
            <div>
              <strong>Ecosystem Simulator</strong>
              <small>
                Control populations, climate and environmental events
              </small>
            </div>
            <Badge>Expanded</Badge>
          </button>
        </div>
        <div
          role="tabpanel"
          id="starter-panel"
          aria-labelledby="starter-tab"
          hidden={mode !== 'starter'}
        >
          <StarterEcosystem />
        </div>
        <div
          role="tabpanel"
          id="expanded-panel"
          aria-labelledby="expanded-tab"
          hidden={mode !== 'expanded'}
        >
          <ExpandedEcosystem active={mode === 'expanded'} />
        </div>
        <ModelBoundary />
      </div>
    </main>
  );
}

function EcosystemHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-[#090d26]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <StaticLink href="/" className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-2xl bg-[linear-gradient(145deg,#34d399,#0f766e)] shadow-[0_0_30px_rgba(52,211,153,.25)]">
            <Trees className="size-5 text-white" />
          </span>
          <span>
            <strong className="block text-[17px] font-extrabold tracking-tight text-white">
              Wonderlab
            </strong>
            <small className="block text-[10px] font-semibold uppercase tracking-[.18em] text-emerald-300">
              Science playground
            </small>
          </span>
        </StaticLink>
        <nav className="subject-nav" aria-label="Science labs">
          <StaticLink href="/">
            <Orbit /> Space
          </StaticLink>
          <StaticLink href="/chemistry">
            <FlaskConical /> Chemistry
          </StaticLink>
          <StaticLink href="/ecosystem" className="active">
            <Trees /> Ecosystems
          </StaticLink>
          <StaticLink href="/light">
            <SunMedium /> Light
          </StaticLink>
          <StaticLink href="/notebook">
            <BookOpen /> Notebook
          </StaticLink>
        </nav>
        <Badge className="hidden border-emerald-300/20 bg-emerald-300/10 text-emerald-200 sm:flex">
          Ages 8–13
        </Badge>
      </div>
    </header>
  );
}

function StarterEcosystem() {
  const [selected, setSelected] = useState<GuidedSpeciesId[]>(
    useSetup('web')?.selected ?? [],
  );
  const [idea, setIdea] = useState('');
  const [checked, setChecked] = useState(false);
  const [roleClues, setRoleClues] = useState(false);
  const assessment = starterAssessment(selected);
  const roles = new Set(selected.map((id) => speciesById(id)?.role));
  const nextRole = ROLE_ORDER.find((item) =>
    item.role === 'herbivore'
      ? !roles.has('herbivore') && !roles.has('omnivore')
      : !roles.has(item.role),
  );
  const toggle = (id: GuidedSpeciesId) => {
    setChecked(false);
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : current.length < 8
          ? [...current, id]
          : current,
    );
  };
  return (
    <section className="ecosystem-lab-panel">
      <ReplayGuide current={{ kind: 'web', selected }} />
      <div className="ecosystem-mission">
        <span>
          <Sparkles />
        </span>
        <div>
          <p>Guided mission</p>
          <h2>Link plants to animals and add a recycler</h2>
          <small>
            {roleClues && nextRole
              ? `Next, find ${nextRole.label.toLowerCase()}: ${nextRole.hint}.`
              : roleClues
                ? assessment.ready
                  ? 'Every animal has a food path. Check your web!'
                  : assessment.reasons[0]
                : 'Choose organisms based on what you know, then check your food web.'}
          </small>
        </div>
        <Badge>
          {checked || roleClues
            ? `${4 - assessment.missing.length}/4 roles`
            : `${selected.length} chosen`}
        </Badge>
      </div>
      <div data-live-workspace className="ecosystem-workbench">
        <Card
          id="my-meadow"
          className="ecosystem-stage-card border-0 py-0 ring-1 ring-white/8"
        >
          <LiveStage
            lab="meadow"
            action={
              <span>
                {selected.length}/8 chosen · {assessment.links.length}{' '}
                {assessment.links.length === 1 ? 'link' : 'links'}
              </span>
            }
          >
            <EcosystemStage selected={selected} populations={null} />
          </LiveStage>
          <div className="food-paths">
            <output>
              {assessment.links.length} feeding links · {selected.length}/8
              spots filled
            </output>
            {assessment.links.length ? (
              assessment.links.map((link) => (
                <span key={`${link.from}-${link.to}`}>
                  {speciesById(link.from)?.name} <b>→</b>{' '}
                  {speciesById(link.to)?.name}
                </span>
              ))
            ) : (
              <small>Add connected organisms to reveal energy pathways.</small>
            )}
          </div>
        </Card>
        <div className="ecosystem-side">
          <Card className="organism-picker border-0 py-0 ring-1 ring-white/8">
            <div className="ecosystem-card-heading">
              <div>
                <p>1 · Choose organisms</p>
                <strong>Choose up to 8 groups</strong>
              </div>
              <div className="role-clue-actions">
                <button
                  aria-pressed={roleClues}
                  onClick={() => setRoleClues((value) => !value)}
                >
                  {roleClues ? <Eye /> : <EyeOff />}
                  {roleClues ? 'Hide role clues' : 'Show role clues'}
                </button>
                <button
                  onClick={() => {
                    setSelected([]);
                    setIdea('');
                    setChecked(false);
                  }}
                >
                  <RefreshCw /> Reset
                </button>
              </div>
            </div>
            <CardContent className="p-4">
              <div className="role-progress">
                {ROLE_ORDER.map((item) => {
                  const complete =
                    item.role === 'herbivore'
                      ? roles.has('herbivore') || roles.has('omnivore')
                      : roles.has(item.role);
                  return (
                    <div
                      key={item.role}
                      className={
                        (roleClues || checked) && complete ? 'complete' : ''
                      }
                    >
                      <span>
                        {(roleClues || checked) && complete ? (
                          <CheckCircle2 />
                        ) : (
                          roleIcon(item.role)
                        )}
                      </span>
                      <strong>{item.label}</strong>
                    </div>
                  );
                })}
              </div>
              {selected.length === 8 && (
                <output className="px-4 text-sm text-amber-200">
                  All spots taken. Tap a chosen organism to make room.
                </output>
              )}
              <div className="web-progress">
                <span>
                  {selected.length}/8 chosen · {assessment.links.length} feeding
                  links
                </span>
                <button
                  onClick={() =>
                    document
                      .getElementById('my-meadow')
                      ?.scrollIntoView({ block: 'center' })
                  }
                >
                  View meadow
                </button>
              </div>
              <div className="starter-organisms">
                {GUIDED_SPECIES.map((species) => (
                  <button
                    key={species.id}
                    disabled={
                      selected.length >= 8 && !selected.includes(species.id)
                    }
                    aria-pressed={selected.includes(species.id)}
                    className={selected.includes(species.id) ? 'selected' : ''}
                    onClick={() => toggle(species.id)}
                  >
                    <span style={{ color: species.color }}>
                      {speciesIcon(species.id)}
                    </span>
                    <div>
                      <strong>{species.name}</strong>
                      {roleClues && (
                        <>
                          <small>{friendlyRole(species.role)}</small>
                          <em>{species.description}</em>
                        </>
                      )}
                    </div>
                    {selected.includes(species.id) && <CheckCircle2 />}
                  </button>
                ))}
              </div>
              {!checked && (
                <Predict
                  value={idea}
                  onChange={setIdea}
                  prompt="Will every animal find food? Why?"
                />
              )}
              <Button
                className="ecosystem-check-button"
                disabled={selected.length < 2}
                onClick={() => setChecked(true)}
              >
                <Leaf /> Check my food web
              </Button>
            </CardContent>
          </Card>
          {checked && (
            <Card
              className={`starter-assessment ${assessment.ready ? 'ready' : ''} border-0 py-0`}
              aria-live="polite"
            >
              <CardContent className="p-4">
                <span>
                  {assessment.ready ? <CheckCircle2 /> : <Lightbulb />}
                </span>
                <div>
                  <h3>{assessment.title}</h3>
                  <p>{assessment.summary}</p>
                  {!assessment.ready && (
                    <ul>
                      {assessment.reasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  )}
                  {assessment.ready && (
                    <small>
                      Great work! You are ready to take the reins in the
                      Expanded Lab.
                    </small>
                  )}
                  <SaveExperimentButton
                    className="notebook-save-result"
                    experiment={{
                      lab: 'ecosystem',
                      setup: { kind: 'web', selected },
                      title: assessment.ready
                        ? 'A complete meadow food web'
                        : 'My food web investigation',
                      question:
                        'Can these organisms make a connected meadow food web?',
                      prediction: idea,
                      result: `${assessment.title} ${assessment.summary}`,
                      details: {
                        Organisms: selected
                          .map((id) => speciesById(id)?.name ?? id)
                          .join(', '),
                        'Food links': `${assessment.links.length}`,
                      },
                    }}
                  />
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </section>
  );
}

function ExpandedEcosystem({ active }: { active: boolean }) {
  const restored = useSetup('seasons');
  const [populations, setPopulations] = useState<Populations>(
    restored?.populations ?? {
      ...DEFAULT_POPULATIONS,
    },
  );
  const [environment, setEnvironment] = useState<Environment>(
    restored?.environment ?? {
      ...DEFAULT_ENVIRONMENT,
    },
  );
  const [season, setSeason] = useState(restored?.season ?? 0);
  const [history, setHistory] = useState<
    { season: number; populations: Populations }[]
  >([{ season, populations }]);
  const [focus, setFocus] = useState<SpeciesId>(restored?.focus ?? 'rabbit');
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [verdict, setVerdict] = useState<string | null>(null);
  const [lastExperiment, setLastExperiment] =
    useState<NotebookEntryDraft | null>(null);
  const [runLength, setRunLength] = useState<RunLength>(
    restored?.runLength ?? 1,
  );
  const setup = {
    kind: 'seasons' as const,
    environment,
    populations,
    focus,
    runLength,
    season,
  };
  const insight = ecosystemInsights(populations);
  const [streak, setStreak] = useState(0);
  // Keep the experiment state, but mount the sliders only when they can
  // measure a visible track and expose their keyboard inputs.
  if (!active) return null;
  const forecast = simulateSeasons(populations, environment, runLength);
  const projected = forecast[forecast.length - 1];
  const watch = speciesById(focus)?.name;
  const preview = (
    <div className="meadow-look">
      <strong>
        {watch} · {populations[focus]} now
      </strong>
      <div className="forecast-line">
        <span style={{ width: (100 * populations[focus]) / 180 + '%' }} />
      </div>
      <p>
        Forecast after {runLength} {runLength === 1 ? 'season' : 'seasons'} ·{' '}
        {projected[focus]}
      </p>
      <div className="forecast-line">
        <span
          style={{
            width: (100 * projected[focus]) / 180 + '%',
            background: '#79deff',
          }}
        />
      </div>
      <small>Preview only. Run to advance time.</small>
    </div>
  );
  const clearOutcome = () => {
    setVerdict(null);
    setLastExperiment(null);
  };
  const editPopulations = (next: Populations) => {
    setPopulations(next);
    setHistory((current) => [
      ...current.slice(0, -1),
      { season, populations: next },
    ]);
  };
  const changeEnvironment = (next: Environment) => {
    clearOutcome();
    setEnvironment(next);
  };
  const runExperiment = () => {
    const before = populations[focus];
    const results = forecast;
    setStreak((previous) =>
      results.reduce(
        (count, values) =>
          count >= 3
            ? 3
            : values.grass >= 65 && Object.values(values).every((n) => n >= 5)
              ? count + 1
              : 0,
        previous,
      ),
    );
    const next = results.at(-1)!;
    const direction: Prediction =
      next[focus] > before + 1
        ? 'grow'
        : next[focus] < before - 1
          ? 'shrink'
          : 'steady';
    const nextSeason = season + runLength;
    setPopulations(next);
    setSeason(nextSeason);
    setHistory((current) =>
      [
        ...current,
        ...results.map((result, index) => ({
          season: season + index + 1,
          populations: result,
        })),
      ].slice(-10),
    );
    setVerdict(
      prediction
        ? prediction === direction
          ? `After ${runLength} ${runLength === 1 ? 'season' : 'seasons'}, your prediction matched: ${speciesById(focus)?.name} did ${direction === 'grow' ? 'grow' : direction === 'shrink' ? 'shrink' : 'stay fairly steady'}.`
          : `After ${runLength} ${runLength === 1 ? 'season' : 'seasons'}, ${speciesById(focus)?.name} actually ${direction === 'grow' ? 'grew' : direction === 'shrink' ? 'shrank' : 'stayed fairly steady'}. Surprises help scientists revise ideas.`
        : null,
    );
    setLastExperiment({
      setup,
      lab: 'ecosystem',
      title: `${speciesById(focus)?.name} over ${runLength} ${runLength === 1 ? 'season' : 'seasons'}`,
      question: `How will ${speciesById(focus)?.name.toLowerCase()} change after ${runLength} ${runLength === 1 ? 'season' : 'seasons'}?`,
      prediction: prediction
        ? `I thought it would ${prediction === 'steady' ? 'stay steady' : prediction}.`
        : '',
      result: `${speciesById(focus)?.name} went from ${before} to ${next[focus]}.`,
      details: {
        Species: speciesById(focus)?.name ?? focus,
        'Starting population': String(before),
        'Final population': String(next[focus]),
        Rainfall: `${environment.rainfall}/100`,
        Temperature: `${environment.temperature}/100`,
        'Habitat quality': `${environment.habitat}/100`,
        Seasons: `${season + 1}–${nextSeason}`,
      },
    });
    setPrediction(null);
  };
  const reset = () => {
    setStreak(0);
    setFocus('rabbit');
    setRunLength(1);
    setPopulations({ ...DEFAULT_POPULATIONS });
    setEnvironment({ ...DEFAULT_ENVIRONMENT });
    setSeason(0);
    setHistory([{ season: 0, populations: { ...DEFAULT_POPULATIONS } }]);
    setPrediction(null);
    setVerdict(null);
    setLastExperiment(null);
  };
  const event = (id: EcosystemEvent) => {
    const next = applyEcosystemEvent(populations, environment, id);
    editPopulations(next.populations);
    setEnvironment(next.environment);
    setPrediction(null);
    setVerdict(null);
    setLastExperiment(null);
  };
  return (
    <section className="ecosystem-lab-panel">
      <ReplayGuide current={lastExperiment?.setup ?? setup} />
      <div className="expanded-toolbar">
        <div>
          <p>Season {season}</p>
          <h2>Meadow ecosystem simulator</h2>
        </div>
        <div className="expanded-actions">
          <Button variant="outline" onClick={reset}>
            <RefreshCw /> Reset meadow
          </Button>
          <div className="season-runner">
            <span>Run for</span>
            <fieldset
              className="season-options"

              aria-label="Number of seasons"
            >
              {([1, 3, 5] as RunLength[]).map((length) => (
                <button
                  key={length}
                  aria-label={`Run length: ${length} ${length === 1 ? 'season' : 'seasons'}`}
                  aria-pressed={runLength === length}
                  onClick={() => {
                    clearOutcome();
                    setRunLength(length);
                  }}
                >
                  {length}
                </button>
              ))}
            </fieldset>
          </div>
          <Button onClick={runExperiment}>
            <Play /> Run {runLength} {runLength === 1 ? 'season' : 'seasons'}
          </Button>
        </div>
      </div>
      <Card className="expanded-instructions border-0 py-0 ring-1 ring-white/8">
        <CardContent className="p-4">
          <div className="instruction-heading">
            <span>
              <FlaskConical />
            </span>
            <div>
              <p>How to investigate</p>
              <strong>Change one thing, then look for a pattern</strong>
            </div>
          </div>
          <ol className="instruction-steps">
            <li>
              <b>1</b>
              <span>Choose a species to watch</span>
            </li>
            <li>
              <b>2</b>
              <span>Change its world or population</span>
            </li>
            <li>
              <b>3</b>
              <span>Predict what will happen</span>
            </li>
            <li>
              <b>4</b>
              <span>Run seasons and compare</span>
            </li>
          </ol>
          <div className="investigation-prompts">
            <span>Try an investigation:</span>
            <p>
              <strong>Drought detective</strong> Lower rainfall. Which
              population changes first?
            </p>
            <p>
              <strong>Predator &amp; prey</strong> Add rabbits. What happens to
              foxes?
            </p>
            <p>
              <strong>Habitat rescue</strong> Damage habitat, then restore it.
            </p>
          </div>
        </CardContent>
      </Card>
      <div className="quest-strip">
        <div aria-live="polite" aria-atomic="true">
          <strong>
            {streak === 3
              ? 'Meadow keeper · Mission complete!'
              : 'Meadow keeper · ' + streak + ' / 3 seasons'}
          </strong>
          <p>
            Game goal · Keep grass at 65 or more and every population at 5 or
            more for three seasons in a row.
          </p>
        </div>
        <div className="flex gap-2" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <Sprout key={n} color={n <= streak ? '#6ee7b7' : '#657390'} />
          ))}
        </div>
      </div>
      <div data-live-workspace className="ecosystem-expanded-grid">
        <Card className="ecosystem-stage-card expanded border-0 py-0 ring-1 ring-white/8">
          <LiveStage
            lab="meadow"
            action={
              <span>
                Season {season} · {speciesById(focus)?.name}{' '}
                {populations[focus]}
              </span>
            }
          >
            <EcosystemStage
              selected={SPECIES.map((item) => item.id)}
              populations={populations}
              environment={environment}
              focus={focus}
            />
          </LiveStage>
          <PopulationHistory history={history} focus={focus} />
          <div className="px-4 py-2 text-sm text-emerald-100">
            <strong>Follow the food · {watch}</strong>
            <p>
              {focus === 'fungi'
                ? 'Dead material feeds fungi. Try removing fungi and watch the plants.'
                : speciesById(focus)?.role === 'producer'
                  ? 'Sunlight supplies energy. Fungi help return nutrients to the soil.'
                  : 'Food available now · ' +
                    speciesById(focus)
                      ?.eats.map(
                        (id) =>
                          speciesById(id)?.name +
                          ' ' +
                          populations[id as SpeciesId],
                      )
                      .join(' + ')}
            </p>
            {!populations[focus] && (
              <p>This group is gone. Use the plus button to reintroduce it.</p>
            )}
          </div>
          <output
            aria-live={lastExperiment ? 'polite' : 'off'}
            className="px-4 py-2 text-sm text-emerald-100"
          >
            {lastExperiment
              ? lastExperiment.result
              : `Watching ${speciesById(focus)?.name} · ${populations[focus]} now. Run to see the next ${runLength === 1 ? 'season' : runLength + ' seasons'}.`}
          </output>
          <div className={`ecosystem-insight ${insight.tone}`}>
            <span>
              {insight.tone === 'healthy' ? <CheckCircle2 /> : <Lightbulb />}
            </span>
            <div>
              <strong>{insight.title}</strong>
              <p>{insight.explanation}</p>
            </div>
          </div>
        </Card>
        <div className="ecosystem-control-column">
          <Card className="environment-controls border-0 py-0 ring-1 ring-white/8">
            <div className="ecosystem-card-heading">
              <div>
                <p>1 · Change the environment</p>
                <strong>Resources and habitat</strong>
              </div>
            </div>
            <CardContent className="space-y-4 p-4">
              <MeadowWeather environment={environment} />
              {preview}
              <EnvironmentControl
                icon={<Droplets />}
                label="Rainfall"
                value={`${environment.rainfall}/100`}
                hint="Plants need water"
                slider={
                  <Slider
                    min={10}
                    max={100}
                    value={[environment.rainfall]}
                    onValueChange={(value) =>
                      changeEnvironment({
                        ...environment,
                        rainfall: firstValue(value),
                      })
                    }
                    aria-label="Rainfall"
                    aria-valuetext={environment.rainfall + ' out of 100'}
                  />
                }
              />
              <EnvironmentControl
                icon={<ThermometerSun />}
                label="Temperature"
                value={`${environment.temperature}/100`}
                hint="55 is mild for this meadow"
                slider={
                  <Slider
                    min={5}
                    max={100}
                    value={[environment.temperature]}
                    onValueChange={(value) =>
                      changeEnvironment({
                        ...environment,
                        temperature: firstValue(value),
                      })
                    }
                    aria-label="Temperature"
                    aria-valuetext={environment.temperature + ' out of 100'}
                  />
                }
              />
              <EnvironmentControl
                icon={<Trees />}
                label="Habitat quality"
                value={`${environment.habitat}/100`}
                hint="Space, shelter and plant diversity"
                slider={
                  <Slider
                    min={10}
                    max={100}
                    value={[environment.habitat]}
                    onValueChange={(value) =>
                      changeEnvironment({
                        ...environment,
                        habitat: firstValue(value),
                      })
                    }
                    aria-label="Habitat quality"
                    aria-valuetext={environment.habitat + ' out of 100'}
                  />
                }
              />
              <p className="text-sm text-slate-300">
                {environment.rainfall < 35
                  ? 'Dry'
                  : environment.rainfall > 70
                    ? 'Wet'
                    : 'Moderate rainfall'}{' '}
                ·{' '}
                {environment.temperature < 35
                  ? 'Cool'
                  : environment.temperature > 70
                    ? 'Hot'
                    : 'Mild'}{' '}
                ·{' '}
                {environment.habitat < 40
                  ? 'Limited shelter'
                  : environment.habitat > 70
                    ? 'Plenty of shelter'
                    : 'Some shelter'}
              </p>
              <div className="ecosystem-events">
                {EVENTS.map((item) => (
                  <button key={item.id} onClick={() => event(item.id)}>
                    {item.icon}
                    {item.label}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card className="population-controls border-0 py-0 ring-1 ring-white/8">
            <div className="ecosystem-card-heading">
              <div>
                <p>2 · Set starting populations</p>
                <strong>Choose a species to watch</strong>
              </div>
            </div>
            <CardContent className="p-4">
              <div className="population-list">
                {SPECIES.map((species) => (
                  <div
                    key={species.id}
                    className={focus === species.id ? 'active' : ''}
                  >
                    <button
                      aria-pressed={focus === species.id}
                      onClick={() => {
                        clearOutcome();
                        setFocus(species.id);
                        setPrediction(null);
                        setVerdict(null);
                      }}
                    >
                      <span style={{ color: species.color }}>
                        {speciesIcon(species.id)}
                      </span>
                      <div>
                        <strong>{species.name}</strong>
                        <small>{friendlyRole(species.role)}</small>
                      </div>
                    </button>
                    <div
                      className="population-stepper"
                      style={{
                        background:
                          'linear-gradient(to right, #1d5256 ' +
                          populations[species.id] / 1.8 +
                          '%, #172339 0)',
                      }}
                    >
                      <button
                        disabled={populations[species.id] === 0}
                        aria-label={`Remove five ${species.name}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          clearOutcome();
                          editPopulations({
                            ...populations,
                            [species.id]: Math.max(
                              0,
                              populations[species.id] - 5,
                            ),
                          });
                        }}
                      >
                        <Minus />
                      </button>
                      <b>
                        <output aria-live="polite">
                          <span className="sr-only">
                            {species.name} population{' '}
                          </span>
                          {populations[species.id]}
                        </output>
                      </b>
                      <button
                        disabled={populations[species.id] >= 180}
                        aria-label={`Add five ${species.name}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          clearOutcome();
                          editPopulations({
                            ...populations,
                            [species.id]: Math.min(
                              180,
                              populations[species.id] + 5,
                            ),
                          });
                        }}
                      >
                        <Plus />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {preview}
              <div className="ecosystem-prediction">
                <p>
                  Before the next run, predict{' '}
                  {speciesById(focus)?.name.toLowerCase()}:
                </p>
                <div>
                  {(['grow', 'shrink', 'steady'] as Prediction[]).map(
                    (item) => (
                      <button
                        key={item}
                        aria-pressed={prediction === item}
                        onClick={() => {
                          clearOutcome();
                          setPrediction(item);
                        }}
                      >
                        {item === 'grow' ? (
                          <TrendingUp />
                        ) : item === 'shrink' ? (
                          <TrendingDown />
                        ) : (
                          <CircleDot />
                        )}
                        {item}
                      </button>
                    ),
                  )}
                </div>
                <Button className="mt-3 w-full" onClick={runExperiment}>
                  Run {runLength} {runLength === 1 ? 'season' : 'seasons'}
                </Button>
                {lastExperiment && <small>{lastExperiment.result}</small>}
                {verdict && <small>{verdict}</small>}
                {lastExperiment && (
                  <SaveExperimentButton
                    experiment={lastExperiment}
                    className="notebook-save-result"
                  />
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}

function EcosystemStage({
  selected,
  populations,
  environment,
  focus,
}: {
  environment?: Environment;
  focus?: SpeciesId;
  selected: GuidedSpeciesId[];
  populations: Populations | null;
}) {
  return (
    <div className="ecosystem-stage">
      {environment ? (
        <MeadowWeather environment={environment} />
      ) : (
        <div className="ecosystem-sky">
          <Sun />
          <CloudRain />
        </div>
      )}
      <div className="ecosystem-ground">
        <div className="ecosystem-soil">
          <Recycle />{' '}
          {selected.some((id) => speciesById(id)?.role === 'decomposer') &&
          (!populations || populations.fungi > 0)
            ? 'Dead matter feeds recyclers · nutrients return to soil'
            : 'Missing recyclers · add soil life'}
        </div>
        {selected.map((id, index) => {
          const species = speciesById(id)!;
          return (
            <div
              key={id}
              data-watching={focus === id}
              className={`ecosystem-organism organism-${id}`}
              style={
                {
                  '--organism-index': index,
                  '--organism-color': species.color,
                } as React.CSSProperties
              }
            >
              <span
                style={
                  populations
                    ? {
                        opacity: populations[id as SpeciesId] ? 1 : 0.32,
                        transform:
                          'scale(' +
                          (0.68 +
                            Math.sqrt(populations[id as SpeciesId] / 180) *
                              0.6) +
                          ')',
                      }
                    : undefined
                }
              >
                {speciesIcon(id)}
              </span>
              <strong>{species.name}</strong>
              {populations && id in populations && (
                <>
                  <b>{populations[id as SpeciesId]}</b>
                  <meter
                    min="0"
                    max="180"
                    value={populations[id as SpeciesId]}
                    aria-label={species.name + ' population'}
                  />
                </>
              )}
            </div>
          );
        })}
      </div>
      <div className="ecosystem-stage-caption">
        <span>
          <Sun /> Sunlight powers producers
        </span>
        <span>
          <Leaf /> Food moves energy
        </span>
        <span>
          <Recycle /> Nutrients cycle
        </span>
      </div>
    </div>
  );
}

function PopulationHistory({
  history,
  focus,
}: {
  history: { season: number; populations: Populations }[];
  focus: SpeciesId;
}) {
  const maximum = Math.max(
    10,
    ...history.map((item) => item.populations[focus]),
  );
  return (
    <div className="population-history">
      <div>
        <p>{speciesById(focus)?.name} over time</p>
        <strong>{history.at(-1)?.populations[focus]} organisms</strong>
      </div>
      <div className="history-bars">
        {history.map((item) => (
          <span
            key={item.season}
            style={{
              height: `${Math.max(6, (item.populations[focus] / maximum) * 100)}%`,
            }}
            title={`Season ${item.season}: ${item.populations[focus]}`}
          />
        ))}
      </div>
    </div>
  );
}

function EnvironmentControl({
  icon,
  label,
  value,
  hint,
  slider,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
  slider: React.ReactNode;
}) {
  return (
    <div className="environment-control">
      <div>
        <span>{icon}</span>
        <div>
          <strong>{label}</strong>
          <small>{hint}</small>
        </div>
        <b>{value}</b>
      </div>
      {slider}
    </div>
  );
}
function ModelBoundary() {
  return (
    <Card className="ecosystem-boundary mt-5 border-0 py-0 ring-1 ring-white/8">
      <CardContent className="flex gap-3 p-4">
        <span>
          <Lightbulb />
        </span>
        <div>
          <strong>Simplified ecosystem model</strong>
          <p>
            Each number represents groups, with room for up to 180 per species.
            The sliders use a 100-point scale. Rain, warmth, space and food
            limit growth. Fungi recycle nutrients from an estimate of dead
            material. Energy flows through the web and fades as heat. Nutrients
            cycle. These are model seasons, not field predictions.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
function speciesIcon(id: GuidedSpeciesId) {
  return {
    grass: <Sprout />,
    wildflowers: <Flower2 />,
    rabbit: <Rabbit />,
    mouse: <Wheat />,
    fox: <PawPrint />,
    hawk: <Bird />,
    fungi: <Recycle />,
    clover: <Leaf />,
    'berry-bush': <Flower2 />,
    caterpillar: <CircleDot />,
    deer: <PawPrint />,
    squirrel: <Wheat />,
    frog: <Droplets />,
    snake: <Sparkles />,
    owl: <Bird />,
    bacteria: <CircleDot />,
    earthworm: <Recycle />,
  }[id];
}
function roleIcon(role: SpeciesRole) {
  return {
    producer: <Sun />,
    herbivore: <Leaf />,
    omnivore: <Wheat />,
    predator: <PawPrint />,
    decomposer: <Recycle />,
  }[role];
}
function friendlyRole(role: SpeciesRole) {
  return {
    producer: 'Producer',
    herbivore: 'Plant eater',
    omnivore: 'Flexible eater',
    predator: 'Predator',
    decomposer: 'Decomposer',
  }[role];
}
function firstValue(value: number | readonly number[]) {
  return Array.isArray(value) ? value[0] : value;
}

function MeadowWeather({ environment }: { environment: Environment }) {
  const { rainfall, temperature, habitat } = environment;
  const green = Math.round(44 + habitat * 0.9);
  return (
    <svg
      className="meadow-weather"
      viewBox="0 0 400 108"
      preserveAspectRatio="none"
    >
      <title>{`Rain ${rainfall}, temperature ${temperature}, habitat ${habitat}, all out of 100`}</title>
      <rect
        width="400"
        height="108"
        fill={`hsl(${220 - temperature * 1.95} 46% 25%)`}
      />
      <circle
        cx="64"
        cy="38"
        r={12 + temperature * 0.21}
        fill="#ffe39a"
        opacity={1 - rainfall / 170}
      />
      <circle
        cx="64"
        cy="38"
        r={18 + temperature * 0.24}
        fill="none"
        stroke="#ffdb8a"
        opacity=".26"
        strokeWidth="6"
      />
      {[140, 242, 337].map((x, i) => (
        <g
          key={x}
          transform={`translate(${x},${19 + (i % 2) * 13}) scale(${0.48 + rainfall / 130})`}
          opacity={0.3 + rainfall / 160}
          fill="#d3e6ff"
        >
          <rect x="-35" y="0" width="70" height="13" rx="7" />
          <circle cx="-12" r="12" />
          <circle cx="7" r="16" />
          <circle cx="21" r="9" />
        </g>
      ))}
      <path
        d="M0 74 Q110 27 213 75 T400 60V108H0Z"
        fill={`hsl(${green} 30% 33%)`}
      />
      <path
        d="M0 89 Q80 108 227 75 T400 85V108H0Z"
        fill={`hsl(${green + 8} 45% 23%)`}
      />
      {Array.from({ length: Math.ceil(habitat / 6) }, (_, i) => (
        <g
          key={i}
          transform={`translate(${12 + ((i * 73) % 380)},${90 + (i % 4) * 5}) scale(${0.52 + habitat / 260 + (i % 3) * 0.13})`}
        >
          <rect x="-2" y="-22" width="4" height="24" fill="#63403b" />
          <path
            d="M-13 -9L-6 -23H-10L0 -43L11 -23H7L14 -9Z"
            fill={i % 2 ? '#52bd83' : '#89cf77'}
          />
        </g>
      ))}
      <g
        stroke="#adebff"
        strokeLinecap="round"
        strokeWidth="1.5"
        opacity={rainfall / 115}
      >
        {Array.from({ length: Math.floor(rainfall * 0.77) }, (_, i) => (
          <path
            key={i}
            className="rain-drop"
            style={{ animationDelay: -i * 0.137 + 's' }}
            d={`M${(i * 83) % 400} ${(i * 19) % 78}l-3 8`}
          />
        ))}
      </g>
    </svg>
  );
}
