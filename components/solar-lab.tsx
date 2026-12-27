'use client';
import { LiveStage } from './live-stage';
import { Replay, ReplayGuide, useSetup } from './replay';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Atom,
  BookOpen,
  CircleDot,
  FlaskConical,
  Gauge,
  Lightbulb,
  Orbit,
  Pause,
  Play,
  RefreshCw,
  Rocket,
  Route,
  Scale,
  Sparkles,
  SunMedium,
  Target,
  Telescope,
  Trees,
  Zap,
} from 'lucide-react';

import { OrbitCanvas } from '@/components/orbit-canvas';
import {
  Predict,
  SaveExperimentButton,
} from '@/components/save-experiment-button';
import { StaticLink } from '@/components/static-link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import {
  DAYS_PER_YEAR,
  EARTH_MASS_SOLAR,
  PLANET_PRESETS,
  centerMomentumFrame,
  createSolarSystem,
  distanceBetween,
  moveBodyToOrbit,
  advanceSystem,
  orbitPreview,
  displayRadius,
  radiusFromMassAndDensity,
  surfaceGravityMS2,
  systemEnergy,
  type Body,
  type CollisionMode,
  type Vec2,
} from '@/lib/physics';

type Stage = 1 | 2 | 3;
type SetupMode = 'circular' | 'preserve';
type SavedLaunch = {
  id: string;
  planetName: string;
  mass: string;
  distance: string;
  speed: string;
  prediction: string;
};

const MISSIONS = [
  {
    stage: 1 as const,
    short: 'Orbit Lab',
    title: 'Make one planet orbit',
    icon: Orbit,
  },
  {
    stage: 2 as const,
    short: 'Gravity Lab',
    title: 'Change a solar system',
    icon: Sparkles,
  },
  {
    stage: 3 as const,
    short: 'Cosmic Lab',
    title: 'Invent the rules',
    icon: FlaskConical,
  },
];

const SPEEDS = [
  { label: 'Slow', days: 15 },
  { label: 'Cruise', days: 60 },
  { label: 'Fast', days: 180 },
];

const emptyTrails = (): Record<string, Vec2[]> => ({});

