"use client";

import { useEffect, useRef, useState } from "react";
import type { McDonaldsResponse } from "./types";

type State = {
  data: McDonaldsResponse | null;
  loading: boolean;
  error: string | null;
};

export function useLocations() {
  const [state, setState] = useState<State>({ data: null, loading: true, error: null });
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    (async () => {
      try {
        const res = await fetch("/api/mcd", { signal: ctrl.signal });
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        const json = (await res.json()) as McDonaldsResponse;
        setState({ data: json, loading: false, error: null });
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        setState({ data: null, loading: false, error: err?.message || "Unknown error" });
      }
    })();

    return () => ctrl.abort();
  }, []);

  return state;
}
