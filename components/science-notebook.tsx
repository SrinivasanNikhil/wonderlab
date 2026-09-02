'use client';

import { useMemo, useRef, useState } from 'react';
import {
  Atom,
  BookOpen,
  Download,
  FlaskConical,
  Orbit,
  Plus,
  ShieldCheck,
  SunMedium,
  Trash2,
  Trees,
  Upload,
} from 'lucide-react';

import { useScienceNotebook } from '@/components/science-notebook-provider';
import { StaticLink } from '@/components/static-link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { NotebookEntry, NotebookLab } from '@/lib/notebook';

const AVATARS = ['🚀', '🔬', '🦊', '🪐', '🌱', '⚗️'];
const LABS: Record<
  NotebookLab,
  { name: string; href: string; icon: React.ReactNode }
> = {
  space: { name: 'Space', href: '/', icon: <Orbit /> },
  chemistry: { name: 'Chemistry', href: '/chemistry', icon: <FlaskConical /> },
  ecosystem: { name: 'Ecosystems', href: '/ecosystem', icon: <Trees /> },
  light: { name: 'Light', href: '/light', icon: <SunMedium /> },
};

export function ScienceNotebook() {
  const {
    notebook,
    ready,
    createProfile,
    chooseProfile,
    deleteExperiment,
    updateReflection,
    importNotebook,
    eraseActiveProfile,
  } = useScienceNotebook();
  const [nickname, setNickname] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[1]);
  const [message, setMessage] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [confirmErase, setConfirmErase] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const activeProfile =
    notebook.profiles.find(
      (profile) => profile.id === notebook.activeProfileId,
    ) ?? notebook.profiles[0];
  const entries = useMemo(
    () =>
      notebook.entries
        .filter((entry) => entry.profileId === activeProfile?.id)
        .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [activeProfile?.id, notebook.entries],
  );
  const labsExplored = new Set(entries.map((entry) => entry.lab)).size;

  if (!ready)
    return (
      <main className="notebook-page min-h-screen bg-background text-foreground">
        <NotebookHeader />
        <div className="notebook-loading">
          <BookOpen />
          <strong>Opening your science notebook…</strong>
        </div>
      </main>
    );

  const exportNotebook = () => {
    if (!activeProfile) return;
    const portable = {
      version: 1,
      profiles: [activeProfile],
      activeProfileId: activeProfile.id,
      entries,
    };
    const blob = new Blob([JSON.stringify(portable, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wonderlab-${activeProfile.nickname.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'explorer'}.wonderlab`;
    link.click();
    URL.revokeObjectURL(url);
    setMessage('Notebook copy ready! Keep the file somewhere safe.');
  };

  const readImport = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 1_000_000) {
      setMessage('That file is too large to be a Wonderlab notebook.');
      return;
    }
    try {
      const before = notebook.entries.length;
      importNotebook(await file.text());
      setMessage(
        `Notebook imported! We added discoveries that were not already here. You had ${before} saved before importing.`,
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'That does not look like a Wonderlab notebook.',
      );
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  return (
    <main className="notebook-page min-h-screen bg-background text-foreground">
      <NotebookHeader />
      <div className="mx-auto max-w-[1320px] px-4 pb-14 pt-6 sm:px-6 lg:px-8">
        <section className="notebook-hero">
          <div>
            <Badge>My discoveries</Badge>
            <h1>{activeProfile?.nickname}&apos;s Science Notebook</h1>
            <p>Save what you tried, what happened, and what surprised you.</p>
          </div>
          <span className="notebook-device-badge">
            <ShieldCheck /> Saved only on this device
          </span>
        </section>

        <div className="notebook-layout">
          <aside className="notebook-sidebar">
            <Card className="notebook-profile-card border-0 py-0 ring-1 ring-white/8">
              <CardContent className="p-4">
                <p className="notebook-eyebrow">Switch explorer</p>
                <div className="notebook-profiles">
                  {notebook.profiles.map((profile) => (
                    <button
                      key={profile.id}
                      aria-pressed={profile.id === activeProfile?.id}
                      onClick={() => chooseProfile(profile.id)}
                    >
                      <span
                        style={{
                          background: `${profile.color}22`,
                          color: profile.color,
                        }}
                      >
                        {profile.avatar}
                      </span>
                      <strong>{profile.nickname}</strong>
                    </button>
                  ))}
                </div>
                {notebook.profiles.length < 4 && (
                  <form
                    className="new-explorer"
                    onSubmit={(event) => {
                      event.preventDefault();
                      createProfile(nickname, avatar);
                      setNickname('');
                      setMessage('New explorer ready—no account needed!');
                    }}
                  >
                    <label htmlFor="explorer-name">Add an explorer</label>
                    <small>Use a fun nickname, not your full name.</small>
                    <div
                      className="avatar-options"
                      aria-label="Choose an explorer icon"
                    >
                      {AVATARS.map((item) => (
                        <button
                          type="button"
                          key={item}
                          aria-label={`Choose ${item} icon`}
                          aria-pressed={avatar === item}
                          onClick={() => setAvatar(item)}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                    <div>
                      <input
                        id="explorer-name"
                        value={nickname}
                        maxLength={24}
                        placeholder="Try Star Fox"
                        onChange={(event) => setNickname(event.target.value)}
                      />
                      <Button
                        size="icon"
                        aria-label="Add explorer"
                        disabled={!nickname.trim()}
                      >
                        <Plus />
                      </Button>
                    </div>
                  </form>
                )}
              </CardContent>
            </Card>

            <Card className="notebook-privacy-card border-0 py-0 ring-1 ring-white/8">
              <CardContent className="p-4">
                <ShieldCheck />
                <h2>Private by design</h2>
                <p>
                  No email, password, school, or real name. This notebook stays
                  in this browser. Export a copy before clearing browser data.
                </p>
                <div className="notebook-file-actions">
                  <Button
                    variant="outline"
                    onClick={exportNotebook}
                    disabled={!ready}
                  >
                    <Download /> Export copy
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => fileInput.current?.click()}
                  >
                    <Upload /> Import copy
                  </Button>
                  <input
                    ref={fileInput}
                    className="sr-only"
                    type="file"
                    accept=".wonderlab,application/json"
                    aria-label="Import a Wonderlab notebook file"
                    onChange={(event) =>
                      void readImport(event.target.files?.[0])
                    }
                  />
                </div>
                <div className="erase-explorer">
                  {confirmErase ? (
                    <>
                      <p>
                        Erase {activeProfile?.nickname}&apos;s discoveries from
                        this browser?
                      </p>
                      <button onClick={() => setConfirmErase(false)}>
                        Keep them
                      </button>
                      <button
                        onClick={() => {
                          eraseActiveProfile();
                          setConfirmErase(false);
                          setMessage(
                            'That explorer was erased from this device.',
                          );
                        }}
                      >
                        Yes, erase
                      </button>
                    </>
                  ) : (
                    <button onClick={() => setConfirmErase(true)}>
                      <Trash2 /> Erase this explorer
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          </aside>

          <section
            className="notebook-collection"
            aria-labelledby="discoveries-heading"
          >
            <div className="notebook-summary">
              <div>
                <strong>{entries.length}</strong>
                <span>Discoveries</span>
              </div>
              <div>
                <strong>{labsExplored}</strong>
                <span>Labs explored</span>
              </div>
              <div>
                <strong>{notebook.profiles.length}</strong>
                <span>Local explorers</span>
              </div>
            </div>
            {message && <output className="notebook-message">{message}</output>}
            <div className="notebook-section-heading">
              <div>
                <p className="notebook-eyebrow">Experiment collection</p>
                <h2 id="discoveries-heading">Saved discoveries</h2>
              </div>
              <StaticLink href={LABS.space.href}>Explore a lab</StaticLink>
            </div>

            {entries.length ? (
              <div className="notebook-entry-grid">
                {entries.map((entry) => (
                  <ExperimentCard
                    key={entry.id}
                    entry={entry}
                    confirmDelete={confirmDelete === entry.id}
                    onAskDelete={() => setConfirmDelete(entry.id)}
                    onKeep={() => setConfirmDelete(null)}
                    onDelete={() => {
                      deleteExperiment(entry.id);
                      setConfirmDelete(null);
                      setMessage('Discovery removed from this device.');
                    }}
                    onReflection={(reflection) =>
                      updateReflection(entry.id, reflection)
                    }
                  />
                ))}
              </div>
            ) : (
              <Card className="notebook-empty border-0 py-0 ring-1 ring-white/8">
                <CardContent className="p-8 text-center">
                  <BookOpen />
                  <h2>Your notebook is ready for its first discovery!</h2>
                  <p>
                    Try an experiment, make a prediction, and save what
                    happened.
                  </p>
                  <div>
                    {(Object.keys(LABS) as NotebookLab[]).map((lab) => (
                      <StaticLink key={lab} href={LABS[lab].href}>
                        {LABS[lab].icon} Visit {LABS[lab].name}
                      </StaticLink>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

function ExperimentCard({
  entry,
  confirmDelete,
  onAskDelete,
  onKeep,
  onDelete,
  onReflection,
}: {
  entry: NotebookEntry;
  confirmDelete: boolean;
  onAskDelete: () => void;
  onKeep: () => void;
  onDelete: () => void;
  onReflection: (reflection: string) => void;
}) {
  const lab = LABS[entry.lab];
  return (
    <Card
      className={`notebook-entry notebook-entry-${entry.lab} border-0 py-0 ring-1 ring-white/8`}
    >
      <CardContent className="p-4">
        <div className="notebook-entry-top">
          <span>{lab.icon}</span>
          <div>
            <small>{lab.name} lab</small>
            <h3>{entry.title}</h3>
          </div>
          <time dateTime={entry.createdAt}>
            {new Intl.DateTimeFormat('en', {
              month: 'short',
              day: 'numeric',
            }).format(new Date(entry.createdAt))}
          </time>
        </div>
        <dl>
          <div>
            <dt>What I tested</dt>
            <dd>{entry.question}</dd>
          </div>
          {entry.prediction && (
            <div>
              <dt>My prediction</dt>
              <dd>{entry.prediction}</dd>
            </div>
          )}
          <div>
            <dt>What happened</dt>
            <dd>{entry.result}</dd>
          </div>
        </dl>
        {!!Object.keys(entry.details).length && (
          <div className="notebook-detail-chips">
            {Object.entries(entry.details)
              .slice(0, 5)
              .map(([label, value]) => (
                <span key={label}>
                  <small>{label}</small>
                  {value}
                </span>
              ))}
          </div>
        )}
        <label className="notebook-reflection">
          <span>What surprised you?</span>
          <textarea
            defaultValue={entry.reflection}
            maxLength={500}
            placeholder="I noticed that…"
            onBlur={(event) => onReflection(event.target.value)}
          />
          <small>Your thought saves when you leave this box.</small>
        </label>
        <div className="notebook-entry-actions">
          <StaticLink href={lab.href}>Try another</StaticLink>
          {confirmDelete ? (
            <span>
              <button onClick={onKeep}>Keep</button>
              <button onClick={onDelete}>Delete?</button>
            </span>
          ) : (
            <button onClick={onAskDelete}>
              <Trash2 /> Remove
            </button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function NotebookHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-[#090d26]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <StaticLink href="/" className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-2xl bg-[linear-gradient(145deg,#f59e0b,#db2777)] shadow-[0_0_30px_rgba(245,158,11,.25)]">
            <Atom className="size-5 text-white" />
          </span>
          <span>
            <strong className="block text-[17px] font-extrabold tracking-tight text-white">
              Wonderlab
            </strong>
            <small className="block text-[10px] font-semibold uppercase tracking-[.18em] text-amber-300">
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
          <StaticLink href="/ecosystem">
            <Trees /> Ecosystems
          </StaticLink>
          <StaticLink href="/light">
            <SunMedium /> Light
          </StaticLink>
          <StaticLink href="/notebook" className="active">
            <BookOpen /> Notebook
          </StaticLink>
        </nav>
        <Badge className="hidden border-amber-300/20 bg-amber-300/10 text-amber-200 sm:flex">
          No account needed
        </Badge>
      </div>
    </header>
  );
}
