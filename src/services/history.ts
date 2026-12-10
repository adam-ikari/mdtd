/**
 * Undo / redo stack helpers. Kept independent from the store so the stack
 * behavior can be tested without React or Zustand.
 */

export interface History<T> {
  past: T[];
  future: T[];
}

export function emptyHistory<T>(): History<T> {
  return { past: [], future: [] };
}

/**
 * Records a snapshot before a change and drops the redo branch.
 */
export function record<T>(history: History<T>, snapshot: T, limit = 100): History<T> {
  return {
    past: [...history.past, snapshot].slice(-limit),
    future: [],
  };
}

/**
 * Restores the most recent snapshot. Returns null when there is nothing to undo.
 */
export function undo<T>(
  history: History<T>,
  current: T,
): { history: History<T>; restored: T } | null {
  const restored = history.past[history.past.length - 1];
  if (restored === undefined) return null;

  return {
    restored,
    history: {
      past: history.past.slice(0, -1),
      future: [...history.future, current],
    },
  };
}

/**
 * Reapplies the most recently undone snapshot. Returns null when there is nothing to redo.
 */
export function redo<T>(
  history: History<T>,
  current: T,
): { history: History<T>; restored: T } | null {
  const restored = history.future[history.future.length - 1];
  if (restored === undefined) return null;

  return {
    restored,
    history: {
      past: [...history.past, current],
      future: history.future.slice(0, -1),
    },
  };
}
