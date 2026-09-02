import type { Metadata } from 'next';

import { ScienceNotebook } from '@/components/science-notebook';

export const metadata: Metadata = {
  title: 'My Science Notebook — Wonderlab',
  description:
    'Save science discoveries privately on this device—no account or password needed.',
};

export default function NotebookPage() {
  return <ScienceNotebook />;
}
