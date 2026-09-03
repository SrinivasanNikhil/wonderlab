import type { ReactNode, SVGProps } from 'react';

/**
 * Small, dependency-free optics illustrations for the Light Lab.
 *
 * They follow Lucide's 24px/currentColor conventions so they can be used in
 * buttons and cards, but include the equipment details that generic icons do
 * not communicate. Pass `title` when the artwork conveys information; icons
 * next to visible text are presentational by default.
 */
export type OpticsArtworkProps = Omit<SVGProps<SVGSVGElement>, 'children'> & {
  size?: number | string;
  strokeWidth?: number;
  title?: string;
};

type ArtworkFrameProps = OpticsArtworkProps & {
  children: ReactNode;
};

function ArtworkFrame({
  children,
  size = 24,
  strokeWidth = 1.75,
  title,
  ...props
}: ArtworkFrameProps) {
  const isLabelled = Boolean(title);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={isLabelled ? 'img' : undefined}
      aria-label={isLabelled ? title : undefined}
      aria-hidden={isLabelled ? undefined : true}
      focusable="false"
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

export function MirrorIcon(props: OpticsArtworkProps) {
  return (
    <ArtworkFrame {...props}>
      <path d="m7.25 4.1 7.5-1.35 2 11.1-7.5 1.35z" />
      <path d="m8.85 6.05 4.45-.8" opacity=".6" />
      <path d="m9.4 8.2 2.5-.45" opacity=".6" />
      <path d="m13.25 15.2.65 3.55" />
      <path d="M10.65 21h6.5" />
      <path d="m13.9 18.75-2.05 2.15" />
      <path d="m13.9 18.75 2.7 1.25" />
    </ArtworkFrame>
  );
}

export function PrismIcon(props: OpticsArtworkProps) {
  return (
    <ArtworkFrame {...props}>
      <path d="m8.25 4.25-5.5 14h11z" />
      <path d="M2 9.15h4.2" />
      <path d="m11.15 10.25 9.85-3.1" opacity=".55" />
      <path d="m11.7 12.1 9.65-.1" opacity=".75" />
      <path d="m11.15 13.9 9.85 3.05" />
      <path d="M6.85 18.25 6.2 21" />
      <path d="M3.85 21h5" />
    </ArtworkFrame>
  );
}

export function LensIcon(props: OpticsArtworkProps) {
  return (
    <ArtworkFrame {...props}>
      <path d="M9.15 3.25c3.8 3.15 3.8 14.35 0 17.5" />
      <path d="M14.85 3.25c-3.8 3.15-3.8 14.35 0 17.5" />
      <path d="M2 7.5h7.8" opacity=".55" />
      <path d="M2 12h8.5" />
      <path d="M2 16.5h7.8" opacity=".55" />
      <path d="m14 7.5 8 4.5-8 4.5" />
      <circle cx="19.75" cy="12" r=".65" fill="currentColor" stroke="none" />
    </ArtworkFrame>
  );
}

export function MaterialSampleIcon(props: OpticsArtworkProps) {
  return (
    <ArtworkFrame {...props}>
      <path d="M5 3.25h12.5v15H5z" />
      <path d="M7.5 5.75h7.5v10H7.5z" opacity=".55" />
      <path d="M2 9h3M17.5 9H22" />
      <path d="M2 12h3M17.5 12H22" opacity=".7" />
      <path d="M2 15h3M17.5 15H22" opacity=".4" />
      <path d="M8 21h6.5" />
      <path d="m11.25 18.25-.8 2.75M11.25 18.25l1.6 2.75" />
    </ArtworkFrame>
  );
}

export function LightSourceIcon(props: OpticsArtworkProps) {
  return (
    <ArtworkFrame {...props}>
      <path d="M3 8.75h7.75v6.5H3z" />
      <path d="m10.75 9.6 3.5-2.25v9.3l-3.5-2.25" />
      <path d="M3 10.75H1.75v2.5H3" />
      <path d="m14.25 9.25 7-3.25M14.25 12h8M14.25 14.75l7 3.25" />
      <path d="M5.25 15.25 4.5 20h4.25l-.75-4.75" />
    </ArtworkFrame>
  );
}

export function ScreenTargetIcon(props: OpticsArtworkProps) {
  return (
    <ArtworkFrame {...props}>
      <rect x="4" y="3" width="14" height="14" rx="1" />
      <circle cx="11" cy="10" r="4" />
      <circle cx="11" cy="10" r="1.25" fill="currentColor" stroke="none" />
      <path d="M18 10h4M20.25 8.25 22 10l-1.75 1.75" />
      <path d="M11 17v4M7.75 21h6.5" />
    </ArtworkFrame>
  );
}
