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
  createProfile: (nickname: string, avatar: string) => void;
  chooseProfile: (profileId: string) => void;
  saveExperiment: (draft: NotebookEntryDraft) => void;
  deleteExperiment: (entryId: string) => void;
  updateReflection: (entryId: string, reflection: string) => void;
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
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void loadNotebook()
      .then((saved) => {
        if (saved) setNotebook(saved);
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) void saveNotebook(notebook).catch(() => undefined);
  }, [notebook, ready]);

  const value = useMemo<NotebookContextValue>(
    () => ({
      notebook,
      ready,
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
      saveExperiment: (draft) =>
        setNotebook((current) => ({
          ...current,
          entries: [
            ...current.entries,
            makeEntry(current.activeProfileId, draft),
          ].slice(-500),
        })),
      deleteExperiment: (entryId) =>
        setNotebook((current) => ({
          ...current,
          entries: current.entries.filter((entry) => entry.id !== entryId),
        })),
      updateReflection: (entryId, reflection) =>
        setNotebook((current) => ({
          ...current,
          entries: current.entries.map((entry) =>
            entry.id === entryId
              ? { ...entry, reflection: reflection.slice(0, 500) }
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
    [notebook, ready],
  );

  return (
    <NotebookContext.Provider value={value}>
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
