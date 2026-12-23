/**
 * Shared canvas master-data hydrate: wait for JWT, load independently, surface errors.
 * No mocks / LocalStorage-as-DB — callers pass real API loaders.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { hasAccessToken } from './iframeAuth';
import { whenCanvasAuthReady } from './waitAuth';

export type MasterHydrateState<T> = {
  data: T;
  loading: boolean;
  error: string;
  reload: () => void;
};

type Options<T> = {
  /** e.g. mahaly-purchases-auth-ready */
  authEvent: string;
  /** Initial empty value (array or object) */
  initial: T;
  /** Loader; throw on hard failure */
  load: () => Promise<T>;
  /** Treat as "keep previous" when true (e.g. empty list after error) */
  keepPreviousOnEmpty?: (next: T) => boolean;
  debounceMs?: number;
};

export function useMasterHydrate<T>({
  authEvent,
  initial,
  load,
  keepPreviousOnEmpty,
  debounceMs = 250,
}: Options<T>): MasterHydrateState<T> {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const cancelledRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const run = useCallback(async () => {
    if (!hasAccessToken()) return;
    setLoading(true);
    setError('');
    try {
      const next = await load();
      if (cancelledRef.current) return;
      if (keepPreviousOnEmpty?.(next)) {
        setData((prev) => prev);
      } else {
        setData(next);
      }
    } catch (e: any) {
      if (!cancelledRef.current) {
        setError(e?.message || String(e));
      }
    } finally {
      if (!cancelledRef.current) setLoading(false);
    }
  }, [load, keepPreviousOnEmpty]);

  const reload = useCallback(() => {
    void run();
  }, [run]);

  useEffect(() => {
    cancelledRef.current = false;
    const schedule = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        void run();
      }, debounceMs);
    };
    const stop = whenCanvasAuthReady(authEvent, schedule);
    return () => {
      cancelledRef.current = true;
      stop();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [authEvent, debounceMs, run]);

  return { data, loading, error, reload };
}

/** Fire-and-forget parallel loads that never fail the whole batch. */
export async function loadSettled<T extends Record<string, () => Promise<unknown>>>(
  loaders: T,
): Promise<{
  results: { [K in keyof T]: Awaited<ReturnType<T[K]>> | null };
  errors: Partial<Record<keyof T, string>>;
}> {
  const keys = Object.keys(loaders) as (keyof T)[];
  const settled = await Promise.allSettled(keys.map((k) => loaders[k]()));
  const results = {} as { [K in keyof T]: Awaited<ReturnType<T[K]>> | null };
  const errors: Partial<Record<keyof T, string>> = {};
  keys.forEach((k, i) => {
    const r = settled[i];
    if (r.status === 'fulfilled') {
      results[k] = r.value as Awaited<ReturnType<T[typeof k]>>;
    } else {
      results[k] = null;
      errors[k] = r.reason?.message || String(r.reason);
    }
  });
  return { results, errors };
}