export function SolarLab() {
  return (
    <Replay lab="space">
      <SolarActivity />
    </Replay>
  );
}
function SolarActivity() {
  const restored = useSetup('orbit');
  const [stage, setStage] = useState<Stage>(restored?.stage ?? 1);
  const [selectedId, setSelectedId] = useState(restored?.selectedId ?? 'earth');
  const [runningBodies, setBodies] = useState<Body[]>(() =>
    createSolarSystem(['earth']),
  );
  const [playing, setPlaying] = useState(false);
  const [speedDays, setSpeedDays] = useState(60);
  const [massScale, setMassScale] = useState(restored?.massScale ?? 1);
  const [extremeMass, setExtremeMass] = useState(
    restored?.extremeMass ?? false,
  );
  const [distanceScale, setDistanceScale] = useState(
    restored?.distanceScale ?? 1,
  );
  const [density, setDensity] = useState(
    restored?.density ?? PLANET_PRESETS[2].density,
  );
  const [velocityScale, setVelocityScale] = useState(
    restored?.velocityScale ?? 1,
  );
  const [setupMode, setSetupMode] = useState<SetupMode>(
    restored?.setupMode ?? 'circular',
  );
  const [collisionMode, setCollisionMode] = useState<CollisionMode>(
    restored?.collisionMode ?? 'merge',
  );
  const [idea, setIdea] = useState('');
  const [showPrediction, setShowPrediction] = useState(true);
  const [showVelocity, setShowVelocity] = useState(false);
  const [showCenter, setShowCenter] = useState(false);
  const [overview, setOverview] = useState(stage > 1);
  const [trails, setTrails] = useState<Record<string, Vec2[]>>(emptyTrails);
  const [simulatedYears, setSimulatedYears] = useState(0);
  const [eventMessage, setEventMessage] = useState(
    'Ready. Make a prediction, then launch your experiment.',
  );
  const [energyBaseline, setEnergyBaseline] = useState(() =>
    systemEnergy(createSolarSystem(['earth'])),
  );
  const [lastLaunch, setLastLaunch] = useState<SavedLaunch | null>(null);
  const setup = {
    kind: 'orbit' as const,
    stage,
    selectedId,
    massScale,
    extremeMass,
    density,
    distanceScale,
    velocityScale,
    setupMode,
    collisionMode,
  };
  const simulation = useRef<Body[]>([]);
  const lastFrame = useRef<number | null>(null);
  const trailFrame = useRef(0);

  const preset =
    PLANET_PRESETS.find((planet) => planet.id === selectedId) ??
    PLANET_PRESETS[2];

  const presetMassSolar = preset.massEarth * EARTH_MASS_SOLAR;
  const extremeMassMaximum = Math.max(5, 1 / presetMassSolar);
  const experimentMassSolar = presetMassSolar * massScale;
  const massReadout = extremeMass
    ? `${format(massScale)}× · ${format(experimentMassSolar, 3)} Sun`
    : `${format(massScale)}× real`;
  const firstValue = (value: number | readonly number[]): number =>
    typeof value === 'number' ? value : value[0];
  const preview = useMemo(() => {
    let next =
      stage === 1 ? createSolarSystem([selectedId]) : createSolarSystem();
    const target = next.find((body) => body.id === selectedId);
    if (target) {
      target.mass = preset.massEarth * EARTH_MASS_SOLAR * massScale;
      target.density = density;
      target.radius = radiusFromMassAndDensity(target.mass, density);
      target.visualRadius = displayRadius(
        target.visualRadius,
        massScale,
        density / preset.density,
      );
      next = moveBodyToOrbit(
        next,
        selectedId,
        preset.distanceAU * distanceScale,
        setupMode,
        velocityScale,
      );
      next = centerMomentumFrame(next);
    }
    return next;
  }, [
    stage,
    selectedId,
    preset,
    massScale,
    density,
    distanceScale,
    setupMode,
    velocityScale,
  ]);
  const prediction = useMemo(
    () =>
      orbitPreview(
        preview,
        selectedId,
        stage === 1,
        stage === 3 ? collisionMode : 'merge',
      ),
    [preview, selectedId, stage, collisionMode],
  );
  const bodies = lastLaunch ? runningBodies : preview;
  const selectedBody = bodies.find((body) => body.id === selectedId);
  const editSetup = () => {
    setPlaying(false);
    setLastLaunch(null);
    setTrails(emptyTrails());
    setSimulatedYears(0);
    setOverview(false);
  };

  const launch = () => {
    const next = preview;
    simulation.current = next;
    setBodies(next);
    setTrails(emptyTrails());
    setSimulatedYears(0);
    setEnergyBaseline(systemEnergy(next));
    setEventMessage(
      stage === 1
        ? extremeMass
          ? `At ${format(experimentMassSolar, 3)} solar masses, ${preset.name} can pull the Sun into a clearly visible partner orbit.`
          : orbitLaunchMessage(setupMode, distanceScale, velocityScale)
        : `${preset.name}'s new starting conditions are live. Every body is now pulling on every other body.`,
    );

    setLastLaunch({
      id: `${Date.now()}-${Math.random()}`,
      planetName: preset.name,
      mass: massReadout,
      distance: `${format(distanceScale)}× real`,
      speed:
        setupMode === 'preserve'
          ? 'Original speed'
          : `${format(velocityScale)}× circular speed`,
      prediction: idea,
    });
    setPlaying(true);
  };

  const resetControls = (planetId = selectedId) => {
    setIdea('');
    const nextPreset =
      PLANET_PRESETS.find((planet) => planet.id === planetId) ??
      PLANET_PRESETS[2];
    setMassScale(1);
    setExtremeMass(false);
    setDistanceScale(1);
    setDensity(nextPreset.density);
    setVelocityScale(1);
    setSetupMode('circular');
  };

  const resetSimulation = (nextStage = stage, planetId = selectedId) => {
    const next =
      nextStage === 1 ? createSolarSystem([planetId]) : createSolarSystem();
    setBodies(next);
    setPlaying(false);
    setTrails(emptyTrails());

    setSimulatedYears(0);
    setEnergyBaseline(systemEnergy(next));
    setEventMessage(
      'Back to the real solar system. Change one thing and try again.',
    );
    setLastLaunch(null);
  };

  const chooseStage = (nextStage: Stage) => {
    setStage(nextStage);
    setOverview(nextStage > 1);
    setShowVelocity(nextStage === 3);
    setShowPrediction(true);
    setShowCenter(nextStage === 3);
    resetControls();
    resetSimulation(nextStage);
  };

  const choosePlanet = (planetId: string) => {
    setSelectedId(planetId);
    resetControls(planetId);
    resetSimulation(stage, planetId);
  };

  useEffect(() => {
    lastFrame.current = null;
    if (!playing) return;
    let frame = 0;
    const tick = (now: number) => {
      if (lastFrame.current === null) lastFrame.current = now;
      const realDelta = Math.min((now - lastFrame.current) / 1000, 0.05);
      lastFrame.current = now;
      if (playing) {
        const yearsToRun = (realDelta * speedDays) / DAYS_PER_YEAR;
        const result = advanceSystem(
          simulation.current,
          yearsToRun,
          stage === 3 ? collisionMode : 'merge',
        );
        const next = result.bodies;
        simulation.current = next;
        setBodies(next);
        const collisionText = result.events[0]?.message;
        if (collisionText) {
          setEventMessage(collisionText);
          setPlaying(false);
        }
        trailFrame.current += 1;
        if (trailFrame.current % 4 === 0) {
          setTrails((currentTrails) => {
            const updated = { ...currentTrails };
            for (const body of next)
              updated[body.id] = [
                ...(updated[body.id] ?? []),
                { ...body.position },
              ].slice(-420);
            return updated;
          });
        }
        setSimulatedYears((value) => value + result.elapsed);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [collisionMode, playing, selectedId, speedDays, stage]);

  const metrics = useMemo(
    () =>
      getMetrics(
        bodies,
        selectedId,
        lastLaunch ? energyBaseline : systemEnergy(bodies),
      ),
    [bodies, selectedId, energyBaseline, lastLaunch],
  );
  const extent = Math.max(
    ...bodies
      .filter((body) => body.id === selectedId || body.id === 'sun')
      .map((body) => Math.hypot(body.position.x, body.position.y)),
  );
  const maxDistance = Math.max(
    overview ? Math.max(33, preset.distanceAU * 2.3) : preset.distanceAU * 1.9,
    extent * 1.04,
  );

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-white/8 bg-[#090d26]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-2xl bg-[linear-gradient(145deg,#8b5cf6,#4f46e5)] shadow-[0_0_30px_rgba(124,88,255,.35)]">
              <Atom className="size-5 text-white" />
            </div>
            <div>
              <p className="text-[17px] font-extrabold tracking-tight text-white">
                Wonderlab
              </p>
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-violet-300">
                Science playground
              </p>
            </div>
          </div>
          <nav className="subject-nav" aria-label="Science labs">
            <StaticLink href="/" className="active">
              <Orbit /> Space
            </StaticLink>
            <StaticLink href="/chemistry">
              <FlaskConical /> Chemistry
            </StaticLink>
            <StaticLink href="/ecosystem">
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
            <span className="size-1.5 rounded-full bg-emerald-300" /> Real
            gravity model
          </Badge>
        </div>
      </header>
      <ReplayGuide current={setup} />

      <div className="mx-auto max-w-[1500px] px-4 pb-12 pt-5 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <Badge className="mb-2 bg-violet-400/12 text-xs uppercase tracking-[.14em] text-violet-200">
              Space lab · Forces & motion
            </Badge>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Build a solar system
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Drag a slider to preview the orbit, then launch to watch it move.
            </p>
          </div>
          <Button
            variant="outline"
            className="h-10 rounded-xl border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
            onClick={() => {
              resetControls();
              resetSimulation();
            }}
          >
            <RefreshCw /> Reset to real
          </Button>
        </div>

        <section
          className="mission-switcher mb-4"
          aria-label="Choose a learning stage"
        >
          {MISSIONS.map((mission) => {
            const Icon = mission.icon;
            return (
              <button
                key={mission.stage}
                className={`mission-tab ${stage === mission.stage ? 'active' : ''}`}
                aria-pressed={stage === mission.stage}
                onClick={() =>
                  stage !== mission.stage && chooseStage(mission.stage)
                }
              >
                <span className="mission-number">{mission.stage}</span>
                <Icon />
                <span>
                  <strong>{mission.short}</strong>
                  <small>{mission.title}</small>
                </span>
              </button>
            );
          })}
        </section>

        <section
          data-live-workspace
          className="solar-workspace grid gap-4 xl:grid-cols-[minmax(0,1fr)_370px]"
        >
          <Card className="simulation-card relative min-h-[590px] border-0 py-0 ring-1 ring-white/10">
            <div className="absolute left-4 top-4 z-20 flex rounded-xl border border-white/10 bg-[#090e29]/88 p-1 shadow-xl backdrop-blur-md">
              <Button
                size="icon"
                className="size-10 rounded-lg bg-white text-[#171334] hover:bg-slate-100"
                onClick={() => (lastLaunch ? setPlaying(!playing) : launch())}
                aria-label={playing ? 'Pause simulation' : 'Run simulation'}
              >
                {playing ? <Pause /> : <Play />}
              </Button>
              {SPEEDS.map((option) => (
                <Button
                  key={option.days}
                  aria-pressed={speedDays === option.days}
                  variant="ghost"
                  className={`h-10 rounded-lg px-2.5 text-xs ${speedDays === option.days ? 'bg-violet-400/16 text-violet-100' : 'text-slate-400 hover:bg-white/8 hover:text-white'}`}
                  onClick={() => setSpeedDays(option.days)}
                >
                  {option.label}
                </Button>
              ))}
            </div>
            <div className="absolute right-4 top-4 z-20 flex gap-1 rounded-xl border border-white/10 bg-[#090e29]/80 p-1 backdrop-blur-md">
              <Button
                variant="ghost"
                className={`h-9 rounded-lg px-2.5 text-xs ${overview ? 'bg-white/10 text-white' : 'text-slate-400'}`}
                aria-pressed={overview}
                onClick={() => setOverview(!overview)}
              >
                <Telescope /> {overview ? 'Focus' : 'Wide view'}
              </Button>
            </div>
            <div className="orbit-window absolute inset-x-0 top-16 bottom-28">
              <LiveStage lab="solar">
                <OrbitCanvas
                  description={`${preset.name} orbit ${playing ? 'running' : lastLaunch ? 'paused' : 'preview'}. ${massReadout}. ${format(metrics.distance)} astronomical units from the Sun. ${metrics.orbitLabel}.`}
                  bodies={bodies}
                  selectedId={selectedId}
                  trails={trails}
                  prediction={showPrediction ? prediction : []}
                  maxDistance={maxDistance}
                  showVelocity={showVelocity}
                  showCenter={showCenter}
                />
              </LiveStage>
            </div>
            <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#080c22] via-[#080c22]/90 to-transparent px-4 pb-4 pt-20 sm:px-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.15em] text-violet-300">
                    {playing ? 'Running' : lastLaunch ? 'Paused' : 'Preview'} ·{' '}
                    {format(metrics.distance)} AU
                  </p>
                  <p className="text-sm font-bold text-white">
                    {preset.name} · {massReadout}
                  </p>
                </div>
                <p
                  aria-live="polite"
                  className="max-w-sm text-right text-xs text-slate-300"
                >
                  {lastLaunch
                    ? eventMessage
                    : 'Sizes exaggerated. 1 AU is Earth’s usual distance from the Sun.'}
                </p>
              </div>
              <fieldset
                className="flex gap-2 overflow-x-auto pb-1"

                aria-label="Choose a planet"
              >
                {PLANET_PRESETS.map((planet) => (
                  <button
                    key={planet.id}
                    aria-pressed={selectedId === planet.id}
                    onClick={() =>
                      selectedId !== planet.id && choosePlanet(planet.id)
                    }
                    className={`planet-chip ${selectedId === planet.id ? 'active' : ''}`}
                  >
                    <span style={{ background: planet.color }} />
                    {planet.name}
                  </button>
                ))}
              </fieldset>
            </div>
          </Card>

          <aside className="space-y-4">
            <Card className="border-0 bg-[#111735] py-0 ring-1 ring-white/10">
              <div className="flex items-center justify-between border-b border-white/8 px-5 py-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.16em] text-cyan-300">
                    Change one thing
                  </p>
                  <h2 className="mt-0.5 text-xl font-extrabold text-white">
                    {preset.name} experiment
                  </h2>
                </div>
                <div
                  className="planet-preview"
                  style={{
                    background: preset.color,
                    transform: `scale(${Math.min(1.35, (selectedBody?.visualRadius ?? 8) / 10)})`,
                    boxShadow: `0 0 24px ${preset.color}88`,
                  }}
                />
              </div>
              <CardContent className="space-y-5 p-5">
                <Control
                  icon={<Scale />}
                  label="Planet mass"
                  value={massReadout}
                  hint={
                    extremeMass
                      ? 'Log scale: planet-sized to star-sized'
                      : 'More mass makes a bigger planet at the same density'
                  }
                  action={
                    <label
                      htmlFor="extreme-mass-switch"
                      className="flex cursor-pointer items-center gap-2 text-xs font-bold text-amber-300"
                    >
                      <Switch
                        id="extreme-mass-switch"
                        size="sm"
                        checked={extremeMass}
                        onCheckedChange={(checked) => {
                          editSetup();
                          setExtremeMass(checked);
                          if (!checked)
                            setMassScale((value) =>
                              Math.min(value, stage === 3 ? 20 : 5),
                            );
                        }}
                        aria-label="Enable extreme mass range"
                      />{' '}
                      Extreme
                    </label>
                  }
                >
                  {extremeMass ? (
                    <Slider
                      min={Math.log10(0.25)}
                      max={Math.log10(extremeMassMaximum)}
                      step={0.01}
                      value={[Math.log10(massScale)]}
                      onValueChange={(value) => {
                        editSetup();
                        setMassScale(10 ** firstValue(value));
                      }}
                      className="lab-slider extreme-slider"
                      aria-label="Extreme planet mass on a logarithmic scale"
                      aria-valuetext={massReadout}
                    />
                  ) : (
                    <Slider
                      min={0.25}
                      max={stage === 3 ? 20 : 5}
                      step={0.05}
                      value={[massScale]}
                      onValueChange={(value) => {
                        editSetup();
                        setMassScale(firstValue(value));
                      }}
                      className="lab-slider"
                      aria-label="Planet mass"
                      aria-valuetext={massReadout}
                    />
                  )}
                  {extremeMass && (
                    <div className="mt-2 flex justify-between text-xs font-medium text-slate-400">
                      <span>Planet</span>
                      <span>Jupiter-like</span>
                      <span>1 Sun</span>
                    </div>
                  )}
                </Control>
                <Control
                  icon={<Route />}
                  label="Starting distance"
                  value={`${format(preset.distanceAU * distanceScale)} AU`}
                  hint="Moves the planet closer or farther away"
                >
                  <Slider
                    min={0.35}
                    max={1.8}
                    step={0.01}
                    value={[distanceScale]}
                    onValueChange={(value) => {
                      editSetup();
                      setDistanceScale(firstValue(value));
                    }}
                    className="lab-slider cyan-slider"
                    aria-label="Starting orbital distance"
                    aria-valuetext={`${format(preset.distanceAU * distanceScale)} AU`}
                  />
                </Control>

                {stage === 1 && (
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-[.13em] text-slate-400">
                      When distance changes
                    </p>
                    <ChoiceRow
                      options={[
                        { value: 'circular', label: 'Keep orbit steady' },
                        { value: 'preserve', label: 'Keep same speed' },
                      ]}
                      value={setupMode}
                      onChange={(value) => {
                        editSetup();
                        setSetupMode(value as SetupMode);
                      }}
                    />
                  </div>
                )}

                {stage >= 2 && (
                  <div className="rounded-xl border border-violet-300/10 bg-violet-300/6 p-3 text-xs leading-5 text-slate-300">
                    <strong className="text-violet-200">
                      Every body is active.
                    </strong>{' '}
                    Changing {preset.name} can disturb the Sun and all eight
                    planets.
                  </div>
                )}

                {stage === 3 && (
                  <>
                    <Control
                      icon={<CircleDot />}
                      label="Density"
                      value={`${format(density)} g/cm³`}
                      hint="Radius is calculated from mass and density"
                    >
                      <Slider
                        min={0.3}
                        max={15}
                        step={0.1}
                        value={[density]}
                        onValueChange={(value) => {
                          editSetup();
                          setDensity(firstValue(value));
                        }}
                        className="lab-slider amber-slider"
                        aria-label="Planet density"
                        aria-valuetext={
                          format(density) + ' grams per cubic centimeter'
                        }
                      />
                    </Control>
                    <Control
                      icon={<Zap />}
                      label="Sideways speed"
                      value={`${format(velocityScale)}× circular`}
                      hint="Too slow may fall; too fast may escape"
                    >
                      <Slider
                        min={0.2}
                        max={1.8}
                        step={0.01}
                        value={[velocityScale]}
                        onValueChange={(value) => {
                          editSetup();
                          setVelocityScale(firstValue(value));
                        }}
                        className="lab-slider rose-slider"
                        aria-label="Sideways speed"
                        aria-valuetext={
                          format(velocityScale) + ' times circular speed'
                        }
                      />
                    </Control>
                    <div>
                      <p className="mb-2 text-xs font-bold uppercase tracking-[.13em] text-slate-400">
                        If worlds touch
                      </p>
                      <ChoiceRow
                        options={[
                          { value: 'merge', label: 'Merge' },
                          { value: 'bounce', label: 'Toy bounce' },
                          { value: 'none', label: 'Pass through' },
                        ]}
                        value={collisionMode}
                        onChange={(value) => {
                          editSetup();
                          setCollisionMode(value as CollisionMode);
                        }}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <Toggle
                        label="Show path forecast"
                        active={showPrediction}
                        onClick={() => setShowPrediction(!showPrediction)}
                      />
                      <Toggle
                        label="Speed arrows"
                        active={showVelocity}
                        onClick={() => setShowVelocity(!showVelocity)}
                      />
                      <Toggle
                        label="Balance point"
                        active={showCenter}
                        onClick={() => setShowCenter(!showCenter)}
                      />
                    </div>
                  </>
                )}

                <Predict
                  value={idea}
                  onChange={setIdea}
                  prompt={
                    lastLaunch
                      ? 'For your next launch, what will change?'
                      : 'What path will your planet take?'
                  }
                />
                <Button
                  className="h-11 w-full rounded-xl bg-[linear-gradient(135deg,#8068ed,#6655d8)] font-bold text-white shadow-[0_8px_25px_rgba(105,81,218,.28)] hover:brightness-110"
                  onClick={launch}
                >
                  <Rocket /> {lastLaunch ? 'Restart orbit' : 'Launch orbit'}
                </Button>
                <SaveExperimentButton
                  disabled={!lastLaunch || simulatedYears <= 0}
                  saveKey={lastLaunch?.id}
                  className="h-11 w-full rounded-xl border-white/10 bg-white/5 text-slate-200"
                  experiment={{
                    lab: 'space',
                    setup,
                    title: `${lastLaunch?.planetName ?? preset.name} orbit experiment`,
                    question: `How do these starting conditions change ${lastLaunch?.planetName ?? preset.name}'s motion?`,
                    prediction: lastLaunch?.prediction ?? '',
                    result: `${metrics.orbitLabel}. ${metrics.orbitDetail}`,
                    details: {
                      Stage: String(stage),
                      Density: density + ' g/cm³',
                      Collisions: stage === 3 ? collisionMode : 'merge',
                      'Planet mass': lastLaunch?.mass ?? massReadout,
                      'Orbital distance':
                        lastLaunch?.distance ??
                        `${format(distanceScale)}× real`,
                      'Starting speed':
                        lastLaunch?.speed ??
                        `${format(velocityScale)}× circular speed`,
                      'Year estimate': metrics.period
                        ? format(metrics.period) + ' years'
                        : 'No estimate',
                      'Current distance': format(metrics.distance) + ' AU',
                      'Current speed': format(metrics.speed) + ' AU/year',
                      'Model time': `${format(simulatedYears)} years`,
                    },
                  }}
                />
              </CardContent>
            </Card>
          </aside>
        </section>

        <section className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            icon={<Orbit />}
            eyebrow="Orbit now"
            value={metrics.orbitLabel}
            detail={
              metrics.distance
                ? metrics.orbitDetail +
                  ' · ' +
                  format(metrics.speed) +
                  ' AU/year relative to Sun'
                : metrics.orbitDetail
            }
          />
          <MetricCard
            icon={<Activity />}
            eyebrow="Year estimate"
            value={
              metrics.period
                ? `${format(metrics.period)} ${format(metrics.period) === '1' ? 'year' : 'years'}`
                : '—'
            }
            detail={`${format(simulatedYears * DAYS_PER_YEAR)} model days elapsed`}
          />
          <MetricCard
            icon={<Gauge />}
            eyebrow="On the planet"
            value={
              selectedBody
                ? `${format(surfaceGravityMS2(selectedBody))} m/s²`
                : '—'
            }
            detail="Surface gravity uses real radius, not screen size"
          />
          <MetricCard
            icon={<Target />}
            eyebrow="Model check"
            value={
              bodies.length < preview.length
                ? 'Bodies merged'
                : `${format(metrics.energyDrift * 100, 3)}% drift`
            }
            detail={
              bodies.length < preview.length
                ? 'Merging changes orbital energy'
                : metrics.energyDrift < 0.001
                  ? 'Energy is staying consistent'
                  : 'Try a slower simulation speed'
            }
          />
        </section>

        <details className="mt-4 rounded-2xl bg-indigo-950/60 p-5 text-sm leading-6 text-slate-200">
          <summary className="cursor-pointer font-bold text-cyan-200">
            Gravity detective · Can you stretch a year?
          </summary>
          <p className="mt-3">
            In Orbit Lab, choose Earth and Keep orbit steady. Try 1 AU, then 1.8
            AU. A bigger orbit takes longer. Compare the year estimates.
          </p>
          <p className="mt-2">
            Now choose Keep same speed and try 0.7 AU. Watch the planet speed up
            near the Sun. In a bound two-body orbit, the planet traces an
            ellipse relative to the Sun, sweeping equal areas in equal times.
            Its period squared grows with the cube of the ellipse’s half-length
            for fixed masses.
          </p>
          <p className="mt-2">
            Gravity pulls both ways with equal force. Double the distance and
            that force falls to a quarter. Other planets add their own pulls, so
            year estimates in a crowded system are approximate. Close encounters
            can slow model time.
          </p>
        </details>
        <Card className="mt-4 border-0 bg-[linear-gradient(135deg,rgba(84,57,16,.32),#111735_52%)] py-0 ring-1 ring-amber-300/15">
          <CardContent className="flex gap-3 p-4">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-300 text-amber-950">
              <Lightbulb className="size-5" />
            </div>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[.15em] text-amber-300">
                Scientist note
              </p>
              <p className="mt-1 text-sm leading-6 text-slate-200">
                {stageNote(stage, setupMode, extremeMass)}{' '}
                <span className="text-slate-400">
                  This is a flat Newtonian model. Planet sizes are exaggerated
                  and the view is tilted. The dashed line previews part or all
                  of the path.
                </span>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

function Control({
  icon,
  label,
  value,
  hint,
  action,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-lg bg-violet-400/12 text-violet-300 [&_svg]:size-3.5">
            {icon}
          </span>
          <div>
            <p className="text-sm font-bold text-slate-100">{label}</p>
            <p className="text-xs text-slate-400">{hint}</p>
          </div>
        </div>
        <output className="shrink-0 rounded-lg bg-white/7 px-2 py-1 font-mono text-xs font-bold text-violet-100">
          {value}
        </output>
      </div>
      {action && <div className="mb-3 flex justify-end">{action}</div>}
      {!action && <div className="mb-3" />}
      {children}
    </div>
  );
}

function ChoiceRow({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex rounded-xl bg-[#0a102b] p-1">
      {options.map((option) => (
        <button
          key={option.value}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`min-h-9 flex-1 rounded-lg px-2 text-xs font-bold transition ${value === option.value ? 'bg-violet-500/22 text-violet-100 ring-1 ring-violet-400/30' : 'text-slate-400 hover:text-slate-200'}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`min-h-12 rounded-xl border px-2 text-xs font-bold leading-3 transition ${active ? 'border-cyan-300/30 bg-cyan-300/10 text-cyan-100' : 'border-white/7 bg-white/3 text-slate-400'}`}
    >
      {label}
    </button>
  );
}

function MetricCard({
  icon,
  eyebrow,
  value,
  detail,
}: {
  icon: React.ReactNode;
  eyebrow: string;
  value: string;
  detail: string;
}) {
  return (
    <Card className="border-0 bg-[#101630] py-0 ring-1 ring-white/8">
      <CardContent className="flex items-start gap-3 p-4">
        <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-violet-400/10 text-violet-300 [&_svg]:size-4">
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-extrabold uppercase tracking-[.14em] text-slate-400">
            {eyebrow}
          </p>
          <p className="mt-0.5 truncate text-sm font-bold text-white">
            {value}
          </p>
          <p className="mt-1 text-xs leading-4 text-slate-400">{detail}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function getMetrics(bodies: Body[], selectedId: string, baseline: number) {
  const body = bodies.find((candidate) => candidate.id === selectedId);
  const sun = bodies.find((candidate) => candidate.id === 'sun');
  if (!body || !sun)
    return {
      distance: 0,
      speed: 0,
      period: 0,
      orbitLabel: 'Collision',
      orbitDetail: 'The selected body changed identity',
      energyDrift: 0,
    };
  const distance = distanceBetween(body.position, sun.position);
  const relativeVelocity = {
    x: body.velocity.x - sun.velocity.x,
    y: body.velocity.y - sun.velocity.y,
  };
  const speedSquared = relativeVelocity.x ** 2 + relativeVelocity.y ** 2;
  const mu = 4 * Math.PI * Math.PI * (sun.mass + body.mass);
  const specificEnergy = speedSquared / 2 - mu / distance;
  const angularMomentum =
    (body.position.x - sun.position.x) * relativeVelocity.y -
    (body.position.y - sun.position.y) * relativeVelocity.x;
  const eccentricity = Math.sqrt(
    Math.max(0, 1 + (2 * specificEnergy * angularMomentum ** 2) / mu ** 2),
  );
  const escaped = specificEnergy >= 0;
  const period = escaped
    ? 0
    : 2 * Math.PI * Math.sqrt(Math.pow(-mu / (2 * specificEnergy), 3) / mu);
  const energyDrift = Math.abs(
    (systemEnergy(bodies) - baseline) / Math.max(Math.abs(baseline), 1e-14),
  );
  return {
    distance,
    speed: Math.sqrt(speedSquared),
    period,
    orbitLabel: escaped
      ? 'Escaping'
      : eccentricity < 0.08
        ? 'Nearly circular'
        : eccentricity < 0.65
          ? 'Stretched ellipse'
          : 'Very stretched orbit',
    orbitDetail: escaped
      ? 'Moving too fast for the Sun to hold'
      : `Shape score e = ${format(eccentricity, 2)}`,
    energyDrift,
  };
}

function orbitLaunchMessage(
  mode: SetupMode,
  distanceScale: number,
  velocityScale: number,
) {
  if (velocityScale > 1.42)
    return 'Prediction: this world may escape. Run it and watch the dashed path.';
  if (velocityScale < 0.72)
    return 'Prediction: this world may fall inward. Its sideways speed may be too low.';
  if (mode === 'circular')
    return `The model gave the planet the circular-orbit speed for ${format(distanceScale)}× its real distance.`;
  return 'The planet moved, but kept its old speed. Watch for a stretched orbit.';
}

function stageNote(stage: Stage, mode: SetupMode, extremeMass: boolean) {
  if (extremeMass)
    return 'In the ordinary range, planet mass barely changes its own orbit. Near one solar mass, the two bodies behave more like a binary-star system and orbit their shared balance point.';
  if (stage === 1)
    return mode === 'circular'
      ? 'A steady orbit balances inward gravity with sideways motion.'
      : 'Keeping the same speed after moving a planet usually creates an ellipse—or an escape.';
  if (stage === 2)
    return 'This is an n-body model: the Sun and every planet pull on one another at every physics step.';
  return 'Predicted paths clone the current system and run the same gravity equations into the future. Collisions conserve momentum when worlds merge.';
}

function format(value: number, digits = 2) {
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(value) >= 100) return value.toFixed(0);
  if (Math.abs(value) >= 10) return value.toFixed(1);
  return value
    .toFixed(digits)
    .replace(/\.0+$/, '')
    .replace(/(\.\d*[1-9])0+$/, '$1');
}
