'use client';

import { useRef, useState } from 'react';
import {
  Atom,
  BookOpen,
  CheckCircle2,
  Eye,
  FlaskConical,
  Glasses,
  Lightbulb,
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

import { SaveExperimentButton } from '@/components/save-experiment-button';
import { StaticLink } from '@/components/static-link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  describeMaterial,
  directionBetween,
  mirrorEndpoints,
  mirrorNormal,
  prismSpread,
  reflect,
  traceReflections,
  type LightColor,
  type LightObstacle,
  type Mirror,
  type Point,
} from '@/lib/light';

import styles from './light-lab.module.css';

type Mode = 'starter' | 'expanded';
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
    prompt: 'Move the toy toward the flashlight and compare its shadow.',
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
  const [mode, setMode] = useState<Mode>('starter');
  const [missionIndex, setMissionIndex] = useState(0);
  const [prediction, setPrediction] = useState<number | null>(null);
  const [hasRun, setHasRun] = useState(false);
  const [mirrorAngles, setMirrorAngles] = useState<[number, number]>([150, 44]);
  const [shadowPosition, setShadowPosition] = useState(55);
  const [material, setMaterial] = useState<MaterialId>('clear-glass');
  const [starterColor, setStarterColor] = useState<LightColor>('white');
  const [showLabels, setShowLabels] = useState(true);
  const [showPaths, setShowPaths] = useState(true);
  const mission = MISSIONS[missionIndex];

  const resetMission = (nextIndex = missionIndex) => {
    setMissionIndex(nextIndex);
    setPrediction(null);
    setHasRun(false);
    setMirrorAngles(startingMirrorAngles(MISSIONS[nextIndex].id));
    setShadowPosition(55);
    setMaterial('clear-glass');
    setStarterColor('white');
  };

  const result = getStarterResult({
    mission: mission.id,
    prediction,
    mirrorAngles,
    shadowPosition,
    material,
    starterColor,
  });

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
            onClick={() => setMode('starter')}
          >
            <span>A</span>
            <div>
              <strong>Guided Light Missions</strong>
              <small>Predict · shine · discover</small>
            </div>
            <Badge>Starter</Badge>
          </button>
          <button
            className={mode === 'expanded' ? styles.activeExpanded : ''}
            onClick={() => setMode('expanded')}
          >
            <span>B</span>
            <div>
              <strong>Optics Workshop</strong>
              <small>Build your own light path</small>
            </div>
            <Badge>Expanded</Badge>
          </button>
        </div>

        {mode === 'starter' ? (
          <section aria-label="Guided light missions">
            <div className={styles.missionRail}>
              {MISSIONS.map((item, index) => (
                <button
                  key={item.id}
                  className={
                    index === missionIndex ? styles.currentMission : ''
                  }
                  onClick={() => resetMission(index)}
                >
                  <span>{index + 1}</span>
                  <strong>{item.title}</strong>
                  <small>{item.short}</small>
                </button>
              ))}
            </div>

            <div className={styles.workbench}>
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
                  <StarterStage
                    mission={mission.id}
                    mirrorAngles={mirrorAngles}
                    shadowPosition={shadowPosition}
                    material={material}
                    lightColor={starterColor}
                    beamOn={hasRun && showPaths}
                    showLabels={showLabels}
                    success={hasRun && result.success}
                  />
                  <StarterControls
                    mission={mission.id}
                    mirrorAngles={mirrorAngles}
                    setMirrorAngles={(angles) => {
                      setMirrorAngles(angles);
                    }}
                    shadowPosition={shadowPosition}
                    setShadowPosition={(value) => {
                      setShadowPosition(value);
                      setHasRun(false);
                    }}
                    material={material}
                    setMaterial={(value) => {
                      setMaterial(value);
                      setHasRun(false);
                    }}
                    lightColor={starterColor}
                    setLightColor={(value) => {
                      setStarterColor(value);
                      setHasRun(false);
                    }}
                  />
                </CardContent>
              </Card>

              <aside className={styles.sideColumn}>
                <Card className={styles.predictionCard}>
                  <CardContent>
                    <span className={styles.eyebrow}>
                      First, make a prediction
                    </span>
                    <h3>What will the light do?</h3>
                    <div className={styles.predictions}>
                      {mission.predictions.map((choice, index) => (
                        <button
                          key={choice}
                          aria-pressed={prediction === index}
                          onClick={() => {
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
                      disabled={prediction === null}
                      onClick={() => setHasRun(true)}
                    >
                      <Play /> Shine light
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
                          Choose a prediction, adjust the experiment, then shine
                          the light.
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
                  saveKey={`${mission.id}-${prediction}-${mirrorAngles.join('-')}-${shadowPosition}-${material}-${starterColor}-${hasRun}`}
                  experiment={{
                    lab: 'light',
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
                      'Mirror angles': `${mirrorAngles[0]}°, ${mirrorAngles[1]}°`,
                      Material:
                        MATERIALS.find((item) => item.id === material)?.label ??
                        material,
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

function StarterControls({
  mission,
  mirrorAngles,
  setMirrorAngles,
  shadowPosition,
  setShadowPosition,
  material,
  setMaterial,
  lightColor,
  setLightColor,
}: {
  mission: MissionId;
  mirrorAngles: [number, number];
  setMirrorAngles: (value: [number, number]) => void;
  shadowPosition: number;
  setShadowPosition: (value: number) => void;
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
    const count = mission === 'target' ? 1 : 2;
    return (
      <div className={styles.controlStrip}>
        {Array.from({ length: count }, (_, index) => {
          const changeAngle = (nextAngle: number) => {
            const next: [number, number] = [...mirrorAngles];
            next[index] = (nextAngle + 180) % 180;
            setMirrorAngles(next);
          };
          return (
            <div className={styles.mirrorControl} key={index}>
              <label>
                <span>
                  Turn Mirror {index + 1}{' '}
                  <strong>{mirrorAngles[index]}°</strong>
                </span>
                <small>Watch where the reflected beam points.</small>
                <input
                  type="range"
                  min="0"
                  max="179"
                  value={mirrorAngles[index]}
                  aria-label={`Turn Mirror ${index + 1}`}
                  onChange={(event) => changeAngle(Number(event.target.value))}
                />
              </label>
              <div className={styles.nudgeButtons}>
                <button onClick={() => changeAngle(mirrorAngles[index] - 5)}>
                  ↶ Turn left
                </button>
                <button onClick={() => changeAngle(mirrorAngles[index] + 5)}>
                  Turn right ↷
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  }
  if (mission === 'shadow') {
    return (
      <div className={styles.controlStrip}>
        <label>
          <span>
            Toy position{' '}
            <strong>
              {shadowPosition < 45 ? 'Near the light' : 'Near the screen'}
            </strong>
          </span>
          <input
            type="range"
            min="20"
            max="80"
            value={shadowPosition}
            onChange={(event) => setShadowPosition(Number(event.target.value))}
          />
        </label>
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

function StarterStage({
  mission,
  mirrorAngles,
  shadowPosition,
  material,
  lightColor,
  beamOn,
  showLabels,
  success,
}: {
  mission: MissionId;
  mirrorAngles: [number, number];
  shadowPosition: number;
  material: MaterialId;
  lightColor: LightColor;
  beamOn: boolean;
  showLabels: boolean;
  success: boolean;
}) {
  if (mission === 'shadow')
    return (
      <ShadowStage
        position={shadowPosition}
        beamOn={beamOn}
        showLabels={showLabels}
      />
    );
  if (mission === 'materials')
    return (
      <MaterialStage
        material={material}
        beamOn={beamOn}
        showLabels={showLabels}
      />
    );
  if (mission === 'rainbow')
    return (
      <PrismStage color={lightColor} beamOn={beamOn} showLabels={showLabels} />
    );
  if (mission === 'vision')
    return <VisionStage beamOn={beamOn} showLabels={showLabels} />;
  return (
    <MirrorStage
      mission={mission}
      angles={mirrorAngles}
      beamOn={beamOn}
      showLabels={showLabels}
      success={success}
    />
  );
}

function MirrorStage({
  mission,
  angles,
  beamOn,
  showLabels,
  success,
}: {
  mission: MissionId;
  angles: [number, number];
  beamOn: boolean;
  showLabels: boolean;
  success: boolean;
}) {
  const scene = getGuidedScene(mission, angles);
  const trace = traceReflections(scene);
  const firstDirection = directionBetween(
    scene.source,
    scene.mirrors[0].center,
  );
  const targetIsHit = beamOn && trace.success && success;
  return (
    <div className={styles.stage}>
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
          <circle cx={scene.source.x} cy={scene.source.y} r="24" />
          <SunMedium x={scene.source.x - 12} y={scene.source.y - 12} />
          {showLabels && (
            <text x={scene.source.x} y={scene.source.y + 44}>
              START · flashlight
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
          return (
            <g key={mirror.id}>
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
              {showLabels && (
                <text x={mirror.center.x} y={mirror.center.y + 78}>
                  mirror {index + 1}
                </text>
              )}
            </g>
          );
        })}
        <g className={targetIsHit ? styles.targetHit : styles.target}>
          <circle cx={scene.target.x} cy={scene.target.y} r="27" />
          <Target x={scene.target.x - 13} y={scene.target.y - 13} />
          {showLabels && (
            <text x={scene.target.x} y={scene.target.y + 48}>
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
    </div>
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
  beamOn,
  showLabels,
}: {
  position: number;
  beamOn: boolean;
  showLabels: boolean;
}) {
  const objectX = 130 + position * 4.4;
  const shadowHeight = 190 - position * 1.25;
  return (
    <div className={styles.stage}>
      <svg
        viewBox="0 0 760 400"
        aria-label="A flashlight, toy, screen and changing shadow"
      >
        <rect width="760" height="400" rx="24" className={styles.stageRoom} />
        <g className={styles.source}>
          <circle cx="70" cy="200" r="25" />
          <SunMedium x="58" y="188" />
        </g>
        {beamOn && (
          <path
            d={`M 92 186 L 690 ${200 - shadowHeight / 2} L 690 ${200 + shadowHeight / 2} L 92 214 Z`}
            className={styles.flashlightCone}
          />
        )}
        <rect
          x={objectX}
          y="148"
          width="30"
          height="104"
          rx="14"
          className={styles.blocker}
        />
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
            <text x="70" y="245">
              flashlight
            </text>
            <text x={objectX + 15} y="278">
              toy
            </text>
            <text x="697" y="368">
              screen
            </text>
          </>
        )}
      </svg>
    </div>
  );
}

function MaterialStage({
  material,
  beamOn,
  showLabels,
}: {
  material: MaterialId;
  beamOn: boolean;
  showLabels: boolean;
}) {
  const outcome = describeMaterial(material);
  return (
    <div className={styles.stage}>
      <svg
        viewBox="0 0 760 400"
        aria-label={`${outcome.term} material: ${outcome.summary}`}
      >
        <rect width="760" height="400" rx="24" className={styles.stageRoom} />
        <g className={styles.source}>
          <circle cx="80" cy="200" r="25" />
          <SunMedium x="68" y="188" />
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
            {outcome.transmission > 0 && (
              <line
                x1="426"
                y1="200"
                x2="700"
                y2="200"
                className={
                  material === 'frosted-glass'
                    ? styles.scatteredBeam
                    : styles.beamLine
                }
                style={{ opacity: outcome.transmission }}
              />
            )}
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
            <text x="600" y="175">
              {beamOn ? outcome.term : 'What will happen?'}
            </text>
          </>
        )}
      </svg>
    </div>
  );
}

function PrismStage({
  color,
  beamOn,
  showLabels,
}: {
  color: LightColor;
  beamOn: boolean;
  showLabels: boolean;
}) {
  const rays =
    color === 'white'
      ? (['red', 'green', 'blue'] as const)
      : ([color] as const);
  return (
    <div className={styles.stage}>
      <svg
        viewBox="0 0 760 400"
        aria-label={
          color === 'white'
            ? 'White light splitting into a spectrum in a prism'
            : `${color} light bending through a prism without making a rainbow`
        }
      >
        <rect width="760" height="400" rx="24" className={styles.stageRoom} />
        <g className={styles.source}>
          <circle cx="70" cy="210" r="25" />
          <SunMedium x="58" y="198" />
        </g>
        <polygon points="335,310 430,80 525,310" className={styles.prism} />
        <rect
          x="690"
          y="55"
          width="14"
          height="290"
          rx="7"
          className={styles.screen}
        />
        {beamOn && (
          <>
            <line
              x1="94"
              y1="210"
              x2="391"
              y2="210"
              className={styles.whiteBeam}
            />
            {rays.map((ray, index) => (
              <line
                key={ray}
                x1="468"
                y1="210"
                x2="692"
                y2={color === 'white' ? 154 + index * 52 : 210}
                className={styles.spectrumRay}
                style={{ stroke: ray }}
              />
            ))}
          </>
        )}
        {showLabels && (
          <>
            <text x="70" y="255">
              {color === 'white' ? 'white light' : `${color} laser`}
            </text>
            <text x="430" y="350">
              glass prism
            </text>
            <text x="697" y="368">
              screen
            </text>
          </>
        )}
      </svg>
    </div>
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
    <div className={styles.stage}>
      <svg
        viewBox="0 0 760 400"
        aria-label="Light traveling from a lamp to a toy and then into an eye"
      >
        <rect width="760" height="400" rx="24" className={styles.stageRoom} />
        <g className={styles.source}>
          <circle cx="90" cy="105" r="28" />
          <Lightbulb x="76" y="91" />
        </g>
        <g className={styles.toy}>
          <circle cx="370" cy="230" r="42" />
          <Sparkles x="356" y="216" />
        </g>
        <g className={styles.eye}>
          <ellipse cx="665" cy="115" rx="47" ry="28" />
          <circle cx="665" cy="115" r="12" />
        </g>
        {beamOn && (
          <g className={styles.beam}>
            <line x1="110" y1="120" x2="350" y2="212" />
            <line x1="390" y1="210" x2="620" y2="125" />
          </g>
        )}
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
    </div>
  );
}

function getStarterResult({
  mission,
  prediction,
  mirrorAngles,
  shadowPosition,
  material,
  starterColor,
}: {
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
        ? 'The real ray path crosses the target. Your mirror redirected the light into it.'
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
    const expectedForSource = starterColor === 'white' ? expected : 0;
    const success = prediction === expectedForSource;
    return {
      success,
      title:
        starterColor === 'white' ? 'A spectrum appears' : 'One color bends',
      message:
        starterColor === 'white'
          ? 'The prism separated colors already present in white light.'
          : `The ${starterColor} beam bent, but it stayed ${starterColor}. A single-color laser cannot make a full rainbow.`,
    };
  }
  if (mission === 'shadow') {
    const actual = shadowPosition < 45 ? 0 : 1;
    return {
      success: prediction === actual,
      title: shadowPosition < 45 ? 'A bigger shadow' : 'A smaller shadow',
      message:
        shadowPosition < 45
          ? 'Near the light, the toy blocks a wider part of the spreading beam.'
          : 'Near the screen, the toy blocks a narrower part of the spreading beam.',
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
  const [optic, setOptic] = useState<Optic>('mirror');
  const [sourceColor, setSourceColor] = useState<LightColor>('white');
  const [angle, setAngle] = useState(38);
  const [position, setPosition] = useState<Point>({ x: 385, y: 205 });
  const [beamOn, setBeamOn] = useState(true);
  const [showNormal, setShowNormal] = useState(false);
  const [showAngles, setShowAngles] = useState(false);
  const [material, setMaterial] = useState<MaterialId>('clear-glass');
  const [previous, setPrevious] = useState<{
    angle: number;
    position: Point;
  } | null>(null);
  const dragging = useRef(false);
  const description = workshopDescription(optic, sourceColor, material, angle);
  const remember = () => setPrevious({ angle, position });
  const reset = () => {
    setAngle(38);
    setPosition({ x: 385, y: 205 });
    setOptic('mirror');
    setSourceColor('white');
    setBeamOn(true);
  };
  return (
    <section className={styles.workshop} aria-label="Optics Workshop">
      <div className={styles.workshopIntro}>
        <div>
          <Badge>Optics Workshop</Badge>
          <h2>Invent your own light path</h2>
          <p>
            Drag the selected optic, rotate it, and compare what mirrors,
            prisms, lenses and materials do.
          </p>
        </div>
        <span>
          <Move /> Drag objects directly on the stage
        </span>
      </div>
      <div className={styles.workbench}>
        <Card className={styles.stageCard}>
          <CardContent>
            <div className={styles.stageHeading}>
              <div>
                <span className={styles.eyebrow}>Open experiment</span>
                <h3>{description.title}</h3>
                <p>{description.summary}</p>
              </div>
              <div className={styles.stageToggles}>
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
            <WorkshopStage
              optic={optic}
              color={sourceColor}
              angle={angle}
              position={position}
              material={material}
              beamOn={beamOn}
              showNormal={showNormal}
              showAngles={showAngles}
              showLabels={showLabels}
              onDragStart={() => {
                remember();
                dragging.current = true;
              }}
              onDrag={(point) => {
                if (dragging.current) setPosition(point);
              }}
              onDragEnd={() => {
                dragging.current = false;
              }}
              onRotate={(delta) => {
                remember();
                setAngle((value) => (value + delta + 180) % 180);
              }}
            />
            <div className={styles.workshopActions}>
              <Button onClick={() => setBeamOn(!beamOn)}>
                <Play /> {beamOn ? 'Turn beam off' : 'Shine light'}
              </Button>
              <Button
                variant="outline"
                disabled={!previous}
                onClick={() => {
                  if (previous) {
                    setAngle(previous.angle);
                    setPosition(previous.position);
                    setPrevious(null);
                  }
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
              <h3>Choose an optic</h3>
              <div className={styles.opticGrid}>
                {(['mirror', 'prism', 'lens', 'material'] as Optic[]).map(
                  (item) => (
                    <button
                      key={item}
                      aria-pressed={optic === item}
                      onClick={() => {
                        setOptic(item);
                        setPrevious(null);
                      }}
                    >
                      {item === 'mirror' ? (
                        <Sparkles />
                      ) : item === 'prism' ? (
                        <Triangle />
                      ) : item === 'lens' ? (
                        <Eye />
                      ) : (
                        <ShieldCheck />
                      )}
                      <span>{item}</span>
                    </button>
                  ),
                )}
              </div>
              <label>
                <span>
                  Rotation <strong>{angle}°</strong>
                </span>
                <input
                  type="range"
                  min="0"
                  max="179"
                  value={angle}
                  onPointerDown={remember}
                  onChange={(event) => setAngle(Number(event.target.value))}
                />
              </label>
              <div className={styles.nudgeButtons}>
                <button
                  onClick={() => {
                    remember();
                    setAngle((value) => (value + 174) % 180);
                  }}
                >
                  −5°
                </button>
                <button
                  onClick={() => {
                    remember();
                    setAngle((value) => (value + 5) % 180);
                  }}
                >
                  +5°
                </button>
              </div>
              <span className={styles.eyebrow}>Move the optic</span>
              <p className={styles.moveHint}>
                Drag the purple grab zone on the stage, or use these arrows.
              </p>
              <div className={styles.movePad} aria-label="Move the optic">
                {[
                  ['←', -18, 0, 'Move left'],
                  ['↑', 0, -18, 'Move up'],
                  ['↓', 0, 18, 'Move down'],
                  ['→', 18, 0, 'Move right'],
                ].map(([symbol, dx, dy, label]) => (
                  <button
                    key={String(label)}
                    aria-label={String(label)}
                    onClick={() => {
                      remember();
                      setPosition((current) => ({
                        x: Math.max(180, Math.min(620, current.x + Number(dx))),
                        y: Math.max(70, Math.min(330, current.y + Number(dy))),
                      }));
                    }}
                  >
                    {symbol}
                  </button>
                ))}
              </div>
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
              {optic === 'material' && (
                <>
                  <span className={styles.eyebrow}>Material</span>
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
                </>
              )}
            </CardContent>
          </Card>
          <Card className={styles.discoveryCard}>
            <CardContent>
              <Sparkles />
              <span className={styles.term}>{description.term}</span>
              <h3>{description.title}</h3>
              <p>{description.detail}</p>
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
            saveKey={`${optic}-${sourceColor}-${angle}-${position.x}-${position.y}-${material}`}
            experiment={{
              lab: 'light',
              title: `Optics Workshop: ${description.title}`,
              question: 'How will this optic change the light path?',
              prediction:
                'I changed the setup and observed the calculated ray path.',
              result: description.detail,
              details: {
                Optic: optic,
                Light: sourceColor,
                Angle: `${angle}°`,
                Position: `${Math.round(position.x)}, ${Math.round(position.y)}`,
                Material: optic === 'material' ? material : 'Not used',
              },
            }}
            className={styles.saveButton}
          />
        </aside>
      </div>
    </section>
  );
}

function WorkshopStage({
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
    <div className={styles.stage}>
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
          <SunMedium x="53" y="208" />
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
    </div>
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
      detail: `At ${angle}°, the mirror redirects the ray. The incoming and reflected angles match when measured from the normal line.`,
    };
  if (optic === 'prism')
    return color === 'white'
      ? {
          term: 'Dispersion',
          title: 'White light spreads into colors',
          summary:
            'A prism bends each part of white light by a slightly different amount.',
          detail:
            'The model tracks red, green and blue sample rays. Real white light contains a continuous range of wavelengths.',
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
      summary: 'Spreading rays bend toward a shared focal point.',
      detail:
        'This thin-lens model is most accurate for rays near the center. Real lenses also reflect and absorb a little light.',
    };
  const outcome = describeMaterial(material);
  return {
    term: outcome.term,
    title: `${outcome.term} material`,
    summary: outcome.summary,
    detail: `${outcome.summary} Transparent does not mean invisible: even clear glass reflects and absorbs a small amount.`,
  };
}
