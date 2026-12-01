// Tiny data-fetching hook: handles loading, error, pull-to-refresh and focus-refetch.
import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

export function useApi(fetcher, deps = [], { refetchOnFocus = true } = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    setError('');
    try { const d = await fetcher(); setData(d); }
    catch (e) { setError(e.message || 'Could not load.'); }
    finally { isRefresh ? setRefreshing(false) : setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => { load(false); /* eslint-disable-next-line */ }, deps);

  useFocusEffect(useCallback(() => {
    if (refetchOnFocus) load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps));

  return { data, error, loading, refreshing, reload: () => load(false), refresh: () => load(true), setData };
}
