import type { Metadata } from 'next';

import { ChemistryLab } from '@/components/chemistry-lab';

export const metadata: Metadata = {
  title: 'Chemistry Lab — Wonderlab',
  description: 'Explore the periodic table and combine elements in two reviewed, kid-friendly chemistry labs.',
};

export default function ChemistryPage() {
  return <ChemistryLab />;
}
