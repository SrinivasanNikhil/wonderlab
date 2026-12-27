'use client';
import { createContext, useContext, type ReactNode } from 'react';
import { useScienceNotebook } from './science-notebook-provider';
import { StaticLink } from './static-link';
import { changes, recoverSetup, type Setup } from '@/lib/replay';
import type { NotebookEntry, NotebookLab } from '@/lib/notebook';
const Context = createContext<{ entry: NotebookEntry; setup: Setup } | null>(
  null,
);
export function Replay({
  lab,
  children,
}: {
  lab: NotebookLab;
  children: ReactNode;
}) {
  const { ready, notebook } = useScienceNotebook();
  const id = ready
    ? new URLSearchParams(window.location.hash.slice(1)).get('reopen')
    : null;
  const entry = id
    ? notebook.entries.find(
        (e) =>
          e.id === id &&
          e.profileId === notebook.activeProfileId &&
          e.lab === lab,
      )
    : undefined;
  const setup = entry && recoverSetup(entry);
  return (
    <Context.Provider
      key={entry?.id ?? 'fresh'}
      value={entry && setup ? { entry, setup } : null}
    >
      {id && !setup && (
        <p role="alert">
          This setup is unavailable for this explorer.{' '}
          <StaticLink href="/notebook">Back to notebook</StaticLink>
        </p>
      )}
      {children}
    </Context.Provider>
  );
}
export function useOriginal() {
  return useContext(Context);
}
export function useSetup<K extends Setup['kind']>(kind: K) {
  const setup = useOriginal()?.setup;
  return (setup?.kind === kind ? setup : undefined) as
    | Extract<Setup, { kind: K }>
    | undefined;
}
export function ReplayGuide({ current }: { current: Setup }) {
  const original = useOriginal();
  if (!original) return null;
  const { entry, setup } = original;
  const diff = changes(setup, current);
  return (
    <aside className="replay-guide">
      <div>
        <strong>Try again · {entry.title}</strong>
        <p>
          {!entry.setup
            ? 'Older trial · Check the settings. Missing values use defaults. '
            : ''}
          Change one thing, predict and run again. Your original stays saved.
        </p>
        <output>
          {setup.kind !== current.kind
            ? 'Switch back to the original activity to compare.'
            : !diff.length
              ? 'Starting setup restored'
              : diff.length === 1
                ? 'One change · ' +
                  diff[0].key +
                  ' from ' +
                  diff[0].from +
                  ' to ' +
                  diff[0].to
                : diff.length +
                  ' changes · ' +
                  diff.map((d) => d.key).join(', ')}
        </output>
      </div>
      <div>
        <button onClick={() => window.location.reload()}>Restore setup</button>
        <StaticLink href="/notebook">Notebook</StaticLink>
      </div>
    </aside>
  );
}
