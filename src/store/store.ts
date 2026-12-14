// A tiny external store with localStorage persistence for demo mode.
// All reads go through `useAppState`, all writes through `setState`, so a
// future Supabase-backed adapter only needs to replace load/save.

import { useSyncExternalStore } from 'react';
import { createDemoState, SCHEMA_VERSION } from '../data/demo';
import type { AppState } from '../lib/types';

export const STORAGE_KEY = 'kosts.demo.v1';

type Listener = () => void;
const listeners = new Set<Listener>();

function isValidState(value: unknown): value is AppState {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<AppState>;
  return (
    v.schemaVersion === SCHEMA_VERSION &&
    !!v.settings &&
    Array.isArray(v.ingredients) &&
    Array.isArray(v.menuItems) &&
    Array.isArray(v.expenses) &&
    Array.isArray(v.revenue)
  );
}

function readStorage(): AppState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** True when the browser refused to save (private mode, storage full, disabled). */
export let storageAvailable = true;

function writeStorage(s: AppState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
}

function initialState(): AppState {
  if (typeof window === 'undefined') return createDemoState();
  const stored = readStorage();
  if (stored) return stored;
  const fresh = createDemoState();
  writeStorage(fresh);
  return fresh;
}

let state: AppState = initialState();

function emit() {
  for (const l of listeners) l();
}

export function getState(): AppState {
  return state;
}

export function setState(updater: (s: AppState) => AppState): void {
  state = updater(state);
  writeStorage(state);
  emit();
}

export function replaceState(next: AppState): void {
  state = next;
  writeStorage(state);
  emit();
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Keep several open tabs in sync.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY) return;
    const next = readStorage();
    if (next) {
      state = next;
      emit();
    }
  });
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}
