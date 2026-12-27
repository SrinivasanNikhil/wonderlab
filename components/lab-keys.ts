import type { KeyboardEvent } from 'react';

// Both lab modes stay mounted so changing tabs never discards an experiment.
export function switchLabTab(event: KeyboardEvent<HTMLDivElement>) {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const tabs = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
  );
  const current = tabs.findIndex((tab) => tab === event.target);
  if (current < 0) return;
  let next: number;
  switch (event.key) {
    case 'Home':
      next = 0;
      break;
    case 'End':
      next = tabs.length - 1;
      break;
    case 'ArrowLeft':
    case 'ArrowUp':
      next = (current + tabs.length - 1) % tabs.length;
      break;
    case 'ArrowRight':
    case 'ArrowDown':
      next = (current + 1) % tabs.length;
      break;
    default:
      return;
  }
  event.preventDefault();
  tabs[next].focus();
  tabs[next].click();
}
