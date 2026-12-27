'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

import {
  createStarterNotebook,
  loadNotebook,
  makeEntry,
  makeProfile,
  mergeNotebooks,
  parseNotebookFile,
  saveNotebook,
  type NotebookEntryDraft,
  type NotebookState,
} from '@/lib/notebook';

type NotebookContextValue = {
  notebook: NotebookState;
  ready: boolean;
  storageError: boolean;
  createProfile: (nickname: string, avatar: string) => void;
  chooseProfile: (profileId: string) => void;
  saveExperiment: (draft: NotebookEntryDraft) => string;
  deleteExperiment: (entryId: string) => void;
  updateNote: (
    entryId: string,
    field: 'observation' | 'reflection',
    text: string,
  ) => void;
  importNotebook: (text: string) => void;
  eraseActiveProfile: () => void;
};

const NotebookContext = createContext<NotebookContextValue | null>(null);

export function ScienceNotebookProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [notebook, setNotebook] = useState<NotebookState>(
    createStarterNotebook,
  );
  const [storageError, setStorageError] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void loadNotebook()
      .then((saved) => {
        if (saved) setNotebook(saved);
      })
      .catch(() => setStorageError(true))
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready && !storageError)
      void saveNotebook(notebook).catch(() => setStorageError(true));
  }, [notebook, ready, storageError]);

  const value = useMemo<NotebookContextValue>(
    () => ({
      notebook,
      ready,
      storageError,
      createProfile: (nickname, avatar) =>
        setNotebook((current) => {
          const profile = makeProfile(
            nickname,
            avatar,
            current.profiles.length,
          );
          return {
            ...current,
            profiles: [...current.profiles, profile].slice(0, 4),
            activeProfileId: profile.id,
          };
        }),
      chooseProfile: (activeProfileId) =>
        setNotebook((current) =>
          current.profiles.some((profile) => profile.id === activeProfileId)
            ? { ...current, activeProfileId }
            : current,
        ),
      saveExperiment: (draft) => {
        const entry = makeEntry(notebook.activeProfileId, draft);
        setNotebook((current) => ({
          ...current,
          entries: [...current.entries, entry].slice(-500),
        }));
        return entry.id;
      },
      deleteExperiment: (entryId) =>
        setNotebook((current) => ({
          ...current,
          entries: current.entries.filter((entry) => entry.id !== entryId),
        })),
      updateNote: (entryId, field, text) =>
        setNotebook((current) => ({
          ...current,
          entries: current.entries.map((entry) =>
            entry.id === entryId
              ? { ...entry, [field]: text.slice(0, 500) }
              : entry,
          ),
        })),
      importNotebook: (text) => {
        const incoming = parseNotebookFile(text);
        setNotebook((current) => mergeNotebooks(current, incoming));
      },
      eraseActiveProfile: () =>
        setNotebook((current) => {
          const remainingProfiles = current.profiles.filter(
            (profile) => profile.id !== current.activeProfileId,
          );
          if (!remainingProfiles.length) return createStarterNotebook();
          return {
            ...current,
            profiles: remainingProfiles,
            activeProfileId: remainingProfiles[0].id,
            entries: current.entries.filter(
              (entry) => entry.profileId !== current.activeProfileId,
            ),
          };
        }),
    }),
    [notebook, ready, storageError],
  );

  return (
    <NotebookContext.Provider value={value}>
      {storageError && (
        <p
          role="alert"
          className="bg-amber-100 p-3 text-center text-sm text-amber-950"
        >
          Notebook storage unavailable. New entries last only on this page. Copy
          important results before leaving.
        </p>
      )}
      {children}
    </NotebookContext.Provider>
  );
}

export function useScienceNotebook() {
  const context = useContext(NotebookContext);
  if (!context)
    throw new Error(
      'useScienceNotebook must be used inside ScienceNotebookProvider.',
    );
  return context;
}
