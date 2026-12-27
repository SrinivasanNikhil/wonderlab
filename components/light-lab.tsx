'use client';
import { LiveStage } from './live-stage';
import { Replay, ReplayGuide, useSetup, useOriginal } from './replay';

import {
  useId,
  cloneElement,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Atom,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Glasses,
  Lightbulb,
  Maximize2,
  Minimize2,
  Move,
  Orbit,
  Play,
  Rainbow,
  RotateCcw,
  Ruler,
  ShieldCheck,
  Sparkles,
  SunMedium,
  Target,
  Trees,
  Triangle,
  Waves,
} from 'lucide-react';

import {
  Predict,
  SaveExperimentButton,
} from '@/components/save-experiment-button';
import { StaticLink } from '@/components/static-link';
import {
  LensIcon,
  LightSourceIcon,
  MaterialSampleIcon,
  MirrorIcon,
  PrismIcon,
  ScreenTargetIcon,
} from '@/components/optics-art';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  guidedPrism,
  shadowGeometry,
  SHADOW_START,
  describeMaterial,
  directionBetween,
  mirrorEndpoints,
  mirrorNormal,
  prismSpread,
  reflect,
  traceLightScene,
  traceReflections,
  type LightSceneObject,
  type LightColor,
  type LightObstacle,
  type Mirror,
  type Point,
} from '@/lib/light';

import styles from './light-lab.module.css';

type Mode = 'starter' | 'expanded' | 'mix';
type MissionId =
  | 'target'
  | 'obstacle'
  | 'shadow'
  | 'materials'
  | 'rainbow'
  | 'vision'
  | 'periscope';
type Optic = 'mirror' | 'prism' | 'lens' | 'material';
type MaterialId = 'clear-glass' | 'frosted-glass' | 'cardboard';
type WorkshopObject = {
  id: string;
  optic: Optic;
  position: Point;
  angle: number;
  scale: number;
  material: MaterialId;
};
const WORKSHOP_SOURCE: Point = { x: 82, y: 205 };

const MISSIONS: {
  id: MissionId;
  title: string;
  short: string;
  prompt: string;
  predictions: string[];
  answer: number;
  term: string;
  explanation: string;
}[] = [
  {
    id: 'target',
    title: 'Hit the target',
    short: 'One mirror',
    prompt: 'Turn the mirror so the beam reaches the glowing target.',
    predictions: ['Bounce upward', 'Bounce downward', 'Return to the source'],
    answer: 0,
    term: 'Reflection',
    explanation:
      'Light leaves a flat mirror at the same angle that it arrives. Scientists call this reflection.',
  },
  {
    id: 'obstacle',
    title: 'Around the obstacle',
    short: 'Two mirrors',
    prompt: 'Guide the beam around the wall with two reflections.',
    predictions: ['Mirror 1 first', 'Mirror 2 first', 'The wall first'],
    answer: 0,
    term: 'Light path',
    explanation:
      'Each mirror changes the beam’s direction. Two careful reflections can carry light around an obstacle.',
  },
  {
    id: 'shadow',
    title: 'Shadow maker',
    short: 'Move the blocker',
    prompt: 'Slide the toy. Compare its shadow with the starting marks.',
    predictions: ['Shadow gets bigger', 'Shadow gets smaller', 'No change'],
    answer: 0,
    term: 'Opaque',
    explanation:
      'An opaque object blocks spreading light. Nearer the source, it blocks a wider part of the beam and makes a larger shadow.',
  },
  {
    id: 'materials',
    title: 'Light detectives',
    short: 'Test materials',
    prompt: 'Place a material in the beam and predict how much light passes.',
    predictions: [
      'Most passes clearly',
      'Some passes and scatters',
      'It is blocked',
    ],
    answer: 0,
    term: 'Transmit or block',
    explanation:
      'Transparent materials pass most light, translucent materials scatter some, and opaque materials block it.',
  },
  {
    id: 'rainbow',
    title: 'Make a rainbow',
    short: 'Use a prism',
    prompt:
      'Shine white light through a prism and watch what reaches the screen.',
    predictions: ['Stay one color', 'Split into colors', 'Stop in the prism'],
    answer: 1,
    term: 'Spectrum',
    explanation:
      'White light contains many colors. Glass bends different colors by slightly different amounts, spreading them into a spectrum.',
  },
  {
    id: 'vision',
    title: 'How do we see?',
    short: 'Lamp, toy, eye',
    prompt: 'Choose the path that lets an eye see the toy.',
    predictions: ['Lamp → toy → eye', 'Eye → toy → lamp', 'Toy → lamp → eye'],
    answer: 0,
    term: 'Vision',
    explanation:
      'We see when light reaches an object, reflects from it, and then enters our eyes. Eyes do not send out seeing beams.',
  },
  {
    id: 'periscope',
    title: 'Build a periscope',
    short: 'Capstone',
    prompt: 'Turn two mirrors to carry light over the wall and into the eye.',
    predictions: ['Two reflections', 'One reflection', 'No light is needed'],
    answer: 0,
    term: 'Periscope',
    explanation:
      'A periscope uses two mirrors. Each reflection changes direction while carrying light from the object to your eye.',
  },
];

const MATERIALS: { id: MaterialId; label: string }[] = [
  { id: 'clear-glass', label: 'Clear glass' },
  { id: 'frosted-glass', label: 'Frosted glass' },
  { id: 'cardboard', label: 'Cardboard' },
];

function startingMirrorAngles(mission: MissionId): [number, number] {
  if (mission === 'target') return [150, 44];
  if (mission === 'obstacle') return [140, 14];
  if (mission === 'periscope') return [145, 170];
  return [150, 44];
}

