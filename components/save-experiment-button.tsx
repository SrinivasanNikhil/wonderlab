'use client';

import { useState } from 'react';
import { BookCheck, BookPlus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useScienceNotebook } from '@/components/science-notebook-provider';
import type { NotebookEntryDraft } from '@/lib/notebook';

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
  const { saveExperiment, ready } = useScienceNotebook();
  const [savedFingerprint, setSavedFingerprint] = useState('');
  const fingerprint = saveKey ?? JSON.stringify(experiment);
  const saved = savedFingerprint === fingerprint;

  return (
    <Button
      variant="outline"
      className={className}
      disabled={disabled || !ready || saved}
      onClick={() => {
        saveExperiment(experiment);
        setSavedFingerprint(fingerprint);
      }}
    >
      {saved ? <BookCheck /> : <BookPlus />}
      <span aria-live="polite">{saved ? 'Saved!' : 'Save to notebook'}</span>
    </Button>
  );
}
