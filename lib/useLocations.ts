"use client";

import { useEffect, useState } from "react";
import type { McDonaldsResponse } from "./types";

type State = {
  data: McDonaldsResponse | null;
  loading: boolean;
  error: string | null;
};

export function useLocations() {
  const [state, setState] = useState<State>({ data: null, loading: true, error: null });

  useEffect(() => {
    let mounted = true;
    const ctrl = new AbortController();

    (async () => {
      try {
        const res = await fetch("/api/mcd", { signal: ctrl.signal });
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        const json = (await res.json()) as McDonaldsResponse;
        if (mounted) setState({ data: json, loading: false, error: null });
      } catch (err: any) {
        if (!mounted || err?.name === "AbortError") return;
        setState({ data: null, loading: false, error: err?.message || "Unknown error" });
      }
    })();

    return () => {
      mounted = false;
      ctrl.abort();
    };
  }, []);

  return state;
}
