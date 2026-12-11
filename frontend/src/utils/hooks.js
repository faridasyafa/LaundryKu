import { useCallback, useEffect, useRef, useState } from 'react';

/** Memuat data async dengan state loading / error / data + reload(). */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ loading: true, error: null, data: null });
  const seq = useRef(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);
  const reload = useCallback(() => {
    const my = ++seq.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    run()
      .then((data) => my === seq.current && setState({ loading: false, error: null, data }))
      .catch((error) => {
        if (my !== seq.current) return;
        if (error?.code === 'SESSION_EXPIRED' || error?.code === 'FORBIDDEN') return;
        setState({ loading: false, error, data: null });
      });
  }, [run]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { ...state, reload, setData: (data) => setState((s) => ({ ...s, data })) };
}

export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
