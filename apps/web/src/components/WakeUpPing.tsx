"use client";

import { useEffect } from "react";
import { urls } from "@/lib/endpoints";

export function WakeUpPing() {
  useEffect(() => {
    // Silently wake up the Render backend while the user explores the landing page
    fetch(`${urls.engine}/health`, {
      signal: AbortSignal.timeout(60000),
    }).catch(() => {});
  }, []);

  return null;
}
