import type { Metadata } from 'next';

import { LightLab } from '@/components/light-lab';

export const metadata: Metadata = {
  title: 'Light Lab — Wonderlab',
  description:
    'Turn mirrors, test materials, bend beams and split white light into a rainbow in a kid-friendly optics lab.',
};

export default function LightPage() {
  return <LightLab />;
}
