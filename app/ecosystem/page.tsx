import type { Metadata } from 'next';

import { EcosystemLab } from '@/components/ecosystem-lab';

export const metadata: Metadata = {
  title: 'Ecosystem Lab — Wonderlab',
  description:
    'Build food webs and experiment with populations, resources and environmental change in a kid-friendly ecosystem model.',
};

export default function EcosystemPage() {
  return <EcosystemLab />;
}
