'use client';
import { switchLabTab } from './lab-keys';
import { LiveStage } from './live-stage';
import { Replay, ReplayGuide, useSetup } from './replay';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Atom,
  Beaker,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Droplets,
  Eye,
  Flame,
  FlaskConical,
  HelpCircle,
  Layers3,
  Lightbulb,
  Minus,
  Orbit,
  Plus,
  RotateCcw,
  Sparkles,
  SunMedium,
  Target,
  Trophy,
  Trees,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StaticLink } from '@/components/static-link';
import { Card, CardContent } from '@/components/ui/card';
import { SaveExperimentButton } from '@/components/save-experiment-button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ELEMENTS,
  elementBySymbol,
  evaluateChemistry,
  normalizedRatio,
  starterPartners,
  type ChemistryKind,
  type ChemistryMode,
  type ChemistryResult,
  type Condition,
  type Element,
} from '@/lib/chemistry';
import type { NotebookEntryDraft } from '@/lib/notebook';

type Prediction = 'compound' | 'mixture' | 'multiple' | 'unsupported';
type Discovery = {
  key: string;
  title: string;
  formula?: string;
  kind: ChemistryKind;
  symbols: string[];
};
type Mission = {
  title: string;
  clue: string;
  counts: Record<string, number>;
  conditions?: Condition[];
  answer: string;
};

const CONDITIONS: { id: Condition; label: string; icon: React.ReactNode }[] = [
  { id: 'heat', label: 'Heat', icon: <Flame /> },
  { id: 'water', label: 'Water', icon: <Droplets /> },
  { id: 'oxygen', label: 'Extra oxygen', icon: <Atom /> },
  { id: 'electricity', label: 'Electricity', icon: <Zap /> },
];

const MISSIONS: Record<ChemistryMode, Mission[]> = {
  starter: [
    {
      title: 'Life-giving liquid',
      clue: 'Combine two elements found in every water molecule.',
      counts: { H: 2, O: 1 },
      answer: 'H₂O',
    },
    {
      title: 'Salty crystal',
      clue: 'Find the two elements that make table salt.',
      counts: { Na: 1, Cl: 1 },
      answer: 'NaCl',
    },
    {
      title: 'Old-photo secret',
      clue: 'Discover a light-sensitive silver compound.',
      counts: { Ag: 1, Br: 1 },
      answer: 'AgBr',
    },
    {
      title: 'Super-hard material',
      clue: 'Join silicon and carbon into a tough solid.',
      counts: { Si: 1, C: 1 },
      answer: 'SiC',
    },
    {
      title: 'Glow material',
      clue: 'Find a zinc compound used in glowing materials.',
      counts: { Zn: 1, S: 1 },
      answer: 'ZnS',
    },
  ],
  expanded: [
    {
      title: 'Rust clues',
      clue: 'Match a simplified oxide and find two clues for rusting.',
      counts: { Fe: 2, O: 3 },
      conditions: ['water', 'oxygen'],
      answer: 'Fe₂O₃',
    },
    {
      title: 'Limestone detective',
      clue: 'Match the atoms in chalk and shells.',
      counts: { Ca: 1, C: 1, O: 3 },
      answer: 'CaCO₃',
    },
    {
      title: 'Compare carbon oxides',
      clue: 'Try equal carbon and oxygen counts.',
      counts: { C: 1, O: 1 },
      answer: 'CO',
    },
  ],
};

const STARTER_GROUPS = [
  { title: 'Life builders', symbols: ['H', 'C', 'N', 'O'] },
  { title: 'Reactive partners', symbols: ['F', 'Cl', 'Br', 'I'] },
  { title: 'Salty metals', symbols: ['Li', 'Na', 'K', 'Mg', 'Ca'] },
  { title: 'Colorful metals', symbols: ['Fe', 'Cu', 'Zn', 'Ag'] },
  { title: 'Material makers', symbols: ['B', 'Al', 'Si', 'P', 'S'] },
];

const PREDICTIONS: {
  id: Prediction;
  label: string;
  hint: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'compound',
    label: 'A compound example',
    hint: 'Elements in a fixed ratio',
    icon: <Atom />,
  },
  {
    id: 'mixture',
    label: 'A mixture or alloy',
    hint: 'Composition can vary',
    icon: <Layers3 />,
  },
  {
    id: 'multiple',
    label: 'No single match',
    hint: 'Ratio or conditions decide',
    icon: <Sparkles />,
  },
  {
    id: 'unsupported',
    label: 'No reviewed example',
    hint: 'The model may not find one result',
    icon: <HelpCircle />,
  },
];

