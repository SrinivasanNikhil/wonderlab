'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Atom, BookOpen, ChevronDown, Gauge, Info, Lightbulb, Pause, Play, RotateCcw, Rocket, Sparkles, Volume2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';

type Planet = { name: string; color: string; glow: string; distance: number; mass: number; radius: number; year: number; start: number };

const PLANETS: Planet[] = [
  { name: 'Mercury', color: '#b9afa4', glow: '#efe5d6', distance: 0.39, mass: 0.055, radius: 3.5, year: 0.24, start: 0.2 },
  { name: 'Venus', color: '#edae61', glow: '#ffe1a2', distance: 0.72, mass: 0.815, radius: 5, year: 0.62, start: 2.1 },
  { name: 'Earth', color: '#3b82f6', glow: '#7dd3fc', distance: 1, mass: 1, radius: 5.5, year: 1, start: 3.5 },
  { name: 'Mars', color: '#df6946', glow: '#ff9d76', distance: 1.52, mass: 0.107, radius: 4.2, year: 1.88, start: 5.2 },
  { name: 'Jupiter', color: '#d6a374', glow: '#f5c793', distance: 5.2, mass: 317.8, radius: 10.5, year: 11.86, start: 1.2 },
  { name: 'Saturn', color: '#e2c481', glow: '#ffe5a6', distance: 9.54, mass: 95.2, radius: 9.2, year: 29.45, start: 4.25 },
  { name: 'Uranus', color: '#73d6de', glow: '#b5f5f4', distance: 19.2, mass: 14.5, radius: 7, year: 84, start: 2.8 },
  { name: 'Neptune', color: '#4e72e8', glow: '#90a8ff', distance: 30.06, mass: 17.1, radius: 6.8, year: 164.8, start: 5.65 },
];

const ORBIT_RADII = [8.5, 12.5, 17, 21.5, 29.5, 36.5, 43.5, 49];

function formatNumber(value: number) {
  if (value >= 100) return value.toFixed(0);
  if (value >= 10) return value.toFixed(1);
  if (value >= 1) return value.toFixed(2).replace(/0$/, '');
  return value.toFixed(3).replace(/0+$/, '');
}

