import { readSetup, type Setup } from './replay.ts';
export type NotebookLab = 'space' | 'chemistry' | 'ecosystem' | 'light';

export type NotebookProfile = {
  id: string;
  nickname: string;
  avatar: string;
  color: string;
  createdAt: string;
};

export type NotebookEntry = {
  id: string;
  profileId: string;
  setup?: Setup;
  originalId?: string;
  lab: NotebookLab;
  title: string;
  question: string;
  prediction: string;
  result: string;
  observation: string;
  reflection: string;
  details: Record<string, string>;
  createdAt: string;
};

export type NotebookState = {
  version: 1;
  profiles: NotebookProfile[];
  activeProfileId: string;
  entries: NotebookEntry[];
};

export type NotebookEntryDraft = Omit<
  NotebookEntry,
  'id' | 'profileId' | 'createdAt' | 'reflection' | 'observation'
>;

const STORAGE_KEY = 'wonderlab-science-notebook-v1';
const COLORS = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899'];

const makeId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export function createStarterNotebook(): NotebookState {
  const profileId = makeId();
  return {
    version: 1,
    profiles: [
      {
        id: profileId,
        nickname: 'Explorer',
        avatar: '🚀',
        color: COLORS[0],
        createdAt: new Date().toISOString(),
      },
    ],
    activeProfileId: profileId,
    entries: [],
  };
}

export function makeProfile(
  nickname: string,
  avatar: string,
  profileNumber: number,
): NotebookProfile {
  return {
    id: makeId(),
    nickname: cleanText(nickname, 24) || `Explorer ${profileNumber}`,
    avatar: cleanText(avatar, 4) || '🔬',
    color: COLORS[profileNumber % COLORS.length],
    createdAt: new Date().toISOString(),
  };
}

export function makeEntry(
  profileId: string,
  draft: NotebookEntryDraft,
): NotebookEntry {
  return {
    id: makeId(),
    profileId,
    lab: draft.lab,
    setup: readSetup(draft.lab, draft.setup),
    originalId: draft.originalId,
    title: cleanText(draft.title, 80) || 'Untitled experiment',
    question: cleanText(draft.question, 240),
    prediction: cleanText(draft.prediction, 240),
    result: cleanText(draft.result, 500),
    observation: '',
    reflection: '',
    details: Object.fromEntries(
      Object.entries(draft.details)
        .slice(0, 20)
        .map(([key, value]) => [cleanText(key, 40), cleanText(value, 120)]),
    ),
    createdAt: new Date().toISOString(),
  };
}

export function parseNotebookFile(text: string): NotebookState {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('That file is not a Wonderlab notebook.');
  }
  if (!isRecord(value) || value.version !== 1)
    throw new Error('This notebook version is not supported.');
  if (!Array.isArray(value.profiles) || !Array.isArray(value.entries))
    throw new Error('This notebook file is missing important information.');

  const profiles = value.profiles.slice(0, 4).map(parseProfile);
  if (!profiles.length)
    throw new Error('This notebook has no explorer profile.');
  const profileIds = new Set(profiles.map((profile) => profile.id));
  const entries = value.entries
    .slice(0, 500)
    .map(parseEntry)
    .filter((entry) => profileIds.has(entry.profileId));
  const requestedActive = cleanText(value.activeProfileId, 100);

  return {
    version: 1,
    profiles,
    activeProfileId: profileIds.has(requestedActive)
      ? requestedActive
      : profiles[0].id,
    entries,
  };
}

export function mergeNotebooks(
  current: NotebookState,
  incoming: NotebookState,
): NotebookState {
  const profiles = [...current.profiles];
  const profileIds = new Set(profiles.map((profile) => profile.id));
  for (const profile of incoming.profiles) {
    if (!profileIds.has(profile.id)) {
      profiles.push(profile);
      profileIds.add(profile.id);
    }
  }
  const entries = [...current.entries];
  const entryIds = new Set(entries.map((entry) => entry.id));
  for (const entry of incoming.entries) {
    if (!entryIds.has(entry.id)) {
      entries.push(entry);
      entryIds.add(entry.id);
    }
  }
  const keptProfiles = profiles.slice(0, 4);
  const keptProfileIds = new Set(keptProfiles.map((profile) => profile.id));
  return {
    ...current,
    profiles: keptProfiles,
    entries: entries
      .filter((entry) => keptProfileIds.has(entry.profileId))
      .slice(-500),
  };
}