export function ChemistryLab() {
  return (
    <Replay lab="chemistry">
      <Activity />
    </Replay>
  );
}
function Activity() {
  const [activeMode, setActiveMode] = useState<ChemistryMode>(
    useSetup('elements')?.mode ?? 'starter',
  );
  const [discoveries, setDiscoveries] = useState<Discovery[]>([]);
  const [soundOn, setSoundOn] = useState(false);
  const discoveriesLoaded = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(
          'wonderlab-chemistry-discoveries',
        );
        if (saved) setDiscoveries(JSON.parse(saved) as Discovery[]);
      } catch {
        // A blocked or malformed browser store should never stop the lab.
      }
      discoveriesLoaded.current = true;
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!discoveriesLoaded.current) return;
    try {
      window.localStorage.setItem(
        'wonderlab-chemistry-discoveries',
        JSON.stringify(discoveries),
      );
    } catch {
      // Keep the in-memory collection usable in private browsing.
    }
  }, [discoveries]);
  const addDiscovery = (result: ChemistryResult, symbols: string[]) => {
    const key = result.formula ?? result.title;
    setDiscoveries((current) =>
      current.some((item) => item.key === key)
        ? current
        : [
            ...current,
            {
              key,
              title: result.title,
              formula: result.formula,
              kind: result.kind,
              symbols,
            },
          ],
    );
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <WonderlabHeader />
      <div className="mx-auto max-w-[1500px] px-4 pb-16 pt-5 sm:px-6 lg:px-8">
        <div className="chemistry-hero chemistry-hero-compact">
          <div>
            <Badge className="mb-2 border-emerald-300/20 bg-emerald-300/10 text-[10px] uppercase tracking-[.14em] text-emerald-200">
              Chemistry Lab · Predict, combine, discover
            </Badge>
            <h1 className="max-w-3xl text-3xl font-black tracking-tight text-white sm:text-4xl">
              What can elements make together?
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              Choose a mission or invent your own combination. Make a
              prediction, reveal a reviewed outcome, and add it to your
              discovery journal.
            </p>
          </div>
          <div className="chemistry-hero-mark">
            <FlaskConical aria-hidden="true" />
            <strong>{discoveries.length}</strong>
            <span>discoveries made</span>
          </div>
        </div>
        <LabModeSwitcher activeMode={activeMode} onChange={setActiveMode} />
        <div className="chemistry-feedback-control">
          <span>Optional feedback</span>
          <button
            aria-pressed={soundOn}
            onClick={() => setSoundOn((value) => !value)}
          >
            {soundOn ? <Volume2 /> : <VolumeX />}
            Reveal sound {soundOn ? 'on' : 'off'}
          </button>
        </div>
        <div
          id="starter-panel"
          role="tabpanel"
          aria-labelledby="starter-tab"
          hidden={activeMode !== 'starter'}
        >
          <Workbench
            mode="starter"
            onDiscovery={addDiscovery}
            soundOn={soundOn}
          />
        </div>
        <div
          id="expanded-panel"
          role="tabpanel"
          aria-labelledby="expanded-tab"
          hidden={activeMode !== 'expanded'}
        >
          <Workbench
            mode="expanded"
            onDiscovery={addDiscovery}
            soundOn={soundOn}
          />
        </div>
        <DiscoveryJournal discoveries={discoveries} />
        <Card className="mt-5 border-0 bg-[#101630] py-0 ring-1 ring-white/8">
          <CardContent className="flex gap-3 p-4 sm:p-5">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-300 text-amber-950">
              <Lightbulb className="size-5" />
            </div>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[.15em] text-amber-300">
                Model boundary
              </p>
              <p className="mt-1 text-sm leading-6 text-slate-300">
                Selecting elements identifies possible compositions; it does not
                provide a safe way to manufacture them. Real outcomes also
                depend on structure, temperature, pressure, catalysts and
                reaction pathways.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

function LabModeSwitcher({
  activeMode,
  onChange,
}: {
  activeMode: ChemistryMode;
  onChange: (mode: ChemistryMode) => void;
}) {
  return (
    <div
      className="lab-mode-switcher"
      role="tablist"
      tabIndex={-1}
      onKeyDown={switchLabTab}
      aria-label="Chemistry lab difficulty"
    >
      <button
        id="starter-tab"
        role="tab"
        tabIndex={activeMode === 'starter' ? 0 : -1}
        aria-selected={activeMode === 'starter'}
        aria-controls="starter-panel"
        className={activeMode === 'starter' ? 'active' : ''}
        onClick={() => onChange('starter')}
      >
        <span className="mode-letter">A</span>
        <span>
          <strong>Starter Lab</strong>
          <small>Big tiles · guided partners · familiar compounds</small>
        </span>
        <Badge>Foundation</Badge>
      </button>
      <button
        id="expanded-tab"
        role="tab"
        tabIndex={activeMode === 'expanded' ? 0 : -1}
        aria-selected={activeMode === 'expanded'}
        aria-controls="expanded-panel"
        className={activeMode === 'expanded' ? 'active expanded' : ''}
        onClick={() => onChange('expanded')}
      >
        <span className="mode-letter">B</span>
        <span>
          <strong>Expanded Lab</strong>
          <small>Full table · atom ratios · reaction conditions</small>
        </span>
        <Badge>Challenge</Badge>
      </button>
    </div>
  );
}

function WonderlabHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-[#090d26]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <StaticLink href="/" className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-2xl bg-[linear-gradient(145deg,#8b5cf6,#4f46e5)] shadow-[0_0_30px_rgba(124,88,255,.35)]">
            <Atom className="size-5 text-white" />
          </span>
          <span>
            <strong className="block text-[17px] font-extrabold tracking-tight text-white">
              Wonderlab
            </strong>
            <small className="block text-[10px] font-semibold uppercase tracking-[.18em] text-violet-300">
              Science playground
            </small>
          </span>
        </StaticLink>
        <nav className="subject-nav" aria-label="Science labs">
          <StaticLink href="/">
            <Orbit /> Space
          </StaticLink>
          <StaticLink href="/chemistry" className="active">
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
          Ages 8–13
        </Badge>
      </div>
    </header>
  );
}

