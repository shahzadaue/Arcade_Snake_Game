import { PastRunSummary } from '../types/game';

const RUN_HISTORY_KEY = 'snake_game_run_history_v1';
const MAX_HISTORY_RUNS = 10;

export function loadRunHistory(): PastRunSummary[] {
  try {
    const raw = localStorage.getItem(RUN_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendRunHistory(run: PastRunSummary): PastRunSummary[] {
  const existing = loadRunHistory();
  const updated = [run, ...existing].slice(0, MAX_HISTORY_RUNS);
  try {
    localStorage.setItem(RUN_HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
  return updated;
}

export function clearRunHistory(): PastRunSummary[] {
  try {
    localStorage.removeItem(RUN_HISTORY_KEY);
  } catch {
    // ignore
  }
  return [];
}
