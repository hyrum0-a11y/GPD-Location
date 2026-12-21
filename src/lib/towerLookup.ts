import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import type { Tower } from '../../modules/gnss-cell/types';
import { cdmaFix, cellIdentity, needsLookup, opencellidUrl, parseOpencellid, type Lookup, type TowerFix } from './towerDb';

const KEY_STORE = 'opencellid.key';
const CACHE_STORE = 'towers.cache.v1';

let apiKey: string | null = null;
let cache: Record<string, Lookup> = {};
let loaded: Promise<void> | null = null;
const listeners = new Set<() => void>();
const inFlight = new Set<string>();

function emit() {
  listeners.forEach((l) => l());
}

function load(): Promise<void> {
  loaded ??= (async () => {
    const [k, c] = await Promise.all([AsyncStorage.getItem(KEY_STORE), AsyncStorage.getItem(CACHE_STORE)]);
    apiKey = k || null;
    try {
      cache = c ? JSON.parse(c) : {};
    } catch {
      cache = {};
    }
    emit();
  })();
  return loaded;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function saveCache() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => AsyncStorage.setItem(CACHE_STORE, JSON.stringify(cache)).catch(() => {}), 1000);
}

export async function setApiKey(k: string) {
  await load();
  apiKey = k.trim() || null;
  // A new key deserves a fresh try at cells that failed with the old one.
  for (const [id, l] of Object.entries(cache)) if (l.status === 'error') delete cache[id];
  await AsyncStorage.setItem(KEY_STORE, apiKey ?? '');
  saveCache();
  emit();
}

export async function clearTowerCache() {
  await load();
  cache = {};
  await AsyncStorage.removeItem(CACHE_STORE);
  emit();
}

function useStore<T>(read: () => T): T {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    load();
    return () => {
      listeners.delete(l);
    };
  }, []);
  return read();
}

export function useApiKey(): { key: string | null; cached: number } {
  return useStore(() => ({ key: apiKey, cached: Object.values(cache).filter((l) => l.status === 'found').length }));
}

async function lookup(t: Tower, id: string) {
  const url = apiKey ? opencellidUrl(t, apiKey) : null;
  if (!url || inFlight.has(id)) return;
  inFlight.add(id);
  try {
    const res = await fetch(url);
    const body = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    cache[id] = parseOpencellid(body, Date.now());
  } catch {
    cache[id] = { status: 'error', message: 'No connection', at: Date.now() };
  } finally {
    inFlight.delete(id);
    saveCache();
    emit();
  }
}

export type TowerPlace = { fix: TowerFix | null; state: 'found' | 'missing' | 'error' | 'pending' | 'no-id' | 'no-key'; message?: string };

/** Database position for each tower (keyed by list index), looking up new cells in the background. */
export function useTowerPlaces(towers: Tower[]): TowerPlace[] {
  const store = useStore(() => ({ key: apiKey, cache }));
  const ids = towers.map(cellIdentity);
  const signature = ids.join('|');
  useEffect(() => {
    if (!store.key) return;
    const now = Date.now();
    towers.forEach((t, i) => {
      const id = ids[i];
      if (id && !cdmaFix(t) && needsLookup(cache[id], now)) lookup(t, id);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, store.key]);

  return towers.map((t, i) => {
    const cdma = cdmaFix(t);
    if (cdma) return { fix: cdma, state: 'found' };
    const id = ids[i];
    if (!id) return { fix: null, state: 'no-id' };
    const l = cache[id];
    if (l?.status === 'found') return { fix: l.fix, state: 'found' };
    if (!store.key) return { fix: null, state: 'no-key' };
    if (!l) return { fix: null, state: 'pending' };
    if (l.status === 'missing') return { fix: null, state: 'missing' };
    return { fix: null, state: 'error', message: l.message };
  });
}
