import { useEffect, useState } from "react";

type State<T> = { data: T | null; error: boolean; loading: boolean };

/** Runs an async loader whenever deps change; ignores stale responses. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<State<T>>({ data: null, error: false, loading: true });

  useEffect(() => {
    let active = true;
    setState((s) => ({ ...s, loading: true, error: false }));
    load()
      .then((data) => active && setState({ data, error: false, loading: false }))
      .catch(() => active && setState({ data: null, error: true, loading: false }));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}
