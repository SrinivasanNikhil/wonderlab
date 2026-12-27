'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';

type Lab = 'solar' | 'light' | 'mix' | 'meadow' | 'chemistry';

// The original stays in the document so showing the live view never moves a
// slider under a finger. A portal escapes card clipping and animated ancestors.
export function LiveStage({
  lab,
  children,
  compact = children,
  action,
  hasSelection = false,
}: {
  lab: Lab;
  children: ReactNode;
  compact?: ReactNode;
  action?: ReactNode;
  hasSelection?: boolean;
}) {
  const preview = useRef<HTMLElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const [folded, setFolded] = useState(false);

  useEffect(() => {
    const stage = marker.current?.nextElementSibling;
    const workspace = stage?.closest('[data-live-workspace]');
    const header = workspace?.closest('main')?.querySelector('header');
    if (!stage || !workspace) return;
    let frame = 0;
    let adjusting = false;
    const measure = () => {
      frame = 0;
      const area = workspace.getBoundingClientRect();
      const rect = stage.getBoundingClientRect();
      const edge = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
      const height = window.innerHeight;
      // In Chemistry the controls precede the full stage. Show the first
      // selection even while the top of the element picker is still visible.
      const start =
        lab === 'chemistry' && hasSelection ? height * 0.55 : edge + 4;
      const active =
        area.width > 0 && area.top <= start && area.bottom > edge + 72;
      const above = rect.top < edge - 8;
      const below = lab === 'chemistry' && rect.bottom > height + 8;
      // A wide optics bench can clip the target even with the stage on screen.
      const cropped =
        adjusting &&
        stage.scrollWidth > stage.clientWidth &&
        rect.bottom > edge &&
        rect.bottom < height;
      if (!(active && (above || below)) && !cropped) {
        setPosition(null);
        return;
      }
      // Keep the second column clear when the stage has its own column.
      const sideBySide = rect.width < area.width * 0.8 && lab !== 'chemistry';
      const left = Math.round(
        sideBySide
          ? rect.left + rect.width / 2
          : document.documentElement.clientWidth / 2,
      );
      const width = Math.min(
        560,
        Math.floor(
          sideBySide ? rect.width : document.documentElement.clientWidth - 12,
        ),
      );
      const top = Math.ceil(edge) + 4;
      setPosition((old) =>
        old?.top === top && old.left === left && old.width === width
          ? old
          : { top, left, width },
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const checkControl = (event: Event) => {
      adjusting =
        event.target instanceof Element &&
        event.target.matches('input[type=range],button[aria-label^="Move "]');
      schedule();
    };
    if (lab === 'light') {
      workspace.addEventListener('pointerdown', checkControl);
      workspace.addEventListener('focusin', checkControl);
    }
    // A keyboard user can tab backwards into the part covered by the preview.
    let focusFrame = 0;
    const revealFocus = () => {
      cancelAnimationFrame(focusFrame);
      focusFrame = requestAnimationFrame(() => {
        const target = document.activeElement;
        if (!target?.matches(':focus-visible') || !workspace.contains(target))
          return;
        const box = target.getBoundingClientRect();
        const cover = preview.current?.getBoundingClientRect();
        const orbit =
          lab === 'solar' && target.closest('aside')
            ? workspace.querySelector('.simulation-card')
            : null;
        const obstacle =
          cover ??
          (orbit && getComputedStyle(orbit).position === 'sticky'
            ? orbit.getBoundingClientRect()
            : null);
        if (
          obstacle &&
          box.left < obstacle.right &&
          box.right > obstacle.left &&
          box.top < obstacle.bottom &&
          box.bottom > obstacle.top &&
          box.height < window.innerHeight - obstacle.bottom
        ) {
          window.scrollBy({
            top: box.top - obstacle.bottom - 16,
            behavior: 'instant',
          });
        }
      });
    };
    workspace.addEventListener('focusin', revealFocus);
    const observer = new ResizeObserver(schedule);
    observer.observe(stage);
    observer.observe(workspace);
    if (header) observer.observe(header);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    measure();
    return () => {
      workspace.removeEventListener('pointerdown', checkControl);
      workspace.removeEventListener('focusin', checkControl);
      workspace.removeEventListener('focusin', revealFocus);
      cancelAnimationFrame(focusFrame);
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [lab, hasSelection]);

  return (
    <>
      <span ref={marker} hidden />
      {children}
      {position !== null &&
        createPortal(
          <aside
            ref={preview}
            className="live-stage"
            data-lab={lab}
            data-folded={folded}
            style={folded ? { top: position.top } : position}
            aria-label="Live stage"
          >
            <div className="live-stage-bar">
              <button
                type="button"
                aria-label={folded ? 'Show stage' : 'Minimize live view'}
                aria-expanded={!folded}
                onClick={() => setFolded(!folded)}
              >
                {folded ? <ChevronDown /> : <ChevronUp />}{' '}
                {folded ? 'Show stage' : 'Live view'}
              </button>
              {!folded && action}
            </div>
            {!folded && (
              <div className="live-picture" aria-hidden="true" inert>
                {compact}
              </div>
            )}
          </aside>,
          document.body,
        )}
    </>
  );
}