export async function loadNotebook(): Promise<NotebookState | null> {
  if (typeof window === 'undefined') return null;
  const saved = window.localStorage.getItem(STORAGE_KEY);
  return saved ? parseNotebookFile(saved) : null;
}

export async function saveNotebook(state: NotebookState): Promise<void> {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function parseProfile(value: unknown): NotebookProfile {
  if (!isRecord(value))
    throw new Error('A profile in this notebook is damaged.');
  const id = cleanText(value.id, 100);
  const nickname = cleanText(value.nickname, 24);
  if (!id || !nickname)
    throw new Error('A profile in this notebook is incomplete.');
  return {
    id,
    nickname,
    avatar: cleanText(value.avatar, 4) || '🔬',
    color: /^#[0-9a-f]{6}$/i.test(cleanText(value.color, 7))
      ? cleanText(value.color, 7)
      : COLORS[0],
    createdAt: validDate(value.createdAt),
  };
}

function parseEntry(value: unknown): NotebookEntry {
  if (!isRecord(value))
    throw new Error('An experiment in this notebook is damaged.');
  const lab = value.lab;
  if (
    lab !== 'space' &&
    lab !== 'chemistry' &&
    lab !== 'ecosystem' &&
    lab !== 'light'
  )
    throw new Error('An experiment has an unknown lab type.');
  const details = isRecord(value.details)
    ? Object.fromEntries(
        Object.entries(value.details)
          .slice(0, 20)
          .map(([key, item]) => [cleanText(key, 40), cleanText(item, 120)]),
      )
    : {};
  const id = cleanText(value.id, 100);
  const profileId = cleanText(value.profileId, 100);
  if (!id || !profileId) throw new Error('An experiment is missing its owner.');
  return {
    id,
    profileId,
    lab,
    setup: readSetup(lab, value.setup),
    originalId: cleanText(value.originalId, 100) || undefined,
    title: cleanText(value.title, 80) || 'Untitled experiment',
    question: cleanText(value.question, 240),
    prediction: personalPrediction(cleanText(value.prediction, 240)),
    result: cleanText(value.result, 500),
    observation: cleanText(value.observation, 500),
    reflection: cleanText(value.reflection, 500),
    details,
    createdAt: validDate(value.createdAt),
  };
}

function cleanText(value: unknown, maximum: number) {
  return typeof value === 'string' ? value.trim().slice(0, maximum) : '';
}

function validDate(value: unknown) {
  const text = cleanText(value, 40);
  return text && Number.isFinite(Date.parse(text))
    ? new Date(text).toISOString()
    : new Date().toISOString();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function personalPrediction(text: string) {
  return [
    'Dashed path shown at launch.',
    'Predicted path hidden at launch.',
    'I chose organisms that I thought could share energy and recycle nutrients.',
    'I changed the setup and observed the calculated ray path.',
    'I ran this experiment without making a prediction.',
  ].includes(text)
    ? ''
    : text;
}

export function compareTrials(a: NotebookEntry, b: NotebookEntry) {
  const keys = new Set([...Object.keys(a.details), ...Object.keys(b.details)]);
  return Array.from(keys, (label) => {
    const left = Object.hasOwn(a.details, label) ? a.details[label] : undefined;
    const right = Object.hasOwn(b.details, label)
      ? b.details[label]
      : undefined;
    return {
      label,
      left,
      right,
      changed: left !== undefined && right !== undefined && left !== right,
    };
  }).sort((x, y) => Number(y.changed) - Number(x.changed));
}
