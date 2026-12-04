import { useCallback, useEffect, useState } from 'react';
import { useAppStore } from '@/store/useAppStore';

interface QueryState<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
  reload: () => void;
}

/**
 * Runs an async query against the repositories and re-runs it whenever the
 * global `dataVersion` changes (i.e. after any write) or the provided deps
 * change. SQLite remains the single source of truth; this hook just keeps the
 * screen in sync.
 */
export function useQuery<T>(
  query: () => Promise<T>,
  deps: readonly unknown[] = [],
): QueryState<T> {
  const dataVersion = useAppStore((s) => s.dataVersion);
  const hydrated = useAppStore((s) => s.hydrated);
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    if (!hydrated) return;
    setLoading(true);
    query()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error(String(err)));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataVersion, hydrated, tick, ...deps]);

  return { data, loading, error, reload };
}