export function LightLab() {
  return (
    <Replay lab="light">
      <Activity />
    </Replay>
  );
}
function Activity() {
  const restored = useSetup('guided');
  const kind = useOriginal()?.setup.kind;
  const [mode, setMode] = useState<Mode>(
    kind === 'mix' ? 'mix' : kind === 'optics' ? 'expanded' : 'starter',
  );
  const [missionIndex, setMissionIndex] = useState(restored?.missionIndex ?? 0);
  const [prediction, setPrediction] = useState<number | null>(null);
  const [hasRun, setHasRun] = useState(false);
  const [mirrorAngles, setMirrorAngles] = useState<[number, number]>(
    restored?.mirrorAngles ?? [150, 44],
  );
  const [shadowPosition, setShadowPosition] = useState(
    restored?.shadowPosition ?? SHADOW_START,
  );
  const [material, setMaterial] = useState<MaterialId>(
    restored?.material ?? 'clear-glass',
  );
  const [starterColor, setStarterColor] = useState<LightColor>(
    restored?.starterColor ?? 'white',
  );
  const [prismAngle, setPrismAngle] = useState(restored?.prismAngle ?? 0);
  const [prismPosition, setPrismPosition] = useState<Point>(
    restored?.prismPosition ?? { x: 500, y: 210 },
  );
  const [showLabels, setShowLabels] = useState(true);
  const [wide, setWide] = useState(true);
  const [showPaths, setShowPaths] = useState(true);
  const mission = MISSIONS[missionIndex];

  const resetMission = (nextIndex = missionIndex) => {
    setMissionIndex(nextIndex);
    setShowPaths(true);
    setPrediction(null);
    setHasRun(false);
    setMirrorAngles(startingMirrorAngles(MISSIONS[nextIndex].id));
    setShadowPosition(SHADOW_START);
    setMaterial('clear-glass');
    setStarterColor('white');
    setPrismAngle(0);
    setPrismPosition({ x: 500, y: 210 });
  };

  const observation = getStarterResult({
    mission: mission.id,
    prediction,
    mirrorAngles,
    shadowPosition,
    material,
    starterColor,
    prismAngle,
    prismPosition,
  });
  const mirrorTask = ['target', 'obstacle', 'periscope'].includes(mission.id);
  const result =
    mirrorTask && prediction !== null
      ? {
          ...observation,
          message:
            observation.message +
            ' ' +
            (prediction === mission.answer
              ? 'Your prediction fits the goal.'
              : 'For this goal, look for the path called “' +
                mission.predictions[mission.answer] +
                '”.'),
        }
      : observation;

  return (
    <main className={styles.page}>
      <LightHeader />
      <div className={styles.shell}>
        <section className={styles.hero}>
          <div>
            <Badge className={styles.heroBadge}>
              Physical science · Light & vision
            </Badge>
            <h1>Guide the light</h1>
            <p>
              Turn mirrors, test materials, bend beams and split white light
              into a rainbow.
            </p>
          </div>
          <div className={styles.heroMark} aria-hidden="true">
            <SunMedium />
            <span />
            <Triangle />
            <Rainbow />
          </div>
        </section>

        <div className={styles.modeSwitcher} aria-label="Choose a light lab">
          <button
            className={mode === 'starter' ? styles.active : ''}
            aria-pressed={mode === 'starter'}
            onClick={() => setMode('starter')}
          >
            <span>A</span>
            <div>
              <strong>Guided Light Missions</strong>
              <small>Move, predict and test</small>
            </div>
            <Badge>Starter</Badge>
          </button>
          <button
            className={mode === 'expanded' ? styles.activeExpanded : ''}
            aria-pressed={mode === 'expanded'}
            onClick={() => setMode('expanded')}
          >
            <span>B</span>
            <div>
              <strong>Optics Workshop</strong>
              <small>Build your own light path</small>
            </div>
            <Badge>Expanded</Badge>
          </button>
          <button
            aria-pressed={mode === 'mix'}
            className={mode === 'mix' ? styles.active : ''}
            onClick={() => setMode('mix')}
          >
            <span>C</span>
            <div>
              <strong>Color Catcher</strong>
              <small>Mix beams to match a target</small>
            </div>
            <Badge>Play</Badge>
          </button>
        </div>

        {mode === 'mix' ? (
          <ColorCatcher />
        ) : mode === 'starter' ? (
          <section aria-label="Guided light missions">
            <ReplayGuide
              current={{
                kind: 'guided',
                missionIndex,
                mirrorAngles,
                shadowPosition,
                material,
                starterColor,
                prismAngle,
                prismPosition,
              }}
            />
            <div className={styles.missionRail}>
              {MISSIONS.map((item, index) => (
                <button
                  key={item.id}
                  className={
                    index === missionIndex ? styles.currentMission : ''
                  }
                  aria-pressed={index === missionIndex}
                  onClick={() => index !== missionIndex && resetMission(index)}
                >
                  <span>{index + 1}</span>
                  <strong>{item.title}</strong>
                  <small>{item.short}</small>
                </button>
              ))}
            </div>

            <div
              data-live-workspace
              className={styles.workbench}
              data-wide={wide}
            >
              <Card className={styles.stageCard}>
                <CardContent>
                  <div className={styles.stageHeading}>
                    <div>
                      <Badge>
                        Mission {missionIndex + 1} of {MISSIONS.length}
                      </Badge>
                      <h2>{mission.title}</h2>
                      <p>{mission.prompt}</p>
                    </div>
                    <div className={styles.stageToggles}>
                      <button
                        aria-pressed={wide}
                        onClick={() => setWide(!wide)}
                      >
                        {wide ? <Minimize2 /> : <Maximize2 />}
                        {wide ? 'Fit stage' : 'Expand stage'}
                      </button>
                      <button
                        aria-pressed={showPaths}
                        onClick={() => setShowPaths((value) => !value)}
                      >
                        <Waves /> Paths {showPaths ? 'on' : 'off'}
                      </button>
                      <button
                        aria-pressed={showLabels}
                        onClick={() => setShowLabels((value) => !value)}
                      >
                        <Glasses /> Labels {showLabels ? 'on' : 'off'}
                      </button>
                    </div>
                  </div>
                  {wide && (
                    <p className={styles.panHint}>
                      Swipe the background sideways to explore the whole stage.
                    </p>
                  )}{' '}
                  <StarterStage
                    mission={mission.id}
                    mirrorAngles={mirrorAngles}
                    setMirrorAngles={setMirrorAngles}
                    shadowPosition={shadowPosition}
                    setShadowPosition={setShadowPosition}
                    material={material}
                    setMaterial={setMaterial}
                    lightColor={starterColor}
                    prismAngle={prismAngle}
                    setPrismAngle={setPrismAngle}
                    prismPosition={prismPosition}
                    setPrismPosition={setPrismPosition}
                    beamOn={showPaths}
                    showLabels={showLabels}
                    success={result.success}
                  />
                  {mirrorTask &&
                    mirrorAngles
                      .slice(0, mission.id === 'target' ? 1 : 2)
                      .map((angle, i) => (
                        <FineControl
                          key={i}
                          label={'Mirror ' + (i + 1)}
                          unit="°"
                          min={0}
                          max={179}
                          value={angle}
                          onChange={(v) => {
                            const next: [number, number] = [...mirrorAngles];
                            next[i] = v;
                            setMirrorAngles(next);
                          }}
                        />
                      ))}
                  {mission.id === 'shadow' && (
                    <FineControl
                      label="Toy position"
                      min={20}
                      max={80}
                      value={shadowPosition}
                      onChange={setShadowPosition}
                    />
                  )}
                  {mission.id === 'rainbow' && (
                    <FineControl
                      label="Prism angle"
                      unit="°"
                      min={0}
                      max={359}
                      value={prismAngle}
                      onChange={setPrismAngle}
                    />
                  )}
                  {mission.id === 'rainbow' && (
                    <MovePad
                      name="prism"
                      guided
                      position={prismPosition}
                      onMove={setPrismPosition}
                    />
                  )}
                  <StarterControls
                    mission={mission.id}
                    material={material}
                    setMaterial={setMaterial}
                    lightColor={starterColor}
                    setLightColor={setStarterColor}
                  />
                </CardContent>
              </Card>

              <aside className={styles.sideColumn}>
                <Card className={styles.predictionCard}>
                  <CardContent>
                    <span className={styles.eyebrow}>
                      {hasRun
                        ? 'Change the setup to test your idea'
                        : prediction === null
                          ? 'Pick your prediction'
                          : 'Check your idea'}
                    </span>
                    <h3>What will the light do?</h3>
                    <div className={styles.predictions}>
                      {mission.predictions.map((choice, index) => (
                        <button
                          key={choice}
                          aria-pressed={prediction === index}
                          onClick={() => {
                            if (prediction === index) return;
                            setPrediction(index);
                            setHasRun(false);
                          }}
                        >
                          <span>{String.fromCharCode(65 + index)}</span>
                          {choice}
                        </button>
                      ))}
                    </div>
                    <Button
                      className={styles.shineButton}
                      disabled={prediction === null || (hasRun && showPaths)}
                      onClick={() => {
                        setShowPaths(true);
                        setHasRun(true);
                      }}
                    >
                      <Play />{' '}
                      {hasRun && showPaths
                        ? 'Live results below'
                        : 'Check prediction'}
                    </Button>
                    <Button variant="outline" onClick={() => resetMission()}>
                      <RotateCcw /> Reset mission
                    </Button>
                  </CardContent>
                </Card>

                <Card
                  className={`${styles.resultCard} ${hasRun ? (result.success ? styles.success : styles.tryAgain) : ''}`}
                >
                  <CardContent aria-live="polite">
                    {!hasRun ? (
                      <>
                        <Sparkles />
                        <h3>Ready to discover</h3>
                        <p>
                          Move the objects to explore live rays. Hide paths to
                          predict first.
                        </p>
                      </>
                    ) : (
                      <>
                        {result.success ? <CheckCircle2 /> : <Target />}
                        <span className={styles.term}>
                          {result.success ? mission.term : 'Keep experimenting'}
                        </span>
                        <h3>{result.title}</h3>
                        <p>{result.message}</p>
                        {result.success && (
                          <details>
                            <summary>Tell me more</summary>
                            <p>{mission.explanation}</p>
                          </details>
                        )}
                      </>
                    )}
                  </CardContent>
                </Card>

                <SaveExperimentButton
                  disabled={!hasRun}
                  saveKey={`${mission.id}-${prediction}-${mirrorAngles.join('-')}-${shadowPosition}-${material}-${starterColor}-${prismAngle}-${Math.round(prismPosition.x)}-${Math.round(prismPosition.y)}-${hasRun}`}
                  experiment={{
                    lab: 'light',
                    setup: {
                      kind: 'guided',
                      missionIndex,
                      mirrorAngles,
                      shadowPosition,
                      material,
                      starterColor,
                      prismAngle,
                      prismPosition,
                    },
                    title: mission.title,
                    question: mission.prompt,
                    prediction:
                      prediction === null
                        ? ''
                        : mission.predictions[prediction],
                    result: result.message,
                    details: {
                      Mission: `${missionIndex + 1} of ${MISSIONS.length}`,
                      'Light source':
                        starterColor === 'white'
                          ? 'White light'
                          : `${starterColor} light`,
                      ...(mission.id === 'shadow'
                        ? {
                            'Toy position': String(shadowPosition),
                            'Shadow height':
                              Math.round(
                                shadowGeometry(shadowPosition).ratio * 100,
                              ) + '% of start',
                          }
                        : {}),
                      ...(mirrorTask
                        ? {
                            'Mirror angles': mirrorAngles
                              .slice(0, mission.id === 'target' ? 1 : 2)
                              .map((n) => n + '°')
                              .join(', '),
                          }
                        : {}),
                      ...(mission.id === 'rainbow'
                        ? {
                            'Prism pose': `${prismAngle}° at ${Math.round(prismPosition.x)}, ${Math.round(prismPosition.y)}`,
                          }
                        : {}),
                      ...(mission.id === 'materials'
                        ? {
                            Material:
                              MATERIALS.find((item) => item.id === material)
                                ?.label ?? material,
                          }
                        : {}),
                      Outcome: result.success
                        ? 'Mission complete'
                        : 'Still experimenting',
                    },
                  }}
                  className={styles.saveButton}
                />
              </aside>
            </div>
          </section>
        ) : (
          <OpticsWorkshop
            showLabels={showLabels}
            setShowLabels={setShowLabels}
          />
        )}

        <section className={styles.modelBoundary}>
          <span>
            <Ruler />
          </span>
          <div>
            <strong>A useful model, not every detail</strong>
            <p>
              Wonderlab draws light as rays so its path is easy to follow. Real
              light behaves as both waves and particles, and real materials can
              also absorb and scatter light.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

function LightHeader() {
  return (
    <header className={styles.header}>
      <div>
        <StaticLink href="/" className={styles.brand}>
          <span>
            <Atom />
          </span>
          <div>
            <strong>Wonderlab</strong>
            <small>Science playground</small>
          </div>
        </StaticLink>
        <nav className="subject-nav" aria-label="Science labs">
          <StaticLink href="/">
            <Orbit /> Space
          </StaticLink>
          <StaticLink href="/chemistry">
            <FlaskConical /> Chemistry
          </StaticLink>
          <StaticLink href="/ecosystem">
            <Trees /> Ecosystems
          </StaticLink>
          <StaticLink href="/light" className="active">
            <SunMedium /> Light
          </StaticLink>
          <StaticLink href="/notebook">
            <BookOpen /> Notebook
          </StaticLink>
        </nav>
        <Badge className={styles.ageBadge}>Ages 8–13</Badge>
      </div>
    </header>
  );
}

// Screen markers keep their size as the scene grows. Ray geometry and hit areas
// remain in the simulation's original 760-unit coordinate system.
function LightStage({
  children,
}: {
  children: React.ReactElement<{ id?: string }>;
}) {
  const sceneId = useId();
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = frame.current;
    const svg = el?.querySelector('svg');
    if (!el || !svg) return;
    const resize = () => {
      const width = svg.getBoundingClientRect().width;
      if (!width) return;
      const pixels =
        window.innerWidth <= 700 ? 16 : window.innerWidth <= 1024 ? 23 : 28;
      el.style.setProperty(
        '--marker-scale',
        String((pixels * 760) / (38 * width)),
      );
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(svg);
    window.addEventListener('resize', resize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);
  return (
    <LiveStage
      lab="light"
      compact={
        <div className={styles.stage}>
          <svg viewBox="0 0 760 400">
            <use href={'#' + sceneId} width="760" height="400" />
          </svg>
        </div>
      }
    >
      <div ref={frame} className={styles.stage}>
        {cloneElement(children, { id: sceneId })}
      </div>
    </LiveStage>
  );
}

function adjustStageValue(
  event: React.KeyboardEvent<SVGGElement>,
  value: number,
  min: number,
  max: number,
  largeStep: number,
  change: (v: number) => void,
) {
  const step = event.shiftKey ? largeStep : 2;
  let next: number;
  switch (event.key) {
    case 'Home':
      next = min;
      break;
    case 'End':
      next = max;
      break;
    case 'ArrowDown':
    case 'ArrowLeft':
    case '[':
      next = value - step;
      break;
    case 'ArrowUp':
    case 'ArrowRight':
    case ']':
      next = value + step;
      break;
    default:
      return;
  }
  event.preventDefault();
  change(Math.max(min, Math.min(max, next)));
}
function MovePad({
  name,
  position,
  onMove,
  guided = false,
}: {
  name: string;
  position: Point;
  onMove: (position: Point) => void;
  guided?: boolean;
}) {
  const [left, right, top, bottom] = guided
    ? [205, 610, 105, 295]
    : [155, 690, 75, 285];
  const directions = [
    { label: 'left', icon: '←', dx: -10, dy: 0 },
    { label: 'up', icon: '↑', dx: 0, dy: -10 },
    { label: 'down', icon: '↓', dx: 0, dy: 10 },
    { label: 'right', icon: '→', dx: 10, dy: 0 },
  ];
  return (
    <fieldset className={styles.movePad}>
      <legend>Move {name}</legend>
      {directions.map(({ label, icon, dx, dy }) => {
        const x = Math.max(left, Math.min(right, position.x + dx));
        const y = Math.max(top, Math.min(bottom, position.y + dy));
        return (
          <button
            type="button"
            key={label}
            aria-label={'Move ' + name + ' ' + label}
            disabled={x === position.x && y === position.y}
            onClick={() => onMove({ x, y })}
          >
            {icon}
          </button>
        );
      })}
      <output className="sr-only">
        {name} position,{' '}
        {Math.round(((position.x - left) * 100) / (right - left))} percent
        across, {Math.round(((position.y - top) * 100) / (bottom - top))}{' '}
        percent down
      </output>
    </fieldset>
  );
}
function FineControl({
  label,
  value,
  min,
  max,
  unit = '',
  onChange,
  onStart,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  onChange: (value: number) => void;
  onStart?: () => void;
}) {
  return (
    <label className={styles.fineControl}>
      <span>
        {label}{' '}
        <b>
          {Math.round(value)}
          {unit}
        </b>
      </span>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={
          Math.round(value) +
          (unit === '°' ? ' degrees' : unit === '%' ? ' percent' : '')
        }
        min={min}
        max={max}
        value={Math.round(value)}
        onPointerDown={onStart}
        onKeyDown={onStart}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
      />
    </label>
  );
}

function StarterControls({
  mission,
  material,
  setMaterial,
  lightColor,
  setLightColor,
}: {
  mission: MissionId;
  material: MaterialId;
  setMaterial: (value: MaterialId) => void;
  lightColor: LightColor;
  setLightColor: (value: LightColor) => void;
}) {
  if (
    mission === 'target' ||
    mission === 'obstacle' ||
    mission === 'periscope'
  ) {
    return (
      <div className={styles.tipStrip}>
        <Move /> Drag a cyan handle or use the sliders to fine-tune each mirror.
      </div>
    );
  }
  if (mission === 'shadow') {
    return (
      <div className={styles.tipStrip}>
        <Move /> Move the pink toy closer to the lamp. The dashed marks show the
        original shadow.
      </div>
    );
  }
  if (mission === 'materials') {
    return (
      <div className={styles.choiceStrip}>
        {MATERIALS.map((item) => (
          <button
            key={item.id}
            aria-pressed={material === item.id}
            onClick={() => setMaterial(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
    );
  }
  if (mission === 'rainbow') {
    return (
      <div className={styles.choiceStrip}>
        {(['white', 'red', 'green', 'blue'] as LightColor[]).map((color) => (
          <button
            key={color}
            aria-pressed={lightColor === color}
            onClick={() => setLightColor(color)}
          >
            {color === 'white' ? 'White light' : `${color} laser`}
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className={styles.tipStrip}>
      <Lightbulb /> Use the picture and your prediction to trace the path light
      must take.
    </div>
  );
}

function svgPointerPoint(event: React.PointerEvent<SVGElement>): Point {
  const svg = event.currentTarget.ownerSVGElement ?? event.currentTarget;
  const matrix = (svg as SVGSVGElement).getScreenCTM();
  if (!matrix) return { x: 0, y: 0 };
  return new DOMPoint(event.clientX, event.clientY).matrixTransform(
    matrix.inverse(),
  );
}

function StarterStage({
  mission,
  mirrorAngles,
  setMirrorAngles,
  shadowPosition,
  setShadowPosition,
  material,
  setMaterial,
  lightColor,
  prismAngle,
  setPrismAngle,
  prismPosition,
  setPrismPosition,
  beamOn,
  showLabels,
  success,
}: {
  mission: MissionId;
  mirrorAngles: [number, number];
  setMirrorAngles: (value: [number, number]) => void;
  shadowPosition: number;
  setShadowPosition: (value: number) => void;
  material: MaterialId;
  setMaterial: (value: MaterialId) => void;
  lightColor: LightColor;
  prismAngle: number;
  setPrismAngle: (value: number) => void;
  prismPosition: Point;
  setPrismPosition: (value: Point) => void;
  beamOn: boolean;
  showLabels: boolean;
  success: boolean;
}) {
  if (mission === 'shadow')
    return (
      <ShadowStage
        position={shadowPosition}
        onPositionChange={setShadowPosition}
        beamOn={beamOn}
        showLabels={showLabels}
      />
    );
  if (mission === 'materials')
    return (
      <MaterialStage
        material={material}
        onMaterialChange={setMaterial}
        beamOn={beamOn}
        showLabels={showLabels}
      />
    );
  if (mission === 'rainbow')
    return (
      <PrismStage
        color={lightColor}
        beamOn={beamOn}
        showLabels={showLabels}
        angle={prismAngle}
        position={prismPosition}
        onAngleChange={setPrismAngle}
        onPositionChange={setPrismPosition}
      />
    );
  if (mission === 'vision')
    return <VisionStage beamOn={beamOn} showLabels={showLabels} />;
  return (
    <MirrorStage
      mission={mission}
      angles={mirrorAngles}
      onAnglesChange={setMirrorAngles}
      beamOn={beamOn}
      showLabels={showLabels}
      success={success}
    />
  );
}

function MirrorStage({
  mission,
  angles,
  onAnglesChange,
  beamOn,
  showLabels,
  success,
}: {
  mission: MissionId;
  angles: [number, number];
  onAnglesChange: (value: [number, number]) => void;
  beamOn: boolean;
  showLabels: boolean;
  success: boolean;
}) {
  const rotatingPointer = useRef<{
    pointerId: number;
    mirrorIndex: number;
  } | null>(null);
  const scene = getGuidedScene(mission, angles);
  const trace = traceReflections(scene);
  const firstDirection = directionBetween(
    scene.source,
    scene.mirrors[0].center,
  );
  const targetIsHit = beamOn && trace.success;
  return (
    <LightStage>
      <svg
        viewBox="0 0 760 400"
        aria-label={
          beamOn
            ? success
              ? 'The light path reaches the target.'
              : 'The light path currently misses the target.'
            : 'Optics experiment waiting for the light to be turned on.'
        }
      >
        <defs>
          <filter id="beamGlow">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <marker
            id="aimArrow"
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
          >
            <path d="M 0 0 L 8 4 L 0 8 Z" className={styles.aimArrow} />
          </marker>
        </defs>
        <rect width="760" height="400" rx="24" className={styles.stageRoom} />
        {scene.obstacles.map((wall, index) => (
          <rect
            key={index}
            x={wall.x}
            y={wall.y}
            width={wall.width}
            height={wall.height}
            rx="12"
            className={styles.wall}
          />
        ))}
        <g className={styles.source}>
          <circle cx={scene.source.x} cy={scene.source.y} r="19" />
          <g className={styles.markerIcon}>
            <LightSourceIcon
              x={scene.source.x - 9}
              y={scene.source.y - 9}
              size={18}
            />
          </g>
          {showLabels && (
            <text x={scene.source.x} y={scene.source.y + 32}>
              Flashlight
            </text>
          )}
        </g>
        <line
          x1={scene.source.x + firstDirection.x * 29}
          y1={scene.source.y + firstDirection.y * 29}
          x2={scene.source.x + firstDirection.x * 88}
          y2={scene.source.y + firstDirection.y * 88}
          className={styles.sourceAim}
          markerEnd="url(#aimArrow)"
        />
        {showLabels && (
          <text
            x={scene.source.x + firstDirection.x * 114}
            y={scene.source.y + firstDirection.y * 114 - 9}
            className={styles.pathHint}
          >
            light travels this way
          </text>
        )}
        {scene.mirrors.map((mirror, index) => {
          const [a, b] = mirrorEndpoints(mirror);
          const radians = (mirror.angleDeg * Math.PI) / 180;
          const handle = {
            x: mirror.center.x + Math.cos(radians) * (mirror.length / 2 + 24),
            y: mirror.center.y + Math.sin(radians) * (mirror.length / 2 + 24),
          };
          const updateAngle = (nextAngle: number) => {
            const next: [number, number] = [...angles];
            next[index] = ((Math.round(nextAngle) % 180) + 180) % 180;
            onAnglesChange(next);
          };
          return (
            <g
              key={mirror.id}
              className={styles.guidedOptic}
              tabIndex={0}
              // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- This focusable SVG group cannot contain an HTML control.
              role="slider"
              aria-label={`Rotate mirror ${index + 1}`}
              aria-valuemin={0}
              aria-valuemax={179}
              aria-valuenow={Math.round(mirror.angleDeg)}
              aria-valuetext={Math.round(mirror.angleDeg) + ' degrees'}
              onKeyDown={(event) =>
                adjustStageValue(
                  event,
                  mirror.angleDeg,
                  0,
                  179,
                  10,
                  updateAngle,
                )
              }
            >
              <circle
                cx={mirror.center.x}
                cy={mirror.center.y}
                r="70"
                className={styles.rotationGuide}
              />
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={styles.mirror}
              />
              <circle
                cx={mirror.center.x}
                cy={mirror.center.y}
                r="7"
                className={styles.mirrorHandle}
              />
              <line
                x1={b.x}
                y1={b.y}
                x2={handle.x}
                y2={handle.y}
                className={styles.handleStem}
              />
              <circle
                cx={handle.x}
                cy={handle.y}
                r="54"
                className={styles.rotationHitTarget}
                onPointerDown={(event) => {
                  event.preventDefault();
                  rotatingPointer.current = {
                    pointerId: event.pointerId,
                    mirrorIndex: index,
                  };
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  if (
                    rotatingPointer.current?.pointerId !== event.pointerId ||
                    rotatingPointer.current.mirrorIndex !== index
                  )
                    return;
                  const point = svgPointerPoint(event);
                  updateAngle(
                    (Math.atan2(
                      point.y - mirror.center.y,
                      point.x - mirror.center.x,
                    ) *
                      180) /
                      Math.PI,
                  );
                }}
                onPointerUp={(event) => {
                  if (rotatingPointer.current?.pointerId === event.pointerId)
                    rotatingPointer.current = null;
                }}
                onPointerCancel={() => {
                  rotatingPointer.current = null;
                }}
              />
              <circle
                cx={handle.x}
                cy={handle.y}
                r="9"
                className={styles.rotationKnob}
                aria-hidden="true"
              />
              {showLabels && (
                <text x={mirror.center.x} y={mirror.center.y + 78}>
                  mirror {index + 1}
                </text>
              )}
            </g>
          );
        })}
        <circle
          cx={scene.target.x}
          cy={scene.target.y}
          r="27"
          className={styles.targetZone}
        />
        <g className={targetIsHit ? styles.targetHit : styles.target}>
          <circle cx={scene.target.x} cy={scene.target.y} r="21" />
          <g className={styles.markerIcon}>
            <ScreenTargetIcon
              x={scene.target.x - 10}
              y={scene.target.y - 10}
              size={20}
            />
          </g>
          {showLabels && (
            <text x={scene.target.x} y={scene.target.y + 36}>
              {mission === 'periscope' ? 'eye' : 'target'}
            </text>
          )}
        </g>
        {beamOn && (
          <g className={styles.beam} filter="url(#beamGlow)">
            {trace.segments.map((segment, index) => (
              <line
                key={index}
                x1={segment.from.x}
                y1={segment.from.y}
                x2={segment.to.x}
                y2={segment.to.y}
              />
            ))}
          </g>
        )}
      </svg>
    </LightStage>
  );
}

function getGuidedScene(mission: MissionId, angles: [number, number]) {
  const isPeriscope = mission === 'periscope';
  const source = isPeriscope ? { x: 90, y: 300 } : { x: 70, y: 320 };
  const centers: Point[] =
    mission === 'target'
      ? [{ x: 315, y: 245 }]
      : isPeriscope
        ? [
            { x: 290, y: 300 },
            { x: 510, y: 95 },
          ]
        : [
            { x: 315, y: 245 },
            { x: 520, y: 70 },
          ];
  const target = isPeriscope
    ? { x: 690, y: 95 }
    : mission === 'target'
      ? { x: 680, y: 82 }
      : { x: 690, y: 260 };
  const obstacles: LightObstacle[] =
    mission === 'obstacle'
      ? [{ x: 400, y: 190, width: 42, height: 185 }]
      : isPeriscope
        ? [{ x: 400, y: 220, width: 42, height: 160 }]
        : [];
  const mirrors: Mirror[] = centers.map((center, index) => ({
    id: `m${index}`,
    center,
    angleDeg: angles[index],
    length: 116,
  }));
  return { source, mirrors, target, obstacles };
}

function ShadowStage({
  position,
  onPositionChange,
  beamOn,
  showLabels,
}: {
  position: number;
  onPositionChange: (value: number) => void;
  beamOn: boolean;
  showLabels: boolean;
}) {
  const activePointer = useRef<number | null>(null);
  const {
    x,
    sourceX,
    screenX,
    height,
    size: shadowHeight,
    initial,
    ratio,
  } = shadowGeometry(position);
  const objectX = x - 15;
  return (
    <LightStage>
      <svg
        viewBox="0 0 760 400"
        aria-label="A flashlight, toy, screen and changing shadow"
      >
        <rect width="760" height="400" rx="24" className={styles.stageRoom} />
        <g className={styles.source}>
          <circle cx="70" cy="200" r="19" />
          <g className={styles.markerIcon}>
            <SunMedium x="58" y="188" />
          </g>
        </g>
        {beamOn && (
          <g>
            <path
              d={`M${sourceX} 200 L${screenX} 55 V345 Z`}
              fill="#fef08a26"
            />
            <path
              d={`M${x} ${200 - height / 2} L${screenX} ${200 - shadowHeight / 2} v${shadowHeight} L${x} ${200 + height / 2} Z`}
              fill="#081026"
            />
            {[-1, 1].map((sign) => (
              <line
                key={sign}
                x1={sourceX}
                y1={200}
                x2={screenX}
                y2={200 + (sign * shadowHeight) / 2}
                stroke="#fde68a"
                strokeWidth="2"
              />
            ))}
          </g>
        )}
        <line
          x1="233"
          y1="273"
          x2="497"
          y2="273"
          className={styles.objectRail}
        />
        <g
          className={styles.guidedOptic}
          tabIndex={0}
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- This focusable SVG group cannot contain an HTML control.
          role="slider"
          aria-label="Shadow toy position"
          aria-valuemin={20}
          aria-valuemax={80}
          aria-valuenow={Math.round(position)}
          aria-valuetext={
            Math.round(ratio * 100) + ' percent of the starting shadow'
          }
          onKeyDown={(event) =>
            adjustStageValue(event, position, 20, 80, 5, onPositionChange)
          }
        >
          <rect
            x={x - 6}
            y={200 - height / 2}
            width="12"
            height={height}
            rx="3"
            className={styles.blocker}
          />
          <rect
            x={objectX - 28}
            y="130"
            width="86"
            height="142"
            rx="24"
            className={styles.dragSurface}
            onPointerDown={(event) => {
              event.preventDefault();
              activePointer.current = event.pointerId;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (activePointer.current !== event.pointerId) return;
              const point = svgPointerPoint(event);
              onPositionChange(
                Math.max(20, Math.min(80, Math.round((point.x - 145) / 4.4))),
              );
            }}
            onPointerUp={() => {
              activePointer.current = null;
            }}
            onPointerCancel={() => {
              activePointer.current = null;
            }}
          />
          <circle
            cx={objectX + 15}
            cy="273"
            r="8"
            className={styles.rotationKnob}
          />
        </g>
        <rect
          x="690"
          y="55"
          width="14"
          height="290"
          rx="7"
          className={styles.screen}
        />
        {beamOn && (
          <rect
            x="684"
            y={200 - shadowHeight / 2}
            width="20"
            height={shadowHeight}
            rx="10"
            className={styles.shadow}
          />
        )}{' '}
        {showLabels && (
          <>
            {[-1, 1].map((sign) => (
              <line
                key={sign}
                x1="657"
                x2="723"
                y1={200 + (sign * initial) / 2}
                y2={200 + (sign * initial) / 2}
                stroke="#67e8f9"
                strokeWidth="3"
                strokeDasharray="6 4"
              />
            ))}
            {beamOn && (
              <text x="375" y="56">
                {Math.round(ratio * 100)}% of starting shadow
              </text>
            )}
            <text x="70" y="245">
              flashlight
            </text>
            <text x={objectX + 15} y="307">
              toy
            </text>
            <text x="697" y="368">
              screen
            </text>
          </>
        )}
      </svg>
    </LightStage>
  );
}

function MaterialStage({
  material,
  onMaterialChange,
  beamOn,
  showLabels,
}: {
  material: MaterialId;
  onMaterialChange: (value: MaterialId) => void;
  beamOn: boolean;
  showLabels: boolean;
}) {
  const outcome = describeMaterial(material);
  return (
    <LightStage>
      <svg
        viewBox="0 0 760 400"
        aria-label={`${outcome.term} material: ${outcome.summary}`}
      >
        <rect width="760" height="400" rx="24" className={styles.stageRoom} />
        <g className={styles.source}>
          <circle cx="80" cy="200" r="19" />
          <g className={styles.markerIcon}>
            <SunMedium x="68" y="188" />
          </g>
        </g>
        <rect
          x="340"
          y="80"
          width="86"
          height="240"
          rx="14"
          className={`${styles.sample} ${styles[material.replace('-', '')]}`}
        />
        {beamOn && (
          <>
            <line
              x1="104"
              y1="200"
              x2="340"
              y2="200"
              className={styles.beamLine}
            />
            {outcome.transmission > 0 &&
              (material === 'frosted-glass'
                ? [-76, -40, -10, 22, 54, 82]
                : [0]
              ).map((offset) => (
                <line
                  key={offset}
                  x1="426"
                  y1="200"
                  x2="700"
                  y2={200 + offset}
                  className={styles.beamLine}
                  style={{ opacity: outcome.transmission }}
                />
              ))}
          </>
        )}
        {showLabels && (
          <>
            <text x="80" y="245">
              light
            </text>
            <text x="383" y="350">
              {MATERIALS.find((item) => item.id === material)?.label}
            </text>
            <text x="600" y="104">
              {beamOn ? outcome.term : 'What will happen?'}
            </text>
          </>
        )}
        <g className={styles.sampleDock}>
          {MATERIALS.map((item, index) => {
            const x = 176 + index * 148;
            return (
              <g
                key={item.id}
                tabIndex={0}
                // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- This focusable SVG group cannot contain an HTML control.
                role="button"
                aria-pressed={material === item.id}
                aria-label={`Place ${item.label} in the beam`}
                className={material === item.id ? styles.selectedSample : ''}
                onClick={() => onMaterialChange(item.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onMaterialChange(item.id);
                  }
                }}
              >
                <rect
                  x={x}
                  y="340"
                  width="128"
                  height="42"
                  rx="12"
                  className={`${styles.sampleChoice} ${styles[item.id.replace('-', '')]}`}
                />
                <text x={x + 64} y="366">
                  {item.label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </LightStage>
  );
}

function PrismStage({
  color,
  beamOn,
  showLabels,
  angle,
  position,
  onAngleChange,
  onPositionChange,
}: {
  color: LightColor;
  beamOn: boolean;
  showLabels: boolean;
  angle: number;
  position: Point;
  onAngleChange: (value: number) => void;
  onPositionChange: (value: Point) => void;
}) {
  const activePointer = useRef<'move' | 'rotate' | null>(null);
  const dragOffset = useRef<Point>({ x: 0, y: 0 });
  const trace = guidedPrism(position, angle, color);
  const radians = (angle * Math.PI) / 180;
  const rotationHandle = {
    x: position.x + Math.sin(radians) * 105,
    y: position.y - Math.cos(radians) * 105,
  };

  return (
    <LightStage>
      <svg
        viewBox="0 0 760 400"
        aria-label={
          !beamOn
            ? 'Prism with paths hidden'
            : !trace.entered
              ? 'Light misses the prism'
              : color === 'white'
                ? 'White light splitting into a spectrum in a prism'
                : `${color} light bending through a prism without making a rainbow`
        }
      >
        <rect width="760" height="400" rx="24" className={styles.stageRoom} />
        <g className={styles.source}>
          <circle cx="70" cy="210" r="19" />
          <g className={styles.markerIcon}>
            <LightSourceIcon x="61" y="201" size={18} />
          </g>
        </g>
        <g
          className={styles.guidedOptic}
          tabIndex={0}
          role="application"
          aria-label={`Glass prism at ${Math.round(position.x)}, ${Math.round(position.y)}, rotated ${angle} degrees. Use arrow keys to move and bracket keys to rotate.`}
          onKeyDown={(event) => {
            const step = event.shiftKey ? 16 : 6;
            if (event.key === 'ArrowLeft')
              onPositionChange({
                ...position,
                x: Math.max(205, position.x - step),
              });
            if (event.key === 'ArrowRight')
              onPositionChange({
                ...position,
                x: Math.min(610, position.x + step),
              });
            if (event.key === 'ArrowUp')
              onPositionChange({
                ...position,
                y: Math.max(105, position.y - step),
              });
            if (event.key === 'ArrowDown')
              onPositionChange({
                ...position,
                y: Math.min(295, position.y + step),
              });
            if (event.key === '[') onAngleChange((angle + 358) % 360);
            if (event.key === ']') onAngleChange((angle + 2) % 360);
            if (
              [
                'ArrowLeft',
                'ArrowRight',
                'ArrowUp',
                'ArrowDown',
                '[',
                ']',
              ].includes(event.key)
            )
              event.preventDefault();
          }}
        >
          <circle
            cx={position.x}
            cy={position.y}
            r="88"
            className={styles.rotationGuide}
          />
          <g
            transform={`translate(${position.x} ${position.y}) rotate(${angle})`}
          >
            <polygon points="-58,60 0,-70 58,60" className={styles.prism} />
            <polygon
              points="-76,78 0,-88 76,78"
              className={styles.dragSurface}
              onPointerDown={(event) => {
                event.preventDefault();
                activePointer.current = 'move';
                const point = svgPointerPoint(event);
                dragOffset.current = {
                  x: point.x - position.x,
                  y: point.y - position.y,
                };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                if (activePointer.current !== 'move') return;
                const point = svgPointerPoint(event);
                onPositionChange({
                  x: Math.max(
                    205,
                    Math.min(610, point.x - dragOffset.current.x),
                  ),
                  y: Math.max(
                    105,
                    Math.min(295, point.y - dragOffset.current.y),
                  ),
                });
              }}
              onPointerUp={() => {
                activePointer.current = null;
              }}
              onPointerCancel={() => {
                activePointer.current = null;
              }}
            />
          </g>
          <line
            x1={position.x}
            y1={position.y}
            x2={rotationHandle.x}
            y2={rotationHandle.y}
            className={styles.handleStem}
          />
          <circle
            cx={rotationHandle.x}
            cy={rotationHandle.y}
            r="54"
            className={styles.rotationHitTarget}
            onPointerDown={(event) => {
              event.preventDefault();
              activePointer.current = 'rotate';
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (activePointer.current !== 'rotate') return;
              const point = svgPointerPoint(event);
              onAngleChange(
                ((Math.round(
                  (Math.atan2(point.y - position.y, point.x - position.x) *
                    180) /
                    Math.PI +
                    90,
                ) %
                  360) +
                  360) %
                  360,
              );
            }}
            onPointerUp={() => {
              activePointer.current = null;
            }}
            onPointerCancel={() => {
              activePointer.current = null;
            }}
          />
          <circle
            cx={rotationHandle.x}
            cy={rotationHandle.y}
            r="9"
            className={styles.rotationKnob}
            aria-hidden="true"
          />
        </g>
        <rect
          x="690"
          y="55"
          width="14"
          height="290"
          rx="7"
          className={styles.screen}
        />
        {beamOn && (
          <g pointerEvents="none">
            {trace.segments.map((segment, index) => (
              <line
                key={index}
                x1={segment.from.x}
                y1={segment.from.y}
                x2={segment.to.x}
                y2={segment.to.y}
                stroke={rayTint(segment.color)}
                strokeWidth={2.7}
              />
            ))}
            {trace.spots.map((spot) => (
              <circle
                key={spot.branchId}
                cx="696"
                cy={spot.point.y}
                r="3.2"
                fill={rayTint(spot.color)}
              />
            ))}
          </g>
        )}
        {showLabels && (
          <>
            <text x="70" y="255">
              {color === 'white' ? 'white light' : `${color} laser`}
            </text>
            <text x={position.x} y={Math.min(370, position.y + 118)}>
              {!beamOn
                ? 'Paths hidden'
                : !trace.entered
                  ? 'Move into the beam'
                  : trace.spots.length +
                    ' of ' +
                    (color === 'white' ? 3 : 1) +
                    ' rays on screen'}
            </text>
            <text x="697" y="368">
              screen
            </text>
          </>
        )}
      </svg>
    </LightStage>
  );
}

function VisionStage({
  beamOn,
  showLabels,
}: {
  beamOn: boolean;
  showLabels: boolean;
}) {
  return (
    <LightStage>
      <svg
        viewBox="0 0 760 400"
        aria-label="Light traveling from a lamp to a toy and then into an eye"
      >
        <rect width="760" height="400" rx="24" className={styles.stageRoom} />
        {beamOn && (
          <g className={styles.beam}>
            <line x1="90" y1="105" x2="370" y2="230" />
            <line x1="370" y1="230" x2="665" y2="115" />
          </g>
        )}
        <g className={styles.source}>
          <circle cx="90" cy="105" r="21" />
          <g className={styles.markerIcon}>
            <Lightbulb x="80" y="95" size={20} />
          </g>
        </g>
        <g className={styles.toy}>
          <circle cx="370" cy="230" r="24" />
          <g className={styles.markerIcon}>
            <Sparkles x="358" y="218" size={24} />
          </g>
        </g>
        <g className={styles.eye}>
          <ellipse cx="665" cy="115" rx="28" ry="17" />
          <circle cx="665" cy="115" r="8" />
        </g>
        {showLabels && (
          <>
            <text x="90" y="158">
              lamp
            </text>
            <text x="370" y="300">
              toy
            </text>
            <text x="665" y="165">
              eye
            </text>
          </>
        )}
      </svg>
    </LightStage>
  );
}

function getStarterResult({
  mission,
  prediction,
  mirrorAngles,
  shadowPosition,
  material,
  starterColor,
  prismPosition,
  prismAngle,
}: {
  prismPosition: Point;
  prismAngle: number;
  mission: MissionId;
  prediction: number | null;
  mirrorAngles: [number, number];
  shadowPosition: number;
  material: MaterialId;
  starterColor: LightColor;
}) {
  const expected = MISSIONS.find((item) => item.id === mission)?.answer ?? 0;
  if (mission === 'target') {
    const trace = traceReflections(getGuidedScene(mission, mirrorAngles));
    const success = trace.success;
    return {
      success,
      title: success ? 'Target glowing!' : 'The beam misses the target',
      message: success
        ? 'The reflected ray crosses the target. Your mirror redirected the light into it.'
        : 'Follow the glowing beam from Mirror 1. Turn the mirror until that beam crosses the target.',
    };
  }
  if (mission === 'obstacle') {
    const trace = traceReflections(getGuidedScene(mission, mirrorAngles));
    const success = trace.success;
    return {
      success,
      title:
        trace.stopReason === 'wall'
          ? 'The wall stopped the light'
          : success
            ? 'Around the wall!'
            : 'The path breaks before the target',
      message: success
        ? 'Mirror 1 sent the beam above the wall to Mirror 2, which turned it toward the target.'
        : trace.stopReason === 'wall'
          ? 'The beam reaches the wall before Mirror 2. Turn Mirror 1 so its reflected beam travels above the wall.'
          : trace.stopReason === 'missed-next-mirror'
            ? 'The reflected beam misses Mirror 2. Turn Mirror 1 until the glowing line touches it.'
            : 'The beam reaches Mirror 2. Now turn Mirror 2 until the last glowing line crosses the target.',
    };
  }
  if (mission === 'periscope') {
    const trace = traceReflections(getGuidedScene(mission, mirrorAngles));
    const success = trace.success;
    return {
      success,
      title: success
        ? 'You built a periscope!'
        : 'The eye still needs the light',
      message: success
        ? 'Two reflections carried light around the wall and into the eye.'
        : trace.stopReason === 'wall'
          ? 'The wall blocks this path. Turn the first mirror so the beam travels over it.'
          : trace.stopReason === 'missed-next-mirror'
            ? 'Turn Mirror 1 until its beam lands on Mirror 2.'
            : 'Mirror 1 is connected. Turn Mirror 2 until the light reaches the eye.',
    };
  }
  if (mission === 'materials') {
    const outcome = describeMaterial(material);
    const materialAnswer =
      material === 'clear-glass' ? 0 : material === 'frosted-glass' ? 1 : 2;
    return {
      success: prediction === materialAnswer,
      title: outcome.term,
      message: `${outcome.summary}${prediction === materialAnswer ? ' Your prediction matched the observation.' : ' The observation was different from your prediction—and that is a useful discovery!'}`,
    };
  }
  if (mission === 'rainbow') {
    const trace = guidedPrism(prismPosition, prismAngle, starterColor);
    if (!trace.entered)
      return {
        success: false,
        title: 'The beam missed the prism',
        message: 'Slide the glass into the horizontal beam.',
      };
    if (trace.spots.length < (starterColor === 'white' ? 3 : 1))
      return {
        success: false,
        title: 'Catch the light',
        message:
          'Move the prism closer to the screen or turn it until all the rays land on the strip.',
      };
    const expectedForSource = starterColor === 'white' ? expected : 0;
    const success = prediction === expectedForSource;
    return {
      success,
      title:
        starterColor === 'white' ? 'A spectrum appears' : 'One color bends',
      message:
        starterColor === 'white'
          ? 'We follow three sample rays from white light. Blue bends more than red in this glass. Sunlight has many more colors.'
          : `The ${starterColor} beam bent, but it stayed ${starterColor}. A single-color laser cannot make a full rainbow.`,
    };
  }
  if (mission === 'shadow') {
    const { answer, ratio } = shadowGeometry(shadowPosition);
    return {
      success: prediction === answer,
      title: ['A bigger shadow', 'A smaller shadow', 'Same size as the start'][
        answer
      ],
      message:
        'The shadow is ' +
        Math.round(ratio * 100) +
        '% of its starting height. In this point-light model, halving the lamp-to-toy distance doubles the shadow height.',
    };
  }
  return {
    success: prediction === expected,
    title:
      prediction === expected ? 'The toy is visible' : 'Trace the path again',
    message:
      prediction === expected
        ? 'Light traveled from the lamp to the toy, reflected, and entered the eye.'
        : 'Eyes receive light. Start at the lamp, then find what the light reaches before the eye.',
  };
}

function OpticsWorkshop({
  showLabels,
  setShowLabels,
}: {
  showLabels: boolean;
  setShowLabels: (value: boolean) => void;
}) {
  const restored = useSetup('optics');
  const [wide, setWide] = useState(true);
  const [sourceColor, setSourceColor] = useState<LightColor>(
    restored?.sourceColor ?? 'white',
  );
  const [sourceAngle, setSourceAngle] = useState(restored?.sourceAngle ?? 0);
  const [idea, setIdea] = useState('');
  const [beamOn, setBeamOn] = useState(true);
  const [showNormal, setShowNormal] = useState(false);
  const [showAngles, setShowAngles] = useState(false);
  const objectCounter = useRef(
    Math.max(
      1,
      ...(restored?.objects ?? []).map((o) => Number(o.id.slice(6))),
    ) + 1,
  );
  const [objects, setObjects] = useState<WorkshopObject[]>(
    restored?.objects ?? [
      {
        id: 'optic-1',
        optic: 'mirror',
        position: { x: 385, y: 205 },
        angle: 38,
        scale: 0.45,
        material: 'clear-glass',
      },
    ],
  );
  const [selectedId, setSelectedId] = useState(
    restored?.selectedId ?? 'optic-1',
  );
  const [history, setHistory] = useState<WorkshopObject[][]>([]);
  const selected =
    objects.find((item) => item.id === selectedId) ?? objects[0] ?? null;
  const sourceDirection = useMemo(
    () => ({
      x: Math.cos((sourceAngle * Math.PI) / 180),
      y: Math.sin((sourceAngle * Math.PI) / 180),
    }),
    [sourceAngle],
  );
  const sceneObjects = useMemo<LightSceneObject[]>(
    () =>
      objects.reduce<LightSceneObject[]>((scene, object) => {
        if (object.optic === 'mirror') {
          scene.push({
            kind: 'mirror' as const,
            id: object.id,
            center: object.position,
            angleDeg: object.angle,
            length: 112 * object.scale,
          });
        }
        if (object.optic === 'prism') {
          scene.push({
            kind: 'prism' as const,
            id: object.id,
            points: workshopPrismPoints(object),
            medium: 'glass' as const,
          });
        }
        if (object.optic === 'lens') {
          scene.push({
            kind: 'lens',
            id: object.id,
            center: object.position,
            angleDeg: object.angle + 90,
            length: 136 * object.scale,
            focalLength: 165,
          });
        }
        if (object.optic === 'material') {
          scene.push({
            kind: 'material',
            id: object.id,
            center: object.position,
            angleDeg: object.angle + 90,
            length: 134 * object.scale,
            material: object.material,
          });
        }
        return scene;
      }, []),
    [objects],
  );
  const trace = traceLightScene({
    source: {
      origin: WORKSHOP_SOURCE,
      direction: sourceDirection,
      color: sourceColor,
    },
    objects: sceneObjects,
    bounds: { x: 24, y: 24, width: 712, height: 306 },
    maxBounces: 12,
    maxSplits: 1,
    maxDistance: 4200,
  });
  const contact = trace.hits.find((hit) => hit.objectId === selected?.id);
  const internalBounce = trace.hits.some(
    (hit) =>
      hit.objectId === selected?.id &&
      hit.interaction === 'total-internal-reflection',
  );
  const description = !beamOn
    ? {
        term: 'Light off',
        title: 'Ready to shine',
        detail: 'Turn on the beam to trace your setup.',
      }
    : selected && !contact
      ? {
          term: 'No contact',
          title: 'The beam misses this ' + selected.optic,
          detail:
            'Drag the selected piece into the beam or change the lamp direction.',
        }
      : internalBounce
        ? {
            term: 'Total internal reflection',
            title: 'A ray bounces inside!',
            detail:
              'A ray met the glass edge above the critical angle. Follow its next bounce to see where it goes.',
          }
        : selected
          ? workshopDescription(
              selected.optic,
              sourceColor,
              selected.material,
              selected.angle,
            )
          : {
              term: 'Open bench',
              title: 'Add an optic',
              summary: 'Choose equipment from the dock to begin.',
              detail:
                'Build a path with mirrors, prisms, lenses, and materials.',
            };
  const remember = () =>
    setHistory((current) => [...current.slice(-19), objects]);
  const changeObject = (id: string, change: Partial<WorkshopObject>) =>
    setObjects((current) =>
      current.map((item) => (item.id === id ? { ...item, ...change } : item)),
    );
  const bench = useRef<HTMLDivElement>(null);
  const addObject = (optic: Optic) => {
    if (objects.length >= 8) return;
    remember();
    const id = `optic-${objectCounter.current++}`;
    // Choose empty bench space before placing another optic on the same spot.
    const slots = [
      { x: 220, y: 205 },
      { x: 555, y: 205 },
      { x: 385, y: 205 },
      { x: 680, y: 115 },
      { x: 305, y: 92 },
      { x: 485, y: 92 },
      { x: 170, y: 85 },
      { x: 675, y: 265 },
    ];
    const clearance = (p: Point) =>
      Math.min(
        ...objects.map((o) =>
          Math.hypot(o.position.x - p.x, o.position.y - p.y),
        ),
      );
    const position =
      slots.find((p) => clearance(p) > 115) ??
      slots.sort((a, b) => clearance(b) - clearance(a))[0];
    setObjects((current) => [
      ...current,
      {
        id,
        optic,
        position,
        angle: optic === 'mirror' ? 45 : 0,
        scale: 0.45,
        material: 'clear-glass',
      },
    ]);
    setSelectedId(id);
    if (bench.current) {
      const stage = bench.current.querySelector('.' + styles.stage);
      if (stage && stage.scrollWidth > stage.clientWidth)
        stage.scrollLeft =
          (position.x / 760) * stage.scrollWidth - stage.clientWidth / 2;
    }
  };
  const reset = () => {
    setHistory((current) => [...current.slice(-19), objects]);
    setObjects([
      {
        id: 'optic-1',
        optic: 'mirror',
        position: { x: 385, y: 205 },
        angle: 38,
        scale: 0.45,
        material: 'clear-glass',
      },
    ]);
    setSelectedId('optic-1');
    objectCounter.current = 2;
    setSourceColor('white');
    setSourceAngle(0);
    setBeamOn(true);
  };
  return (
    <section className={styles.workshop} aria-label="Optics Workshop">
      <ReplayGuide
        current={{
          kind: 'optics',
          sourceColor,
          sourceAngle,
          objects,
          selectedId,
        }}
      />
      <div className={styles.workshopIntro}>
        <div>
          <Badge>Optics Workshop</Badge>
          <h2>Invent your own light path</h2>
          <p>
            Drag, rotate, and resize optics directly on the stage, then compare
            what mirrors, prisms, lenses and materials do.
          </p>
        </div>
        <span>
          <Move /> Move, rotate &amp; resize on stage
        </span>
      </div>
      <div data-live-workspace className={styles.workbench} data-wide={wide}>
        <Card className={styles.stageCard}>
          <CardContent>
            <div className={styles.stageHeading}>
              <div>
                <span className={styles.eyebrow}>Open experiment</span>
                <h3>{description.title}</h3>
                <p>
                  {'summary' in description
                    ? description.summary
                    : description.term}
                </p>
              </div>
              <div className={styles.stageToggles}>
                <button aria-pressed={wide} onClick={() => setWide(!wide)}>
                  {wide ? <Minimize2 /> : <Maximize2 />}
                  {wide ? 'Fit stage' : 'Expand stage'}
                </button>
                <button
                  aria-pressed={showNormal}
                  onClick={() => setShowNormal(!showNormal)}
                >
                  <Ruler /> Normal
                </button>
                <button
                  aria-pressed={showAngles}
                  onClick={() => setShowAngles(!showAngles)}
                >
                  <Waves /> Angles
                </button>
                <button
                  aria-pressed={showLabels}
                  onClick={() => setShowLabels(!showLabels)}
                >
                  <Glasses /> Labels
                </button>
              </div>
            </div>
            {wide && (
              <p className={styles.panHint}>
                Swipe the background sideways to explore the whole stage.
              </p>
            )}{' '}
            <div ref={bench}>
              <WorkshopStage
                trace={trace}
                sourceDirection={sourceDirection}
                objects={objects}
                selectedId={selectedId}
                sourceAngle={sourceAngle}
                beamOn={beamOn}
                showNormal={showNormal}
                showAngles={showAngles}
                showLabels={showLabels}
                onSelect={setSelectedId}
                onInteractionStart={remember}
                onChangeObject={changeObject}
                onAddObject={addObject}
                onSourceAngleChange={setSourceAngle}
              />
            </div>
            <FineControl
              label="Beam angle"
              min={-180}
              max={180}
              value={
                Math.abs(sourceAngle) > 180
                  ? (((sourceAngle % 360) + 540) % 360) - 180
                  : sourceAngle
              }
              unit="°"
              onChange={setSourceAngle}
            />
            {objects.length > 1 && (
              <label className={styles.objectChoice}>
                Choose a piece to move
                <select
                  value={selectedId}
                  onChange={(event) => setSelectedId(event.target.value)}
                >
                  {objects.map((item, index) => (
                    <option key={item.id} value={item.id}>
                      {item.optic} {index + 1}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {selected && (
              <>
                <FineControl
                  label={selected.optic + ' angle'}
                  min={0}
                  max={selected.optic === 'mirror' ? 179 : 359}
                  value={selected.angle}
                  unit="°"
                  onStart={remember}
                  onChange={(angle) => changeObject(selected.id, { angle })}
                />
                <FineControl
                  label={selected.optic + ' size'}
                  min={45}
                  max={135}
                  value={selected.scale * 100}
                  unit="%"
                  onStart={remember}
                  onChange={(scale) =>
                    changeObject(selected.id, { scale: scale / 100 })
                  }
                />
              </>
            )}
            {selected && (
              <MovePad
                name={selected.optic}
                position={selected.position}
                onMove={(position) => {
                  remember();
                  changeObject(selected.id, { position });
                }}
              />
            )}
            <div className={styles.workshopActions}>
              {!beamOn && (
                <Predict
                  prompt="Where will the beam go?"
                  value={idea}
                  onChange={setIdea}
                />
              )}
              <Button onClick={() => setBeamOn(!beamOn)}>
                <Play /> {beamOn ? 'Turn beam off to predict' : 'Shine light'}
              </Button>
              <Button
                variant="outline"
                disabled={!history.length}
                onClick={() => {
                  const previous = history.at(-1);
                  if (!previous) return;
                  setObjects(previous);
                  setHistory((current) => current.slice(0, -1));
                  if (!previous.some((item) => item.id === selectedId))
                    setSelectedId(previous[0]?.id ?? '');
                }}
              >
                Undo
              </Button>
              <Button variant="outline" onClick={reset}>
                <RotateCcw /> Reset
              </Button>
            </div>
          </CardContent>
        </Card>
        <aside className={styles.sideColumn}>
          <Card className={styles.toolbox}>
            <CardContent>
              <span className={styles.eyebrow}>Object tray</span>
              <h3>Add equipment</h3>
              <p className={styles.moveHint}>
                Add several optics, then move, rotate, and resize them directly
                on the stage. Use the pink square handle to change size.
              </p>
              <div className={styles.opticGrid}>
                {(['mirror', 'prism', 'lens', 'material'] as Optic[]).map(
                  (item) => (
                    <button
                      key={item}
                      onClick={() => addObject(item)}
                      aria-label={`Add ${item}`}
                      disabled={objects.length >= 8}
                    >
                      {item === 'mirror' ? (
                        <MirrorIcon />
                      ) : item === 'prism' ? (
                        <PrismIcon />
                      ) : item === 'lens' ? (
                        <LensIcon />
                      ) : (
                        <MaterialSampleIcon />
                      )}
                      <span>{item}</span>
                    </button>
                  ),
                )}
              </div>
              {objects.length >= 8 && (
                <p className={styles.moveHint}>
                  The bench is full. Remove an optic to add another.
                </p>
              )}
              <span className={styles.eyebrow}>Light source</span>
              <div className={styles.choiceStrip}>
                {(['white', 'red', 'green', 'blue'] as LightColor[]).map(
                  (color) => (
                    <button
                      key={color}
                      aria-pressed={sourceColor === color}
                      onClick={() => setSourceColor(color)}
                    >
                      {color}
                    </button>
                  ),
                )}
              </div>
              {selected?.optic === 'material' && (
                <>
                  <span className={styles.eyebrow}>Material</span>
                  <div className={styles.choiceStrip}>
                    {MATERIALS.map((item) => (
                      <button
                        key={item.id}
                        aria-pressed={selected.material === item.id}
                        onClick={() => {
                          remember();
                          changeObject(selected.id, { material: item.id });
                        }}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {selected && (
                <div className={styles.selectedSummary}>
                  <strong>Selected: {selected.optic}</strong>
                  <span>
                    {Math.round(selected.angle)}° ·{' '}
                    {Math.round(selected.scale * 100)}%
                  </span>
                  <button
                    onClick={() => {
                      remember();
                      setObjects((current) =>
                        current.filter((item) => item.id !== selected.id),
                      );
                      const fallback = objects.find(
                        (item) => item.id !== selected.id,
                      );
                      setSelectedId(fallback?.id ?? '');
                    }}
                  >
                    Remove
                  </button>
                </div>
              )}
            </CardContent>
          </Card>
          <Card className={styles.discoveryCard}>
            <CardContent>
              <Sparkles />
              <span className={styles.term}>{description.term}</span>
              <h3>{description.title}</h3>
              <p>{description.detail}</p>
              {beamOn &&
                contact?.interaction === 'reflection' &&
                contact.outgoingDirection && (
                  <p>
                    From the normal · in{' '}
                    {normalAngle(contact.incomingDirection, contact.normal)}° ·
                    out {normalAngle(contact.outgoingDirection, contact.normal)}
                    °
                  </p>
                )}
              {beamOn && contact?.interaction === 'scatter' && (
                <p>
                  One sample path is shown. Real frosted glass sends rays in
                  many directions.
                </p>
              )}
            </CardContent>
          </Card>
          {sourceColor !== 'white' && (
            <div className={styles.safety}>
              <ShieldCheck />
              <div>
                <strong>Virtual laser safety</strong>
                <p>
                  Never point a real laser toward eyes, animals, vehicles or
                  aircraft.
                </p>
              </div>
            </div>
          )}
          <SaveExperimentButton
            disabled={!beamOn}
            saveKey={`${idea}-${selectedId}-${objects.map((item) => `${item.material}-${item.optic}-${item.angle}-${item.scale}-${Math.round(item.position.x)}-${Math.round(item.position.y)}`).join('_')}-${sourceColor}-${sourceAngle}`}
            experiment={{
              lab: 'light',
              setup: {
                kind: 'optics',
                sourceColor,
                sourceAngle,
                objects,
                selectedId,
              },
              title: `Optics Workshop: ${description.title}`,
              question: 'How will this optic change the light path?',
              prediction: idea,
              result: description.detail,
              details: {
                Optics: objects.map((item) => item.optic).join(', '),
                'Ray path':
                  trace.hits
                    .filter((h) => h.objectType !== 'bounds')
                    .map((h) => h.interaction)
                    .join(' · ') || 'No optics hit',
                Light: sourceColor,
                'Source angle': `${Math.round(sourceAngle)}°`,
                'Object count': String(objects.length),
                Selected: selected
                  ? `${selected.optic} at ${Math.round(selected.position.x)}, ${Math.round(selected.position.y)}; ${Math.round(selected.angle)}°; ${Math.round(selected.scale * 100)}% scale`
                  : 'None',
              },
            }}
            className={styles.saveButton}
          />
        </aside>
      </div>
    </section>
  );
}

function rotatePoint(point: Point, center: Point, angleDeg: number): Point {
  const radians = (angleDeg * Math.PI) / 180;
  const cosine = Math.cos(radians);
  const sine = Math.sin(radians);
  return {
    x: center.x + point.x * cosine - point.y * sine,
    y: center.y + point.x * sine + point.y * cosine,
  };
}

function workshopPrismPoints(object: WorkshopObject): Point[] {
  return [
    rotatePoint(
      { x: -54 * object.scale, y: 52 * object.scale },
      object.position,
      object.angle,
    ),
    rotatePoint({ x: 0, y: -62 * object.scale }, object.position, object.angle),
    rotatePoint(
      { x: 54 * object.scale, y: 52 * object.scale },
      object.position,
      object.angle,
    ),
  ];
}

function WorkshopStage({
  trace,
  sourceDirection,
  objects,
  selectedId,
  sourceAngle,
  beamOn,
  showNormal,
  showAngles,
  showLabels,
  onSelect,
  onInteractionStart,
  onChangeObject,
  onAddObject,
  onSourceAngleChange,
}: {
  trace: ReturnType<typeof traceLightScene>;
  sourceDirection: Point;
  objects: WorkshopObject[];
  selectedId: string;
  sourceAngle: number;
  beamOn: boolean;
  showNormal: boolean;
  showAngles: boolean;
  showLabels: boolean;
  onSelect: (id: string) => void;
  onInteractionStart: () => void;
  onChangeObject: (id: string, change: Partial<WorkshopObject>) => void;
  onAddObject: (optic: Optic) => void;
  onSourceAngleChange: (angle: number) => void;
}) {
  const activePointer = useRef<{
    pointerId: number;
    id: string;
    mode: 'move' | 'rotate' | 'scale' | 'source';
    offset: Point;
  } | null>(null);
  const source = WORKSHOP_SOURCE;
  const finishPointer = (pointerId: number) => {
    if (activePointer.current?.pointerId === pointerId)
      activePointer.current = null;
  };
  const beginPointer = (
    event: React.PointerEvent<SVGElement>,
    id: string,
    mode: 'move' | 'rotate' | 'scale' | 'source',
    center: Point,
  ) => {
    event.preventDefault();
    const point = svgPointerPoint(event);
    activePointer.current = {
      pointerId: event.pointerId,
      id,
      mode,
      offset: { x: point.x - center.x, y: point.y - center.y },
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (mode !== 'source') onInteractionStart();
  };

  const beamAngle =
    Math.abs(sourceAngle) > 180
      ? ((((sourceAngle + 180) % 360) + 360) % 360) - 180
      : sourceAngle;
  return (
    <LightStage>
      <svg
        viewBox="0 0 760 400"
        aria-label={`Open optics bench with ${objects.length} objects and ${trace.segments.length} calculated ray segments.`}
        onPointerMove={(event) => {
          const active = activePointer.current;
          if (!active || active.pointerId !== event.pointerId) return;
          const point = svgPointerPoint(event);
          if (active.mode === 'source') {
            onSourceAngleChange(
              (Math.atan2(point.y - source.y, point.x - source.x) * 180) /
                Math.PI,
            );
            return;
          }
          const object = objects.find((item) => item.id === active.id);
          if (!object) return;
          if (active.mode === 'move') {
            onChangeObject(object.id, {
              position: {
                x: Math.max(155, Math.min(690, point.x - active.offset.x)),
                y: Math.max(75, Math.min(285, point.y - active.offset.y)),
              },
            });
            return;
          }
          if (active.mode === 'scale') {
            const distance = Math.hypot(
              point.x - object.position.x,
              point.y - object.position.y,
            );
            onChangeObject(object.id, {
              scale: Math.max(0.45, Math.min(1.35, distance / 112)),
            });
            return;
          }
          const raw =
            (Math.atan2(
              point.y - object.position.y,
              point.x - object.position.x,
            ) *
              180) /
              Math.PI +
            90;
          const period = object.optic === 'mirror' ? 180 : 360;
          onChangeObject(object.id, {
            angle: ((Math.round(raw) % period) + period) % period,
          });
        }}
        onPointerUp={(event) => finishPointer(event.pointerId)}
        onPointerCancel={(event) => finishPointer(event.pointerId)}
      >
        <defs>
          <filter id="workshopBeamGlow">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width="760" height="400" rx="24" className={styles.stageRoom} />
        <path
          d="M24 76H736M24 128H736M24 180H736M24 232H736M24 284H736M128 24V330M232 24V330M336 24V330M440 24V330M544 24V330M648 24V330"
          className={styles.benchGrid}
        />
        {beamOn && (
          <g filter="url(#workshopBeamGlow)">
            {trace.segments.map((segment, index) => (
              <line
                key={`${segment.branchId}-${index}`}
                x1={segment.from.x}
                y1={segment.from.y}
                x2={segment.to.x}
                y2={segment.to.y}
                className={styles.calculatedRay}
                style={{
                  stroke: rayTint(segment.color),
                  opacity: Math.max(0.3, segment.intensity),
                }}
              />
            ))}
            {trace.hits
              .filter((hit) => hit.objectType !== 'bounds')
              .map((hit, index) => (
                <circle
                  key={`${hit.branchId}-${hit.objectId}-${index}`}
                  cx={hit.point.x}
                  cy={hit.point.y}
                  r="4"
                  className={styles.rayContact}
                />
              ))}
          </g>
        )}
        <g
          className={styles.source}
          tabIndex={0}
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- This focusable SVG group cannot contain an HTML control.
          role="slider"
          aria-label="Aim light source"
          aria-valuemin={-180}
          aria-valuemax={180}
          aria-valuenow={Math.round(beamAngle)}
          aria-valuetext={Math.round(beamAngle) + ' degrees'}
          onKeyDown={(event) =>
            adjustStageValue(
              event,
              beamAngle,
              -180,
              180,
              10,
              onSourceAngleChange,
            )
          }
        >
          <circle cx={source.x} cy={source.y} r="19" />
          <g className={styles.markerIcon}>
            <LightSourceIcon x={source.x - 10} y={source.y - 10} size={20} />
          </g>
          <line
            x1={source.x}
            y1={source.y}
            x2={source.x + sourceDirection.x * 58}
            y2={source.y + sourceDirection.y * 58}
            className={styles.handleStem}
          />
          <circle
            cx={source.x + sourceDirection.x * 62}
            cy={source.y + sourceDirection.y * 62}
            r="54"
            className={styles.rotationHitTarget}
            onPointerDown={(event) =>
              beginPointer(event, 'source', 'source', source)
            }
          />
          <circle
            cx={source.x + sourceDirection.x * 62}
            cy={source.y + sourceDirection.y * 62}
            r="8"
            className={styles.sourceKnob}
          />
        </g>
        {objects.map((object, objectIndex) => {
          const selected = object.id === selectedId;
          const radians = ((object.angle - 90) * Math.PI) / 180;
          const rotateHandle = {
            x: object.position.x + Math.cos(radians) * (66 * object.scale + 30),
            y: object.position.y + Math.sin(radians) * (66 * object.scale + 30),
          };
          const scaleHandle = rotatePoint(
            {
              x: (112 * object.scale) / Math.SQRT2,
              y: (112 * object.scale) / Math.SQRT2,
            },
            object.position,
            object.angle,
          );
          const mirror: Mirror = {
            id: object.id,
            center: object.position,
            angleDeg: object.angle,
            length: 112 * object.scale,
          };
          const [a, b] = mirrorEndpoints(mirror);
          const prismPoints = workshopPrismPoints(object);
          return (
            <g
              key={object.id}
              className={styles.draggable}
              tabIndex={0}
              role="application"
              aria-label={`${object.optic} ${objectIndex + 1}, rotated ${Math.round(object.angle)} degrees and scaled to ${Math.round(object.scale * 100)} percent. Arrow keys move, bracket keys rotate, minus and plus keys resize.`}
              onFocus={() => onSelect(object.id)}
              onKeyDown={(event) => {
                const move = event.shiftKey ? 16 : 6;
                if (event.key.startsWith('Arrow')) {
                  event.preventDefault();
                  onInteractionStart();
                  onChangeObject(object.id, {
                    position: {
                      x: Math.max(
                        155,
                        Math.min(
                          690,
                          object.position.x +
                            (event.key === 'ArrowLeft'
                              ? -move
                              : event.key === 'ArrowRight'
                                ? move
                                : 0),
                        ),
                      ),
                      y: Math.max(
                        75,
                        Math.min(
                          285,
                          object.position.y +
                            (event.key === 'ArrowUp'
                              ? -move
                              : event.key === 'ArrowDown'
                                ? move
                                : 0),
                        ),
                      ),
                    },
                  });
                }
                if (event.key === '[' || event.key === ']') {
                  event.preventDefault();
                  onInteractionStart();
                  const period = object.optic === 'mirror' ? 180 : 360;
                  onChangeObject(object.id, {
                    angle:
                      (object.angle + (event.key === '[' ? -3 : 3) + period) %
                      period,
                  });
                }
                if (
                  event.key === '-' ||
                  event.key === '=' ||
                  event.key === '+'
                ) {
                  event.preventDefault();
                  onInteractionStart();
                  onChangeObject(object.id, {
                    scale: Math.max(
                      0.45,
                      Math.min(
                        1.35,
                        object.scale + (event.key === '-' ? -0.05 : 0.05),
                      ),
                    ),
                  });
                }
              }}
            >
              {selected && (
                <circle
                  cx={object.position.x}
                  cy={object.position.y}
                  r={62 * object.scale + 15}
                  className={styles.selectedObjectRing}
                />
              )}
              {object.optic === 'mirror' && (
                <>
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    className={styles.mirrorBacking}
                  />
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    className={styles.mirror}
                  />
                </>
              )}
              {object.optic === 'prism' && (
                <polygon
                  points={prismPoints
                    .map((point) => `${point.x},${point.y}`)
                    .join(' ')}
                  className={styles.prism}
                />
              )}
              {object.optic === 'lens' && (
                <path
                  d="M0 -68 Q34 0 0 68 Q-34 0 0 -68"
                  transform={`translate(${object.position.x} ${object.position.y}) rotate(${object.angle}) scale(${object.scale})`}
                  className={styles.lens}
                />
              )}
              {object.optic === 'material' && (
                <rect
                  x={-40 * object.scale}
                  y={-67 * object.scale}
                  width={80 * object.scale}
                  height={134 * object.scale}
                  rx="10"
                  transform={`translate(${object.position.x} ${object.position.y}) rotate(${object.angle})`}
                  className={`${styles.sample} ${styles[object.material.replace('-', '')]}`}
                />
              )}
              <circle
                cx={object.position.x}
                cy={object.position.y}
                r="54"
                className={styles.objectMoveTarget}
                onPointerDown={(event) => {
                  onSelect(object.id);
                  beginPointer(event, object.id, 'move', object.position);
                }}
              />
              {selected && (
                <>
                  <line
                    x1={object.position.x}
                    y1={object.position.y}
                    x2={rotateHandle.x}
                    y2={rotateHandle.y}
                    className={styles.handleStem}
                  />
                  <circle
                    cx={rotateHandle.x}
                    cy={rotateHandle.y}
                    r="54"
                    className={styles.rotationHitTarget}
                    onPointerDown={(event) =>
                      beginPointer(event, object.id, 'rotate', object.position)
                    }
                  />
                  <circle
                    cx={rotateHandle.x}
                    cy={rotateHandle.y}
                    r="9"
                    className={styles.rotationKnob}
                  />
                  <line
                    x1={object.position.x}
                    y1={object.position.y}
                    x2={scaleHandle.x}
                    y2={scaleHandle.y}
                    className={styles.scaleStem}
                  />
                  <circle
                    cx={scaleHandle.x}
                    cy={scaleHandle.y}
                    r="54"
                    className={styles.scaleHitTarget}
                    onPointerDown={(event) =>
                      beginPointer(event, object.id, 'scale', object.position)
                    }
                  />
                  <rect
                    x={scaleHandle.x - 8}
                    y={scaleHandle.y - 8}
                    width="16"
                    height="16"
                    rx="4"
                    className={styles.scaleKnob}
                  />
                </>
              )}
              {showNormal && object.optic === 'mirror' && (
                <line
                  x1={
                    object.position.x -
                    Math.sin((object.angle * Math.PI) / 180) * 82
                  }
                  y1={
                    object.position.y +
                    Math.cos((object.angle * Math.PI) / 180) * 82
                  }
                  x2={
                    object.position.x +
                    Math.sin((object.angle * Math.PI) / 180) * 82
                  }
                  y2={
                    object.position.y -
                    Math.cos((object.angle * Math.PI) / 180) * 82
                  }
                  className={styles.normal}
                />
              )}
              {showAngles && selected && (
                <text
                  x={object.position.x + 34}
                  y={object.position.y - 77}
                  className={styles.angleText}
                >
                  {Math.round(object.angle)}°
                </text>
              )}
              {showLabels && (
                <text
                  x={object.position.x}
                  y={object.position.y + 72 * object.scale + 18}
                >
                  {object.optic} {objectIndex + 1}
                </text>
              )}
            </g>
          );
        })}
        <g className={styles.stageDock}>
          <rect x="18" y="340" width="724" height="48" rx="16" />
          <text x="76" y="369">
            ADD
          </text>
          {(['mirror', 'prism', 'lens', 'material'] as Optic[]).map(
            (optic, index) => {
              const x = 146 + index * 132;
              return (
                <g
                  key={optic}
                  tabIndex={0}
                  // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- This focusable SVG group cannot contain an HTML control.
                  role="button"
                  aria-disabled={objects.length >= 8}
                  aria-label={`Add ${optic} to the stage`}
                  className={styles.dockButton}
                  onClick={() => onAddObject(optic)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onAddObject(optic);
                    }
                  }}
                >
                  <rect x={x - 48} y="346" width="112" height="36" rx="11" />
                  <g className={styles.markerIcon}>
                    {optic === 'mirror' ? (
                      <MirrorIcon x={x - 34} y="355" size={15} />
                    ) : optic === 'prism' ? (
                      <PrismIcon x={x - 34} y="355" size={15} />
                    ) : optic === 'lens' ? (
                      <LensIcon x={x - 34} y="355" size={15} />
                    ) : (
                      <MaterialSampleIcon x={x - 34} y="355" size={15} />
                    )}
                  </g>
                  <text x={x + 20} y="369">
                    {optic}
                  </text>
                </g>
              );
            },
          )}
        </g>
      </svg>
    </LightStage>
  );
}

export function LegacyWorkshopStage({
  optic,
  color,
  angle,
  position,
  material,
  beamOn,
  showNormal,
  showAngles,
  showLabels,
  onDragStart,
  onDrag,
  onDragEnd,
  onRotate,
}: {
  optic: Optic;
  color: LightColor;
  angle: number;
  position: Point;
  material: MaterialId;
  beamOn: boolean;
  showNormal: boolean;
  showAngles: boolean;
  showLabels: boolean;
  onDragStart: () => void;
  onDrag: (point: Point) => void;
  onDragEnd: () => void;
  onRotate: (delta: number) => void;
}) {
  const activePointer = useRef<number | null>(null);
  const incoming = directionBetween({ x: 65, y: 220 }, position);
  const mirror: Mirror = {
    id: 'workshop',
    center: position,
    angleDeg: angle,
    length: 120,
  };
  const outgoing = reflect(incoming, mirrorNormal(mirror));
  const end = {
    x: position.x + outgoing.x * 520,
    y: position.y + outgoing.y * 520,
  };
  const [a, b] = mirrorEndpoints(mirror);
  const dispersion = prismSpread(40);
  const dragPoint = (event: React.PointerEvent<SVGElement>) => {
    const svg = event.currentTarget.ownerSVGElement ?? event.currentTarget;
    const rect = svg.getBoundingClientRect();
    onDrag({
      x: Math.max(
        180,
        Math.min(620, ((event.clientX - rect.left) * 760) / rect.width),
      ),
      y: Math.max(
        70,
        Math.min(330, ((event.clientY - rect.top) * 400) / rect.height),
      ),
    });
  };
  return (
    <LightStage>
      <svg
        viewBox="0 0 760 400"
        aria-label={workshopDescription(optic, color, material, angle).detail}
        onPointerMove={(event) => {
          if (activePointer.current === event.pointerId) dragPoint(event);
        }}
        onPointerUp={(event) => {
          if (activePointer.current !== event.pointerId) return;
          activePointer.current = null;
          onDragEnd();
        }}
        onPointerCancel={(event) => {
          if (activePointer.current !== event.pointerId) return;
          activePointer.current = null;
          onDragEnd();
        }}
      >
        <rect width="760" height="400" rx="24" className={styles.stageRoom} />
        <g className={styles.source}>
          <circle cx="65" cy="220" r="25" />
          <g className={styles.markerIcon}>
            <LightSourceIcon x="53" y="208" size={24} />
          </g>
          {showLabels && (
            <text x="65" y="265">
              source
            </text>
          )}
        </g>
        {beamOn && (
          <line
            x1="90"
            y1="220"
            x2={position.x}
            y2={position.y}
            className={
              color === 'white' ? styles.whiteBeam : styles.spectrumRay
            }
            style={color === 'white' ? undefined : { stroke: color }}
          />
        )}
        <g
          className={styles.draggable}
          tabIndex={0}
          role="application"
          aria-label={`${optic}, rotated ${angle} degrees. Use arrow keys to move and bracket keys to rotate.`}
          onKeyDown={(event) => {
            if (
              ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(
                event.key,
              )
            ) {
              event.preventDefault();
              onDragStart();
              if (event.key === 'ArrowLeft')
                onDrag({ x: position.x - 10, y: position.y });
              if (event.key === 'ArrowRight')
                onDrag({ x: position.x + 10, y: position.y });
              if (event.key === 'ArrowUp')
                onDrag({ x: position.x, y: position.y - 10 });
              if (event.key === 'ArrowDown')
                onDrag({ x: position.x, y: position.y + 10 });
              onDragEnd();
            }
            if (event.key === '[') onRotate(-5);
            if (event.key === ']') onRotate(5);
          }}
          onPointerDown={(event) => {
            event.preventDefault();
            activePointer.current = event.pointerId;
            event.currentTarget.setPointerCapture(event.pointerId);
            onDragStart();
            dragPoint(event);
          }}
        >
          <circle
            cx={position.x}
            cy={position.y}
            r="94"
            className={styles.dragTarget}
          />
          {optic === 'mirror' && (
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              className={styles.mirror}
            />
          )}{' '}
          {optic === 'prism' && (
            <polygon
              points={`${position.x - 58},${position.y + 60} ${position.x},${position.y - 70} ${position.x + 58},${position.y + 60}`}
              className={styles.prism}
            />
          )}{' '}
          {optic === 'lens' && (
            <path
              d={`M ${position.x} ${position.y - 78} Q ${position.x + 38} ${position.y} ${position.x} ${position.y + 78} Q ${position.x - 38} ${position.y} ${position.x} ${position.y - 78}`}
              className={styles.lens}
            />
          )}{' '}
          {optic === 'material' && (
            <rect
              x={position.x - 44}
              y={position.y - 80}
              width="88"
              height="160"
              rx="12"
              className={`${styles.sample} ${styles[material.replace('-', '')]}`}
            />
          )}
          <circle
            cx={position.x}
            cy={position.y}
            r="8"
            className={styles.mirrorHandle}
          />
          <g className={styles.dragCallout}>
            <rect
              x={position.x - 42}
              y={position.y - 112}
              width="84"
              height="25"
              rx="12"
            />
            <text x={position.x} y={position.y - 95}>
              DRAG ME
            </text>
          </g>
        </g>
        {showNormal && (
          <line
            x1={position.x - Math.sin((angle * Math.PI) / 180) * 85}
            y1={position.y + Math.cos((angle * Math.PI) / 180) * 85}
            x2={position.x + Math.sin((angle * Math.PI) / 180) * 85}
            y2={position.y - Math.cos((angle * Math.PI) / 180) * 85}
            className={styles.normal}
          />
        )}{' '}
        {beamOn && optic === 'mirror' && (
          <line
            x1={position.x}
            y1={position.y}
            x2={end.x}
            y2={end.y}
            className={
              color === 'white' ? styles.whiteBeam : styles.spectrumRay
            }
            style={color === 'white' ? undefined : { stroke: color }}
          />
        )}
        {beamOn &&
          optic === 'prism' &&
          (color === 'white' ? (
            dispersion.map((ray, index) => (
              <line
                key={ray.color}
                x1={position.x + 35}
                y1={position.y}
                x2="720"
                y2={145 + index * 62}
                className={styles.spectrumRay}
                style={{ stroke: ray.color }}
              />
            ))
          ) : (
            <line
              x1={position.x + 35}
              y1={position.y}
              x2="720"
              y2={position.y + 35}
              className={styles.spectrumRay}
              style={{ stroke: color }}
            />
          ))}
        {beamOn &&
          optic === 'lens' &&
          [-42, 0, 42].map((offset) => (
            <g key={offset}>
              <line
                x1="90"
                y1={220 + offset}
                x2={position.x}
                y2={position.y + offset / 2}
                className={styles.beamLine}
              />
              <line
                x1={position.x}
                y1={position.y + offset / 2}
                x2="680"
                y2={position.y}
                className={styles.beamLine}
              />
            </g>
          ))}
        {beamOn &&
          optic === 'material' &&
          describeMaterial(material).transmission > 0 && (
            <line
              x1={position.x + 44}
              y1={position.y}
              x2="710"
              y2={position.y}
              className={
                material === 'frosted-glass'
                  ? styles.scatteredBeam
                  : styles.beamLine
              }
              style={{ opacity: describeMaterial(material).transmission }}
            />
          )}
        {showAngles && (
          <text
            x={position.x + 30}
            y={position.y - 90}
            className={styles.angleText}
          >
            {angle}°
          </text>
        )}
        {showLabels && (
          <text x={position.x} y={position.y + 112}>
            {optic}
          </text>
        )}
      </svg>
    </LightStage>
  );
}

function normalAngle(ray: Point, normal: Point) {
  return Math.round(
    (Math.acos(Math.min(1, Math.abs(ray.x * normal.x + ray.y * normal.y))) *
      180) /
      Math.PI,
  );
}

function workshopDescription(
  optic: Optic,
  color: LightColor,
  material: MaterialId,
  angle: number,
) {
  if (optic === 'mirror')
    return {
      term: 'Reflection',
      title: 'The beam bounces',
      summary: 'Turn the mirror and compare the incoming and outgoing paths.',
      detail: `The mirror is at ${angle}° from horizontal. The angles on either side of the normal are equal.`,
    };
  if (optic === 'prism')
    return color === 'white'
      ? {
          term: 'Dispersion',
          title: 'Glass bends different colors differently',
          summary:
            'A prism bends each part of white light by a slightly different amount.',
          detail:
            'The model tracks red, green and blue sample rays. Sunlight contains a continuous range of visible wavelengths.',
        }
      : {
          term: 'Refraction',
          title: `${color} light stays ${color}`,
          summary: 'A single-color beam bends but does not become a rainbow.',
          detail: `The ${color} ray changes direction as it crosses glass, but a prism cannot add colors that were not in the source.`,
        };
  if (optic === 'lens')
    return {
      term: 'Focus',
      title: 'A convex lens gathers light',
      summary: 'Parallel rays near the axis converge at a focus.',
      detail:
        'Aim through the center of this ideal thin lens. That ray goes straight. Nearby parallel rays bend toward a common focus.',
    };
  const outcome = describeMaterial(material);
  return {
    term: outcome.term,
    title: `${outcome.term} material`,
    summary: outcome.summary,
    detail: `${outcome.summary} Transparent does not mean invisible: even clear glass reflects and absorbs a small amount.`,
  };
}

function rayTint(color: LightColor) {
  return {
    red: '#ff514c',
    green: '#45ff85',
    blue: '#579aff',
    white: '#fff9ce',
  }[color];
}

const swatches = [
  { name: 'Sunshine', rgb: [100, 100, 0] },
  { name: 'Lagoon', rgb: [0, 100, 100] },
  { name: 'Orchid', rgb: [100, 0, 100] },
  { name: 'Apricot', rgb: [100, 60, 20] },
  { name: 'Moonlight', rgb: [100, 100, 100] },
];
const lightMix = (levels: number[]) =>
  'rgb(' + levels.map((level) => level + '%').join(' ') + ')';

function ColorCatcher() {
  const restored = useSetup('mix');
  const [idea, setIdea] = useState('');
  const [round, setRound] = useState(restored?.round ?? 0);
  const [levels, setLevels] = useState(restored?.levels ?? [100, 0, 0]);
  const [hint, setHint] = useState(false);
  const goal = swatches[round];
  const gap = levels.map((v, i) => goal.rgb[i] - v);
  const matched = gap.every((v) => v === 0);
  const names = ['Red', 'Green', 'Blue'];
  const progress = Math.round(
    100 - gap.reduce((sum, n) => sum + Math.abs(n), 0) / 3,
  );
  return (
    <>
      <ReplayGuide current={{ kind: 'mix', round, levels }} />
      <section data-live-workspace className="color-catcher">
        <div>
          <p className="font-bold text-cyan-200">
            Color {round + 1} of {swatches.length}
          </p>
          <h2>Catch {goal.name}</h2>
          <p>
            Slide the three lights. Where they overlap, their colors add
            together.
          </p>
          <svg viewBox="0 0 400 262">
            <title>
              {names
                .map((name, i) => name + ' ' + levels[i] + ' percent')
                .join(', ')}
            </title>
            <rect width="400" height="262" rx="22" fill="#000" />
            {[
              [200, 91],
              [148, 166],
              [252, 166],
            ].map(([x, y], i) => (
              <circle
                key={i}
                cx={x}
                cy={y}
                r="82"
                stroke="#ffffff40"
                style={{ mixBlendMode: 'screen' }}
                fill={lightMix(levels.map((v, j) => (i === j ? v : 0)))}
              />
            ))}
          </svg>
        </div>
        <div>
          <LiveStage
            lab="mix"
            compact={
              <div className="live-colors">
                {[goal.rgb, levels].map((rgb, i) => (
                  <span key={i}>
                    <i style={{ background: lightMix(rgb) }} />
                    {i ? 'Your mix' : 'Target'}
                  </span>
                ))}
              </div>
            }
          >
            <div className="mix-pair">
              {[goal.rgb, levels].map((values, i) => (
                <div key={i}>
                  <span style={{ background: lightMix(values) }} />
                  {i ? 'Your mix' : 'Target'}
                </div>
              ))}
            </div>
          </LiveStage>
          <Predict
            prompt="Which beams will make this color?"
            value={idea}
            onChange={setIdea}
          />
          {names.map((name, i) => (
            <label key={name}>
              {name} · {levels[i]}%
              <input
                aria-label={name + ' light'}
                aria-valuetext={levels[i] + ' percent'}
                type="range"
                min="0"
                max="100"
                step="10"
                value={levels[i]}
                style={{
                  accentColor: rayTint(name.toLowerCase() as LightColor),
                }}
                onChange={(event) =>
                  setLevels(
                    levels.map((v, j) =>
                      i === j ? Number(event.target.value) : v,
                    ),
                  )
                }
              />
            </label>
          ))}
          <output>
            {matched
              ? round === 4
                ? 'All five caught! Equal full beams make white.'
                : 'Perfect match! You caught ' + goal.name + '.'
              : progress + '% match'}
          </output>
          {hint && !matched && (
            <p>
              {gap
                .map((v, i) =>
                  v
                    ? (v > 0 ? 'Raise ' : 'Lower ') + names[i]
                    : names[i] + ' is right',
                )
                .join(' · ')}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-3">
            <Button
              variant="outline"
              disabled={matched}
              onClick={() => setHint(!hint)}
            >
              {hint ? 'Hide hint' : 'Get a hint'}
            </Button>
            <Button
              disabled={!matched}
              onClick={() => {
                setIdea('');
                setRound((round + 1) % swatches.length);
                setLevels([100, 0, 0]);
                setHint(false);
              }}
            >
              {round === 4 ? 'Play again' : 'Next color'}
            </Button>
          </div>
          {
            <SaveExperimentButton
              className="mt-3"
              experiment={{
                lab: 'light',
                setup: { kind: 'mix', round, levels },
                title: 'Color Catcher · ' + goal.name,
                question: 'Which light levels match the target?',
                prediction: idea,
                result: !matched
                  ? progress + '% match with ' + goal.name
                  : 'Matched ' + goal.name + ' with additive light.',
                details: Object.fromEntries(
                  names.map((name, i) => [name, levels[i] + '%']),
                ),
              }}
            />
          }
        </div>
      </section>
    </>
  );
}