export function SolarLab() {
  const [selected, setSelected] = useState(2);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [massScale, setMassScale] = useState(1);
  const [distanceScale, setDistanceScale] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  const lastFrame = useRef<number | null>(null);
  const planet = PLANETS[selected];

  useEffect(() => {
    let frame = 0;
    const tick = (now: number) => {
      if (lastFrame.current === null) lastFrame.current = now;
      const delta = Math.min((now - lastFrame.current) / 1000, 0.05);
      lastFrame.current = now;
      if (playing) setElapsed((value) => value + delta * speed);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed]);

  const changedYear = planet.year * Math.pow(distanceScale, 1.5);
  const changedMass = planet.mass * massScale;
  const gravityScale = massScale / Math.pow(Math.cbrt(massScale), 2);
  const earthGravity = 9.81 * (planet.mass / Math.pow(planet.radius / 5.5, 2)) * gravityScale;
  const jumpHeight = Math.max(0.25, 0.5 / Math.max(earthGravity / 9.81, 0.08));

  const insight = useMemo(() => {
    if (distanceScale > 1.08) return `Moving ${planet.name} farther out makes its journey longer — and the Sun's pull weaker.`;
    if (distanceScale < 0.92) return `Closer to the Sun, ${planet.name} races around its shorter orbit.`;
    if (massScale > 1.08) return `More mass gives ${planet.name} stronger surface gravity. You would feel heavier there!`;
    if (massScale < 0.92) return `With less mass, ${planet.name}'s gravity weakens. Imagine the giant jumps!`;
    return `Try changing ${planet.name}'s mass or orbit. Watch the numbers and the path respond.`;
  }, [distanceScale, massScale, planet.name]);

  const reset = () => { setMassScale(1); setDistanceScale(1); };
  const selectPlanet = (index: number) => { setSelected(index); setMassScale(1); setDistanceScale(1); };
  const firstValue = (value: number | readonly number[]): number => typeof value === 'number' ? value : value[0];

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-white/8 bg-[#090d26]/88 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-2xl bg-[linear-gradient(145deg,#8b5cf6,#4f46e5)] shadow-[0_0_30px_rgba(124,88,255,.35)]"><Atom className="size-5 text-white" /></div>
            <div><p className="font-heading text-[17px] font-extrabold tracking-tight text-white">Wonderlab</p><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-violet-300">Science playground</p></div>
          </div>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            <Button variant="ghost" className="h-9 rounded-xl bg-white/8 px-4 text-white hover:bg-white/12 hover:text-white"><Rocket /> Explore</Button>
            <Button variant="ghost" className="h-9 rounded-xl px-4 text-slate-400 hover:bg-white/8 hover:text-white"><BookOpen /> My discoveries</Button>
          </nav>
          <Button variant="outline" className="h-9 rounded-xl border-white/12 bg-white/6 px-3 text-slate-200 hover:bg-white/12 hover:text-white"><span className="grid size-6 place-items-center rounded-full bg-[#f5bf56] text-[11px] font-black text-[#29204d]">NS</span><span className="hidden sm:inline">Explorer</span><ChevronDown className="size-3.5" /></Button>
        </div>
      </header>

      <div className="mx-auto max-w-[1500px] px-4 pb-12 pt-5 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="mb-1.5 flex items-center gap-2"><Badge className="h-5 border-violet-400/20 bg-violet-400/12 px-2 text-[10px] font-bold uppercase tracking-[.14em] text-violet-200">Space lab · 01</Badge><span className="text-xs text-slate-500">Ages 8–12</span></div>
            <h1 className="font-heading text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Build a solar system</h1>
            <p className="mt-1 text-sm text-slate-400">Choose a planet, change the rules, and see what happens.</p>
          </div>
          <Button variant="ghost" className="rounded-xl text-slate-400 hover:bg-white/7 hover:text-white" aria-label="Turn sound on"><Volume2 /> Sound on</Button>
        </div>

        <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_350px]">
          <Card className="solar-card relative min-h-[570px] border-0 py-0 ring-1 ring-white/10">
            <div className="absolute left-4 top-4 z-20 flex items-center gap-2 sm:left-5 sm:top-5">
              <div className="flex rounded-xl border border-white/10 bg-[#0a0f2b]/85 p-1 shadow-xl backdrop-blur-md">
                <Button size="icon" className="size-9 rounded-lg bg-white text-[#171334] hover:bg-slate-100" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause the solar system' : 'Play the solar system'}>{playing ? <Pause /> : <Play />}</Button>
                <Button variant="ghost" className="h-9 rounded-lg px-3 text-xs text-slate-300 hover:bg-white/8 hover:text-white" onClick={() => setSpeed(speed === 1 ? 2 : speed === 2 ? 0.5 : 1)}><Gauge /> {speed}× speed</Button>
              </div>
            </div>
            <div className="absolute right-4 top-4 z-20 hidden rounded-xl border border-white/10 bg-[#0a0f2b]/75 px-3 py-2 text-xs text-slate-300 backdrop-blur-md sm:block"><span className="mr-2 inline-block size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />Model running</div>
            <div className="solar-stage" aria-label="Animated model of the solar system">
              <div className="star-field" />
              <div className="sun" aria-label="Sun"><span /></div>
              {PLANETS.map((item, index) => {
                const isSelected = index === selected;
                const radius = ORBIT_RADII[index] * (isSelected ? distanceScale : 1);
                const period = isSelected ? changedYear : item.year;
                const angle = item.start + elapsed / Math.max(Math.sqrt(period), 0.25) * 0.23;
                const size = Math.max(8, Math.min(26, item.radius * (isSelected ? Math.cbrt(massScale) : 1) * 1.65));
                return (
                  <button key={item.name} className={`orbit ${isSelected ? 'selected-orbit' : ''}`} style={{ width: `${radius * 2}%`, height: `${radius * 1.22}%` }} onClick={() => selectPlanet(index)} aria-label={`Select ${item.name}`}>
                    <span className={`planet planet-${item.name.toLowerCase()} ${isSelected ? 'selected-planet' : ''}`} style={{ width: size, height: size, left: `${50 + Math.cos(angle) * 50}%`, top: `${50 + Math.sin(angle) * 50}%`, background: item.color, boxShadow: `0 0 ${isSelected ? 25 : 10}px ${item.glow}${isSelected ? 'aa' : '55'}` }}>
                      {item.name === 'Saturn' && <i className="saturn-ring" />}{isSelected && <em>{item.name}</em>}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-4 bg-gradient-to-t from-[#090d27] via-[#090d27]/78 to-transparent px-4 pb-4 pt-20 sm:px-5 sm:pb-5">
              <div className="flex min-w-0 gap-2 overflow-x-auto pb-1" aria-label="Choose a planet">
                {PLANETS.map((item, index) => <button key={item.name} onClick={() => selectPlanet(index)} className={`planet-chip ${selected === index ? 'active' : ''}`} aria-pressed={selected === index}><span style={{ background: item.color, boxShadow: `0 0 8px ${item.glow}66` }} />{item.name}</button>)}
              </div>
            </div>
          </Card>

          <aside className="space-y-4">
            <Card className="border-0 bg-[#111735] py-0 ring-1 ring-white/10">
              <div className="flex items-center justify-between border-b border-white/8 px-5 py-4"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-violet-300">Experimenting with</p><h2 className="mt-0.5 font-heading text-xl font-extrabold text-white">{planet.name}</h2></div><div className="planet-preview" style={{ background: planet.color, boxShadow: `0 0 25px ${planet.glow}88` }} /></div>
              <CardContent className="space-y-6 p-5">
                <div>
                  <div className="mb-3 flex items-center justify-between"><label htmlFor="mass-slider" className="flex items-center gap-2 text-sm font-bold text-slate-100"><span className="grid size-7 place-items-center rounded-lg bg-violet-400/12 text-violet-300"><Sparkles className="size-3.5" /></span>Planet mass</label><output className="rounded-lg bg-white/7 px-2 py-1 font-mono text-xs font-bold text-violet-200">{formatNumber(massScale)}×</output></div>
                  <Slider id="mass-slider" min={0.25} max={3} step={0.05} value={[massScale]} onValueChange={(value) => setMassScale(firstValue(value))} className="lab-slider" aria-label="Planet mass" />
                  <div className="mt-2 flex justify-between text-[10px] font-medium text-slate-500"><span>Lighter</span><span>Real mass</span><span>Heavier</span></div>
                </div>
                <div>
                  <div className="mb-3 flex items-center justify-between"><label htmlFor="orbit-slider" className="flex items-center gap-2 text-sm font-bold text-slate-100"><span className="grid size-7 place-items-center rounded-lg bg-cyan-400/12 text-cyan-300"><Rocket className="size-3.5" /></span>Orbit distance</label><output className="rounded-lg bg-white/7 px-2 py-1 font-mono text-xs font-bold text-cyan-200">{formatNumber(planet.distance * distanceScale)} AU</output></div>
                  <Slider id="orbit-slider" min={0.65} max={1.45} step={0.01} value={[distanceScale]} onValueChange={(value) => setDistanceScale(firstValue(value))} className="lab-slider orbit-slider" aria-label="Orbit distance" />
                  <div className="mt-2 flex justify-between text-[10px] font-medium text-slate-500"><span>Closer</span><span>Real orbit</span><span>Farther</span></div>
                </div>
                <div className="grid grid-cols-3 gap-2"><Metric label="Mass" value={`${formatNumber(changedMass)}×`} sub="Earth" /><Metric label="Gravity" value={`${formatNumber(earthGravity)} m/s²`} sub="Surface" /><Metric label="One year" value={`${formatNumber(changedYear)} yr`} sub="Earth years" /></div>
                <Button variant="outline" className="h-10 w-full rounded-xl border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white" onClick={reset} disabled={massScale === 1 && distanceScale === 1}><RotateCcw /> Reset {planet.name}</Button>
              </CardContent>
            </Card>
            <Card className="insight-card border-0 py-0 ring-1 ring-amber-300/20"><CardContent className="flex gap-3 p-4"><div className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-300 text-amber-950 shadow-[0_0_22px_rgba(252,211,77,.22)]"><Lightbulb className="size-4" /></div><div><p className="text-[10px] font-extrabold uppercase tracking-[.15em] text-amber-300">What changed?</p><p className="mt-1 text-sm leading-5 text-slate-200">{insight}</p></div></CardContent></Card>
          </aside>
        </section>

        <section className="mt-4 grid gap-4 md:grid-cols-3">
          <FactCard icon={<Rocket />} eyebrow="Motion" title={`${planet.name}'s year`} text={`At this orbit, one trip around the Sun takes ${formatNumber(changedYear)} Earth years.`} />
          <FactCard icon={<Gauge />} eyebrow="Gravity" title="Try a space jump" text={`A 0.5 m Earth jump would reach about ${formatNumber(jumpHeight)} m here in this model.`} />
          <FactCard icon={<Info />} eyebrow="Good to know" title="Models simplify reality" text="Planet sizes and orbit distances are scaled so everything fits on your screen." />
        </section>
      </div>
    </main>
  );
}

function Metric({ label, value, sub }: { label: string; value: string; sub: string }) {
  return <div className="rounded-xl border border-white/7 bg-[#0b102a] p-2.5 text-center"><p className="text-[9px] font-bold uppercase tracking-[.12em] text-slate-500">{label}</p><p className="mt-1 truncate font-mono text-[11px] font-bold text-white">{value}</p><p className="mt-0.5 text-[9px] text-slate-600">{sub}</p></div>;
}

function FactCard({ icon, eyebrow, title, text }: { icon: React.ReactNode; eyebrow: string; title: string; text: string }) {
  return <Card className="border-0 bg-[#101630] py-0 ring-1 ring-white/8"><CardContent className="flex items-start gap-3 p-4"><div className="grid size-9 shrink-0 place-items-center rounded-xl bg-violet-400/10 text-violet-300 [&_svg]:size-4">{icon}</div><div><p className="text-[9px] font-extrabold uppercase tracking-[.14em] text-slate-500">{eyebrow}</p><h3 className="mt-0.5 text-sm font-bold text-white">{title}</h3><p className="mt-1 text-xs leading-5 text-slate-400">{text}</p></div></CardContent></Card>;
}
