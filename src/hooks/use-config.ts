"use client";

import { useState, useEffect, useCallback } from "react";
import { OIDCConfig } from "@/lib/types";

const STORAGE_KEY = "oidc-debug-config";

export function useConfig() {
  const [config, setConfig] = useState<OIDCConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrating from localStorage is intentional
        setConfig(JSON.parse(stored));
      } catch {
        // ignore
      }
    }
    setLoading(false);
  }, []);

  const save = useCallback(async (newConfig: OIDCConfig) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newConfig));
    setConfig(newConfig);

    await fetch("/api/auth-config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newConfig),
    });
  }, []);

  const clear = useCallback(async () => {
    localStorage.removeItem(STORAGE_KEY);
    setConfig(null);
  }, []);

  return { config, save, clear, loading, isConfigured: !!config };
}
