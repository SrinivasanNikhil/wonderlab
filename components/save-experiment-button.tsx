'use client';
import { useOriginal } from './replay';

import { StaticLink } from './static-link';
import { useState } from 'react';
import { BookCheck, BookPlus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useScienceNotebook } from '@/components/science-notebook-provider';
import type { NotebookEntryDraft } from '@/lib/notebook';

export function Predict({
  prompt,
  value,
  onChange,
}: {
  prompt: string;
  value: string;
  onChange: (text: string) => void;
}) {
  return (
    <label className="trial-field">
      <strong>My prediction</strong> <span>{prompt}</span>
      <textarea
        rows={2}
        maxLength={240}
        placeholder="I think… because…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function Observation({ id, value }: { id: string; value: string }) {
  const { updateNote } = useScienceNotebook();
  return (
    <label className="trial-field">
      <strong>My observation</strong>
      <textarea
        rows={2}
        maxLength={500}
        value={value}
        placeholder="I saw… The number changed from… to…"
        onChange={(e) => updateNote(id, 'observation', e.target.value)}
      />
    </label>
  );
}

export function SaveExperimentButton({
  experiment,
  disabled = false,
  className = '',
  saveKey,
}: {
  experiment: NotebookEntryDraft;
  disabled?: boolean;
  className?: string;
  saveKey?: string;
}) {
  const { notebook, saveExperiment, ready, storageError } =
    useScienceNotebook();
  const source = useOriginal();
  const parent =
    source && source.setup.kind === experiment.setup?.kind
      ? source.entry
      : undefined;
  const [savedFingerprint, setSavedFingerprint] = useState('');
  const [id, setId] = useState('');
  const entry = notebook.entries.find(
    (item) => item.id === id && item.profileId === notebook.activeProfileId,
  );
  const fingerprint = saveKey ?? JSON.stringify(experiment);
  const canCompare = notebook.entries.some(
    (item) =>
      item.profileId === notebook.activeProfileId &&
      item.id !== id &&
      item.lab === experiment.lab,
  );
  const saved = !!entry && savedFingerprint === fingerprint;

  return (
    <>
      <Button
        variant="outline"
        className={className}
        disabled={disabled || !ready || saved || notebook.entries.length >= 500}
        onClick={() => {
          setId(saveExperiment({ ...experiment, originalId: parent?.id }));
          setSavedFingerprint(fingerprint);
        }}
      >
        {saved ? <BookCheck /> : <BookPlus />}
        <span aria-live="polite">
          {storageError
            ? saved
              ? 'Added to this page only'
              : 'Keep on this page'
            : saved
              ? 'Saved!'
              : parent
                ? 'Save new trial'
                : 'Save to notebook'}
        </span>
      </Button>
      {!saved && notebook.entries.length >= 500 && (
        <p>Notebook full. Export a copy and remove a trial to make space.</p>
      )}
      {saved && (
        <div className="trial-saved">
          <Observation id={id} value={entry.observation} />
          {!storageError && (
            <StaticLink
              href={
                parent
                  ? '/notebook#pair=' + encodeURIComponent(id)
                  : canCompare
                    ? '/notebook#compare-' + experiment.lab
                    : '/notebook'
              }
            >
              {parent
                ? 'Compare with original'
                : canCompare
                  ? 'Open notebook & compare'
                  : 'Open notebook'}
            </StaticLink>
          )}
        </div>
      )}
    </>
  );
}