function Workbench({
  mode,
  onDiscovery,
  soundOn,
}: {
  mode: ChemistryMode;
  onDiscovery: (result: ChemistryResult, symbols: string[]) => void;
  soundOn: boolean;
}) {
  const original = useSetup('elements');
  const restored = original?.mode === mode ? original : undefined;
  const [counts, setCounts] = useState<Record<string, number>>(
    restored?.counts ?? {},
  );
  const [conditions, setConditions] = useState<Condition[]>(
    restored?.conditions ?? [],
  );
  const [focused, setFocused] = useState<Element | null>(null);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [result, setResult] = useState<ChemistryResult | null>(null);
  const [showFullTable, setShowFullTable] = useState(false);
  const [activeMission, setActiveMission] = useState<number | null>(null);
  const [completedMissions, setCompletedMissions] = useState<number[]>([]);
  const [recentResults, setRecentResults] = useState<
    { key: string; result: ChemistryResult; symbols: string[] }[]
  >([]);
  const [hint, setHint] = useState(false);
  const mission = activeMission === null ? null : MISSIONS[mode][activeMission];
  const trayRef = useRef<HTMLDivElement>(null);
  const symbols = Object.keys(counts);
  const goals = Object.entries(mission?.counts ?? {});
  const reduced = normalizedRatio(counts);
  const correct = goals.filter(([symbol, n]) =>
    mode === 'starter' ? counts[symbol] : reduced[symbol] === n,
  ).length;
  const missing =
    mission?.conditions?.filter((item) => !conditions.includes(item)) ?? [];
  const solved =
    mission &&
    result?.formula === mission.answer &&
    !missing.length &&
    correct === goals.length &&
    symbols.length === goals.length;
  const maximum = mode === 'starter' ? 2 : 3;
  const readyToPredict = symbols.length >= 2;
  const recommendations =
    mode === 'starter' && symbols.length === 1
      ? starterPartners(symbols[0])
      : [];

  const resetReveal = (
    nextCounts: Record<string, number>,
    nextConditions = conditions,
  ) => {
    setCounts(nextCounts);
    setConditions(nextConditions);
    setPrediction(null);
    setResult(null);
  };
  const select = (element: Element) => {
    setFocused(element);
    if (counts[element.symbol]) {
      if (mode === 'starter') changeCount(element.symbol, -1);
      else if (counts[element.symbol] < 6)
        resetReveal({
          ...counts,
          [element.symbol]: Math.min(6, counts[element.symbol] + 1),
        });
      return;
    }
    if (symbols.length >= maximum) return;
    resetReveal({ ...counts, [element.symbol]: 1 });
  };
  const dropElement = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const element = elementBySymbol(
      event.dataTransfer.getData('text/element-symbol'),
    );
    if (element) select(element);
  };
  const changeCount = (symbol: string, delta: number) => {
    const nextCount = (counts[symbol] ?? 0) + delta;
    const next = { ...counts };
    if (nextCount <= 0) delete next[symbol];
    else next[symbol] = Math.min(6, nextCount);
    resetReveal(next);
  };
  const clear = () => {
    setCounts({});
    setConditions([]);
    setFocused(null);
    setPrediction(null);
    setResult(null);
    setActiveMission(null);
  };
  const changeCondition = (condition: Condition) =>
    resetReveal(
      counts,
      conditions.includes(condition)
        ? conditions.filter((item) => item !== condition)
        : [...conditions, condition],
    );
  const reveal = () => {
    if (!prediction || !readyToPredict) return;
    const nextResult = evaluateChemistry(counts, mode, conditions);
    setResult(nextResult);
    onDiscovery(nextResult, symbols);
    if (soundOn) playRevealSound(nextResult.kind);
    const sortedSymbols = [...symbols].sort();
    const resultKey = `${nextResult.formula ?? nextResult.title}-${sortedSymbols.join('-')}`;
    setRecentResults((current) =>
      [
        ...current.filter((item) => item.key !== resultKey),
        { key: resultKey, result: nextResult, symbols: sortedSymbols },
      ].slice(-2),
    );
    if (
      activeMission !== null &&
      nextResult.formula === MISSIONS[mode][activeMission].answer &&
      correct === goals.length &&
      symbols.length === goals.length &&
      !missing.length
    )
      setCompletedMissions((current) =>
        current.includes(activeMission) ? current : [...current, activeMission],
      );
  };
  const chooseMission = (index: number) => {
    setHint(false);
    setActiveMission(index);
    setCounts({});
    setConditions([]);
    setFocused(null);
    setPrediction(null);
    setResult(null);
  };

  return (
    <section
      className={`chemistry-playground tone-${mode === 'starter' ? 'emerald' : 'violet'}`}
    >
      <ReplayGuide current={{ kind: 'elements', mode, counts, conditions }} />{' '}
      <MissionStrip
        missions={MISSIONS[mode]}
        activeMission={activeMission}
        completed={completedMissions}
        onSelect={chooseMission}
      />
      {mission && (
        <div className="quest-strip">
          <div aria-live="polite" aria-atomic="true">
            <strong>
              {solved ? 'Quest solved · ' + mission.answer : mission.title}
            </strong>
            <p>
              {solved
                ? 'You cracked the formula! Try another mystery.'
                : correct +
                  ' / ' +
                  goals.length +
                  ' matching ' +
                  (mode === 'starter' ? 'elements' : 'ratio parts') +
                  (missing.length
                    ? ' · ' + missing.length + ' conditions missing'
                    : '') +
                  (symbols.some((key) => !(key in mission.counts))
                    ? ' · Swap an extra element'
                    : '')}
            </p>
            {hint && !solved && (
              <p>
                Look for{' '}
                {goals
                  .map(
                    ([symbol, count]) =>
                      (mode === 'expanded' ? count + ' × ' : '') +
                      elementBySymbol(symbol)?.name,
                  )
                  .join(' + ')}
                {missing.length ? ' with ' + missing.join(' and ') : ''}.
              </p>
            )}
          </div>
          <Button
            onClick={() =>
              solved
                ? chooseMission(
                    ((activeMission ?? 0) + 1) % MISSIONS[mode].length,
                  )
                : setHint(!hint)
            }
          >
            {solved ? 'Next quest' : hint ? 'Hide clue' : 'Get a clue'}
          </Button>
        </div>
      )}
      <div
        data-live-workspace
        className="chemistry-workbench chemistry-workbench-playful"
      >
        <Card className="periodic-panel border-0 py-0 ring-1 ring-white/8">
          {readyToPredict && (
            <button
              className="tray-jump"
              onClick={() => {
                trayRef.current?.focus({ preventScroll: true });
                trayRef.current?.scrollIntoView({ block: 'start' });
              }}
            >
              View tray · {symbols.join(' + ')}
            </button>
          )}
          <output className="tray-guide">
            <strong>
              {symbols.length} / {maximum} selected ·{' '}
              {symbols
                .map(
                  (symbol) =>
                    symbol + (counts[symbol] > 1 ? ' × ' + counts[symbol] : ''),
                )
                .join(' + ') || 'Empty tray'}
            </strong>
            {symbols.length === maximum && focused && !counts[focused.symbol]
              ? `Tray full. Remove an element to add ${focused.name}.`
              : mode === 'starter'
                ? 'Tap a selected tile again to remove it.'
                : 'Tap again to add atoms, up to six per element.'}
          </output>
          <div className="picker-heading">
            <div>
              <p>1 · Choose elements</p>
              <strong>
                {mode === 'starter'
                  ? 'Pick two big element tiles'
                  : `Choose up to ${maximum} elements and set their ratios`}
              </strong>
            </div>
            {mode === 'starter' && (
              <button
                className="table-toggle"
                aria-pressed={showFullTable}
                onClick={() => setShowFullTable((value) => !value)}
              >
                <Eye />{' '}
                {showFullTable ? 'Show starter shelf' : 'Explore all 118'}
              </button>
            )}
          </div>
          {mode === 'starter' && symbols.length === 1 && (
            <div
              className={`partner-guide ${recommendations.length ? '' : 'no-matches'}`}
            >
              <Sparkles />{' '}
              <span>
                {recommendations.length ? (
                  <>
                    <strong>
                      {recommendations.length} reviewed partners are glowing for{' '}
                      {elementBySymbol(symbols[0])?.name}.
                    </strong>{' '}
                    Choose one, then make a prediction.
                  </>
                ) : (
                  <>
                    <strong>No starter matches yet.</strong> Pick another
                    element or try Expanded Lab.
                  </>
                )}
              </span>
            </div>
          )}
          {mode === 'starter' && !showFullTable ? (
            <StarterElementShelf
              selected={counts}
              recommended={recommendations}
              guiding={symbols.length === 1}
              onSelect={select}
            />
          ) : (
            <>
              <p className="table-hint">
                Scroll sideways to find more elements.
              </p>
              <a className="skip-table" href={'#' + mode + '-tray'}>
                Skip the periodic table and go to the tray
              </a>
              <section
                className="periodic-scroll"
                aria-label="Scrollable full periodic table"
              >
                <PeriodicTable
                  selected={counts}
                  recommended={recommendations}
                  guiding={mode === 'starter' && symbols.length === 1}
                  onSelect={select}
                />
              </section>
            </>
          )}
          <div className="element-inspector">
            {focused ? (
              <>
                <span className={`element-token category-${focused.category}`}>
                  {focused.symbol}
                </span>
                <div>
                  <p>
                    <strong>{focused.name}</strong> · Atomic number{' '}
                    {focused.number}
                  </p>
                  <small>
                    {friendlyCategory(focused.category)}.{' '}
                    {focused.common
                      ? 'Included in guided Starter activities.'
                      : 'Available for open exploration in the Expanded Lab.'}
                  </small>
                </div>
              </>
            ) : (
              <>
                <HelpCircle />
                <p>
                  Tap an element tile to inspect it and add it to your tray.
                </p>
              </>
            )}
          </div>
        </Card>
        <div
          className="chemistry-side-stack"
          id={mode + '-tray'}
          ref={trayRef}
          tabIndex={-1}
        >
          <Card className="build-card border-0 py-0 ring-1 ring-white/10">
            <div className="build-heading">
              <div>
                <p>2 · Build your combination</p>
                <strong>Element tray</strong>
              </div>
              <Button variant="ghost" size="sm" onClick={clear}>
                <RotateCcw /> Start over
              </Button>
            </div>
            <CardContent className="p-4">
              <div className="combination-tray">
                {Array.from({ length: maximum }, (_, index) => {
                  const symbol = symbols[index];
                  const element = symbol ? elementBySymbol(symbol) : undefined;
                  return (
                    <div
                      key={index}
                      className={`tray-slot ${element ? 'filled' : ''}`}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={dropElement}
                    >
                      {element ? (
                        <>
                          <span
                            className={`element-token category-${element.category}`}
                          >
                            {element.symbol}
                          </span>
                          <strong>{element.name}</strong>
                          {mode === 'expanded' && (
                            <div className="atom-counter">
                              <button
                                onClick={() => changeCount(symbol, -1)}
                                aria-label={`Remove one ${element.name} atom`}
                              >
                                <Minus />
                              </button>
                              <span>{counts[symbol]}</span>
                              <button
                                disabled={counts[symbol] >= 6}
                                onClick={() => changeCount(symbol, 1)}
                                aria-label={`Add one ${element.name} atom`}
                              >
                                <Plus />
                              </button>
                            </div>
                          )}
                          {mode === 'starter' && (
                            <button
                              className="remove-element"
                              aria-label={
                                'Remove ' + elementBySymbol(symbol)?.name
                              }
                              onClick={() => changeCount(symbol, -1)}
                            >
                              Remove
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          <Plus className="size-4" />
                          <span>Element {index + 1}</span>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
              {mode === 'expanded' && (
                <div className="mt-4">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-[.13em] text-slate-500">
                    Add conditions
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {CONDITIONS.map((condition) => (
                      <button
                        key={condition.id}
                        aria-pressed={conditions.includes(condition.id)}
                        onClick={() => changeCondition(condition.id)}
                        className={`condition-chip ${conditions.includes(condition.id) ? 'active' : ''}`}
                      >
                        {condition.icon}
                        {condition.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
          <LiveStage
            lab="chemistry"
            hasSelection={symbols.length > 0}
            action={
              readyToPredict && (
                <button
                  type="button"
                  onClick={() => {
                    trayRef.current?.focus({ preventScroll: true });
                    trayRef.current?.scrollIntoView({ block: 'start' });
                  }}
                >
                  View tray
                </button>
              )
            }
            compact={
              <div className="live-reaction">
                <div>
                  {symbols.length
                    ? symbols.map((symbol) => (
                        <span
                          key={symbol}
                          className={
                            'category-' + elementBySymbol(symbol)?.category
                          }
                        >
                          <b>{symbol}</b>
                          {counts[symbol] > 1 && ' × ' + counts[symbol]}
                        </span>
                      ))
                    : 'Choose elements'}
                </div>
                <strong>
                  {result?.formula ??
                    (result ? (
                      resultLabel(result.kind)
                    ) : conditions.length ? (
                      conditions.join(' + ')
                    ) : (
                      <FlaskConical size={20} />
                    ))}
                </strong>
              </div>
            }
          >
            <ReactionStage
              mode={mode}
              counts={counts}
              conditions={conditions}
              result={result}
              prediction={prediction}
            />
          </LiveStage>
          <PredictionPanel
            visible={readyToPredict}
            prediction={prediction}
            onPredict={(value) => {
              setPrediction(value);
              setResult(null);
            }}
          />
          <Button
            className="reveal-button"
            onClick={reveal}
            disabled={!prediction || !readyToPredict}
          >
            <Beaker /> {result ? 'Reveal again' : 'Combine & reveal'}
          </Button>
        </div>
      </div>
      <ResultCard
        result={result}
        prediction={prediction}
        experiment={
          result && prediction
            ? {
                lab: 'chemistry',
                setup: { kind: 'elements', mode, counts, conditions },
                title: result.formula
                  ? `${result.title} (${result.formula})`
                  : result.title,
                question: `What happens when ${symbols.join(' + ')} are combined${conditions.length ? ` with ${conditions.join(', ')}` : ''}?`,
                prediction: predictionLabel(prediction),
                result: result.summary,
                details: {
                  Mode: mode === 'starter' ? 'Starter lab' : 'Expanded lab',
                  Elements:
                    mode === 'starter'
                      ? symbols.join(' + ')
                      : symbols
                          .map((symbol) => `${counts[symbol]} ${symbol}`)
                          .join(' + '),
                  Conditions: conditions.join(', ') || 'None',
                  ...(result.formula ? { Formula: result.formula } : {}),
                  Outcome: resultLabel(result.kind),
                },
              }
            : null
        }
      />
      <ComparisonPanel entries={recentResults} />
    </section>
  );
}

function MissionStrip({
  missions,
  activeMission,
  completed,
  onSelect,
}: {
  missions: Mission[];
  activeMission: number | null;
  completed: number[];
  onSelect: (index: number) => void;
}) {
  return (
    <section className="mission-strip" aria-labelledby="mission-heading">
      <div className="mission-strip-title">
        <span>
          <Target />
        </span>
        <div>
          <p>Optional missions</p>
          <h2 id="mission-heading">Choose a chemistry quest</h2>
        </div>
        <Badge>
          {completed.length}/{missions.length} solved
        </Badge>
      </div>
      <div className="mission-cards">
        {missions.map((mission, index) => (
          <button
            key={mission.title}
            className={`${activeMission === index ? 'active' : ''} ${completed.includes(index) ? 'complete' : ''}`}
            aria-pressed={activeMission === index}
            onClick={() => activeMission !== index && onSelect(index)}
          >
            <span>{completed.includes(index) ? <Check /> : index + 1}</span>
            <div>
              <strong>{mission.title}</strong>
              <small>{mission.clue}</small>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

function StarterElementShelf({
  selected,
  recommended,
  guiding,
  onSelect,
}: {
  selected: Record<string, number>;
  recommended: string[];
  guiding: boolean;
  onSelect: (element: Element) => void;
}) {
  const recommendedSet = new Set(recommended);
  return (
    <div className="starter-shelf">
      {STARTER_GROUPS.map((group) => (
        <section key={group.title}>
          <h3>{group.title}</h3>
          <div>
            {group.symbols.map((symbol) => {
              const element = elementBySymbol(symbol)!;
              const isRecommended = recommendedSet.has(symbol);
              return (
                <ElementTile
                  key={symbol}
                  element={element}
                  selected={Boolean(selected[symbol])}
                  recommended={isRecommended}
                  deemphasized={guiding && !isRecommended && !selected[symbol]}
                  onSelect={onSelect}
                />
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

function ElementTile({
  element,
  selected,
  recommended,
  deemphasized,
  onSelect,
}: {
  element: Element;
  selected: boolean;
  recommended: boolean;
  deemphasized: boolean;
  onSelect: (element: Element) => void;
}) {
  return (
    <button
      className={`starter-element category-${element.category} ${selected ? 'selected' : ''} ${recommended ? 'recommended' : ''} ${deemphasized ? 'deemphasized' : ''}`}
      onClick={() => onSelect(element)}
      aria-pressed={selected}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'copy';
        event.dataTransfer.setData('text/element-symbol', element.symbol);
      }}
      aria-label={`${element.name}, atomic number ${element.number}${recommended ? ', recommended partner' : ''}`}
    >
      <small>{element.number}</small>
      <strong>{element.symbol}</strong>
      <span>{element.name}</span>
      {recommended && (
        <i>
          <Sparkles /> Good match
        </i>
      )}
    </button>
  );
}

function PredictionPanel({
  visible,
  prediction,
  onPredict,
}: {
  visible: boolean;
  prediction: Prediction | null;
  onPredict: (prediction: Prediction) => void;
}) {
  return (
    <Card
      className={`prediction-card border-0 py-0 ring-1 ring-white/10 ${visible ? 'ready' : ''}`}
    >
      <CardContent className="p-4">
        <div className="prediction-heading">
          <span>3</span>
          <div>
            <p>Make a hypothesis</p>
            <strong>
              {visible
                ? 'What do you think will happen?'
                : 'Choose at least two elements first'}
            </strong>
          </div>
        </div>
        <div className="prediction-grid">
          {PREDICTIONS.map((option) => (
            <button
              key={option.id}
              disabled={!visible}
              aria-pressed={prediction === option.id}
              onClick={() => onPredict(option.id)}
              className={prediction === option.id ? 'active' : ''}
            >
              <span>{option.icon}</span>
              <div>
                <strong>{option.label}</strong>
                <small>{option.hint}</small>
              </div>
              {prediction === option.id && (
                <CheckCircle2 className="prediction-check" />
              )}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function PeriodicTable({
  selected,
  recommended,
  guiding,
  onSelect,
}: {
  selected: Record<string, number>;
  recommended: string[];
  guiding: boolean;
  onSelect: (element: Element) => void;
}) {
  const recommendedSet = new Set(recommended);
  return (
    <div className={`periodic-table ${guiding ? 'is-guiding' : ''}`}>
      {ELEMENTS.map((element) => {
        const isRecommended = recommendedSet.has(element.symbol);
        return (
          <button
            key={element.symbol}
            style={{ gridRow: element.row, gridColumn: element.column }}
            className={`element-cell category-${element.category} ${element.common ? 'common' : ''} ${selected[element.symbol] ? 'selected' : ''} ${isRecommended ? 'recommended' : ''} ${guiding && !isRecommended && !selected[element.symbol] ? 'deemphasized' : ''}`}
            onClick={() => onSelect(element)}
            aria-pressed={Boolean(selected[element.symbol])}
            draggable
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = 'copy';
              event.dataTransfer.setData('text/element-symbol', element.symbol);
            }}
            aria-label={`${element.name}, atomic number ${element.number}${isRecommended ? ', recommended combination' : ''}`}
          >
            <small>{element.number}</small>
            <strong>{element.symbol}</strong>
            <span>{element.name}</span>
            {isRecommended && <i>Good match</i>}
          </button>
        );
      })}
      <div
        className="f-placeholder lanthanide-placeholder"
        style={{ gridRow: 6, gridColumn: 3 }}
      >
        57–71<span>Lanthanides</span>
      </div>
      <div
        className="f-placeholder actinide-placeholder"
        style={{ gridRow: 7, gridColumn: 3 }}
      >
        89–103<span>Actinides</span>
      </div>
    </div>
  );
}

function ReactionStage({
  mode,
  conditions,
  counts,
  result,
  prediction,
}: {
  mode: ChemistryMode;
  counts: Record<string, number>;
  conditions: Condition[];
  result: ChemistryResult | null;
  prediction: Prediction | null;
}) {
  const atoms = useMemo(
    () =>
      Object.entries(counts)
        .flatMap(([symbol, count]) =>
          Array.from({ length: count }, (_, index) => ({
            symbol,
            index,
            total: count,
          })),
        )
        .slice(0, 18),
    [counts],
  );
  return (
    <section
      className={`reaction-stage ${result ? `revealed reaction-${result.kind}` : ''}`}
      aria-label="Particle picture, not to scale"
    >
      <div className="reaction-stage-top">
        <div>
          <p>{mode === 'starter' ? 'Element finder' : 'Live atom ratio'}</p>
          <strong>
            {result
              ? resultLabel(result.kind)
              : prediction
                ? 'Ready to combine'
                : Object.keys(counts).length >= 2
                  ? 'Choose a prediction below'
                  : atoms.length
                    ? 'Choose another element'
                    : 'Pick elements to fill the chamber'}
          </strong>
        </div>
        <Badge>{atoms.length} selected</Badge>
      </div>
      <div
        className="reaction-chamber"
        data-effects={conditions.join(' ')}
        aria-hidden="true"
      >
        <div className="lab-effects">
          {conditions.includes('oxygen') &&
            Array.from({ length: 8 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: 6 + 12 * i + '%',
                  bottom: 6 + (i % 3) * 18 + '%',
                  animationDelay: -i / 4 + 's',
                }}
              />
            ))}
          {conditions.includes('electricity') && <Zap size={36} />}
        </div>
        <div className="reaction-inputs">
          {atoms.length ? (
            atoms.map((atom, index) => (
              <span
                key={`${atom.symbol}-${atom.index}`}
                style={{ '--atom-index': index % 3 } as React.CSSProperties}
                className={`reaction-atom category-${elementBySymbol(atom.symbol)?.category}`}
              >
                <b>{atom.symbol}</b>
              </span>
            ))
          ) : (
            <span className="reaction-placeholder">Choose elements</span>
          )}
        </div>
        <span className="reaction-arrow">
          <Eye size={17} />
        </span>
        <div className={`reaction-product ${result ? 'has-result' : ''}`}>
          {result ? (
            <>
              <span className="product-glow" />
              <strong>
                {result.formula ??
                  (result.kind === 'multiple'
                    ? '?'
                    : result.kind === 'unsupported'
                      ? '?'
                      : result.title)}
              </strong>
              <small>
                {result.kind === 'compound'
                  ? 'Reviewed composition'
                  : resultLabel(result.kind)}
              </small>
            </>
          ) : (
            <>
              <FlaskConical />
              <small>Awaiting result</small>
            </>
          )}
        </div>
        {result && (
          <div className="reaction-sparks">
            {Array.from({ length: 6 }, (_, index) => (
              <i key={index} />
            ))}
          </div>
        )}
      </div>
      <output className="px-4 py-3 text-xs text-slate-300">
        {mode === 'starter'
          ? 'Tiles pick element types. The example supplies the atom counts.'
          : 'Counters set proportions. Switches are clues for some examples. Electricity shows a setting only.'}
        {mode === 'expanded' &&
          conditions.length > 0 &&
          ' Selected · ' + conditions.join(' + ')}
        {result?.ratio && (
          <strong className="mt-2 block text-emerald-200">
            {result.formula} ·{' '}
            {Object.entries(result.ratio)
              .map(([symbol, n]) => n + ' ' + symbol)
              .join(' : ')}{' '}
            by atom count
          </strong>
        )}
      </output>
    </section>
  );
}

function ResultCard({
  result,
  prediction,
  experiment,
}: {
  result: ChemistryResult | null;
  prediction: Prediction | null;
  experiment: NotebookEntryDraft | null;
}) {
  if (!result)
    return (
      <Card className="result-card result-awaiting border-0 py-0 ring-1 ring-white/8">
        <CardContent className="grid min-h-[150px] place-items-center p-6 text-center">
          <div>
            <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-white/5 text-slate-500">
              <BookOpen />
            </span>
            <h3 className="mt-3 text-sm font-bold text-slate-300">
              Your explanation will appear here
            </h3>
            <p className="mt-1 max-w-md text-xs leading-5 text-slate-500">
              The quick answer comes first. Open “Why?” or “Scientist mode”
              whenever you want more detail.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  const expected = predictionForKind(result.kind);
  const matched = prediction === expected;
  const uncertain = result.kind === 'unsupported' || result.kind === 'possible';
  const icon =
    result.kind === 'compound' ? (
      <CheckCircle2 />
    ) : result.kind === 'possible' ? (
      <ChevronDown />
    ) : result.kind === 'mixture' ? (
      <Layers3 />
    ) : result.kind === 'multiple' ? (
      <Sparkles />
    ) : (
      <HelpCircle />
    );
  return (
    <Card
      className={`result-card result-${result.kind} border-0 py-0 ring-1 ring-white/10`}
      aria-live="polite"
      aria-atomic="true"
    >
      <CardContent className="p-5">
        <div className="prediction-verdict">
          <span>{matched && !uncertain ? <Trophy /> : <Lightbulb />}</span>
          <div>
            <strong>
              {uncertain
                ? 'Keep investigating'
                : matched
                  ? 'Great prediction!'
                  : 'Good hypothesis!'}
            </strong>
            <small>
              {uncertain
                ? 'There is not enough evidence to score your prediction.'
                : matched
                  ? 'Your idea matched this reviewed outcome.'
                  : `The model found: ${predictionLabel(expected)}. Scientists learn from surprises.`}
            </small>
          </div>
        </div>
        <div className="mt-5 flex items-start gap-3">
          <span className="result-icon">{icon}</span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-extrabold uppercase tracking-[.15em]">
              {resultLabel(result.kind)}
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <h3 className="text-xl font-black text-white">{result.title}</h3>
              {result.formula && (
                <span className="formula-chip">{result.formula}</span>
              )}
              <span className="family-chip">{outcomeFamily(result)}</span>
            </div>
          </div>
        </div>
        {result.context && (
          <p className="mt-3 text-sm text-cyan-100">{result.context}</p>
        )}
        {result.ratio && result.formula && (
          <AtomQuiz
            key={result.formula}
            ratio={result.ratio}
            formula={result.formula}
          />
        )}
        <Tabs defaultValue="quick" className="result-tabs mt-4">
          <TabsList aria-label="Explanation depth">
            <TabsTrigger value="quick">Quick answer</TabsTrigger>
            <TabsTrigger value="why">Why?</TabsTrigger>
            <TabsTrigger value="scientist">Scientist mode</TabsTrigger>
          </TabsList>
          <TabsContent value="quick">
            <p className="text-sm leading-6 text-slate-200">{result.summary}</p>
            {result.uses && (
              <Explanation label="Where we find it" text={result.uses} />
            )}
          </TabsContent>
          <TabsContent value="why">
            <Explanation label="Bonding idea" text={result.why} />
            {result.safety && (
              <div className="safety-note">
                <AlertTriangle /> <span>{result.safety}</span>
              </div>
            )}
            {result.tryNext && (
              <div className="try-next">
                <Lightbulb />{' '}
                <span>
                  <strong>Try next:</strong> {result.tryNext}
                </span>
              </div>
            )}
          </TabsContent>
          <TabsContent value="scientist">
            {result.equation ? (
              <div className="equation-box">
                <span>
                  {result.equation.includes('≙')
                    ? 'Matching atom and charge counts · ≙ means equivalent counts'
                    : 'Balanced example · compare atoms on both sides'}
                </span>
                <strong>{result.equation}</strong>
              </div>
            ) : (
              <p className="text-xs leading-5 text-slate-400">
                This outcome does not have one fixed particle equation.
              </p>
            )}
            <p className="mt-3 text-[11px] leading-5 text-slate-400">
              Count each kind of atom on both sides. Equal totals alone cannot
              tell us whether a reaction will happen.
            </p>
          </TabsContent>
        </Tabs>
        {experiment && (
          <SaveExperimentButton
            experiment={experiment}
            className="notebook-save-result mt-4"
          />
        )}
      </CardContent>
    </Card>
  );
}

function DiscoveryJournal({ discoveries }: { discoveries: Discovery[] }) {
  return (
    <section className="discovery-journal" aria-labelledby="journal-title">
      <div className="journal-heading">
        <span>
          <BookOpen />
        </span>
        <div>
          <p>Your collection</p>
          <h2 id="journal-title">Discovery journal</h2>
        </div>
        <Badge>{discoveries.length} saved on this device</Badge>
      </div>
      {discoveries.length ? (
        <div className="journal-grid">
          {discoveries.map((item, index) => (
            <article key={item.key}>
              <span>{index + 1}</span>
              <div>
                <strong>{item.formula ?? item.title}</strong>
                <small>{item.title}</small>
                <p>{item.symbols.join(' + ')}</p>
              </div>
              <CheckCircle2 />
            </article>
          ))}
        </div>
      ) : (
        <div className="journal-empty">
          <FlaskConical />
          <div>
            <strong>Your journal is waiting</strong>
            <p>
              Reveal your first combination and it will be saved on this device.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

function ComparisonPanel({
  entries,
}: {
  entries: { key: string; result: ChemistryResult; symbols: string[] }[];
}) {
  return (
    <section className="comparison-panel" aria-labelledby="comparison-title">
      <div className="comparison-heading">
        <span>
          <Layers3 />
        </span>
        <div>
          <p>Compare outcomes</p>
          <h2 id="comparison-title">What changed?</h2>
        </div>
        <Badge>{entries.length}/2 ready</Badge>
      </div>
      {entries.length < 2 ? (
        <div className="comparison-empty">
          Reveal {2 - entries.length} more different combination
          {entries.length ? '' : 's'} to compare them side by side.
        </div>
      ) : (
        <div className="comparison-grid">
          {entries.map(({ key, result: entry, symbols }) => (
            <article key={key}>
              <div>
                <span>{symbols.join(' + ')}</span>
                <Badge>{outcomeFamily(entry)}</Badge>
              </div>
              <strong>{entry.formula ?? entry.title}</strong>
              <h3>{entry.title}</h3>
              <p>{entry.summary}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function Explanation({ label, text }: { label: string; text: string }) {
  return (
    <div className="mt-4 border-t border-white/7 pt-3">
      <p className="text-[9px] font-bold uppercase tracking-[.13em] text-slate-500">
        {label}
      </p>
      <p className="mt-1 text-xs leading-5 text-slate-300">{text}</p>
    </div>
  );
}
function AtomQuiz({
  ratio,
  formula,
}: {
  ratio: Record<string, number>;
  formula: string;
}) {
  const [guess, setGuess] = useState<number | null>(null);
  const [symbol, count] = Object.entries(ratio).sort((a, b) => b[1] - a[1])[0];
  const answer = count * 2;
  return (
    <div className="quest-strip">
      <div>
        <strong>Double detective</strong>
        <p>
          Count the {symbol} atoms in two copies of the written formula{' '}
          {formula}.
        </p>
        <output>
          {guess === null
            ? 'Use the little numbers and check any brackets.'
            : guess === answer
              ? 'Solved! 2 × ' +
                count +
                ' = ' +
                answer +
                ' atoms of ' +
                symbol +
                '.'
              : 'One copy has ' +
                count +
                ' of ' +
                symbol +
                '. Try doubling it.'}
        </output>
      </div>
      <div className="flex gap-2">
        {[count, answer, answer + 1]
          .sort(
            (a, b) =>
              ((a + symbol.charCodeAt(0)) % 5) -
              ((b + symbol.charCodeAt(0)) % 5),
          )
          .map((n) => (
            <Button
              key={n}
              aria-pressed={guess === n}
              variant={guess === n ? 'default' : 'outline'}
              onClick={() => setGuess(n)}
            >
              {n}
            </Button>
          ))}
      </div>
    </div>
  );
}

function predictionForKind(kind: ChemistryKind): Prediction {
  return kind === 'possible' || kind === 'compound' ? 'compound' : kind;
}
function predictionLabel(prediction: Prediction) {
  return (
    PREDICTIONS.find(
      (option) => option.id === prediction,
    )?.label.toLowerCase() ?? prediction
  );
}
function outcomeFamily(result: ChemistryResult) {
  const title = result.title.toLowerCase();
  if (result.kind === 'mixture') return 'Alloy or mixture';
  if (result.kind === 'multiple') return 'Variable chemistry';
  if (result.kind === 'unsupported') return 'Open question';
  if (/hydroxide|carbonate|hypochlorite/.test(title)) return 'Ionic compound';
  if (title.includes('oxide')) return 'Oxide';
  if (title.includes('sulfide')) return 'Sulfide';
  if (/fluoride|chloride|bromide|iodide/.test(title)) return 'Halide chemistry';
  if (/carbide|nitride/.test(title)) return 'Advanced material';
  return 'Compound';
}
function playRevealSound(kind: ChemistryKind) {
  const context = new window.AudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(
    kind === 'compound' ? 520 : 390,
    context.currentTime,
  );
  oscillator.frequency.exponentialRampToValueAtTime(
    kind === 'unsupported' ? 260 : 720,
    context.currentTime + 0.18,
  );
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.24);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.25);
  oscillator.addEventListener('ended', () => void context.close());
}
function resultLabel(kind: ChemistryResult['kind']) {
  return {
    compound: 'Compound example',
    possible: 'Check the clues',
    mixture: 'Mixture or alloy',
    multiple: 'No single match',
    unsupported: 'No confident result',
  }[kind];
}
function friendlyCategory(category: Element['category']) {
  return {
    alkali: 'Alkali metal',
    alkaline: 'Alkaline-earth metal',
    transition: 'Transition metal',
    'post-transition': 'Post-transition metal',
    metalloid: 'Metalloid',
    nonmetal: 'Nonmetal',
    halogen: 'Halogen',
    'noble-gas': 'Noble gas',
    lanthanide: 'Lanthanide',
    actinide: 'Actinide',
  }[category];
}
