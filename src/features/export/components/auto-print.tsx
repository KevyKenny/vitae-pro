"use client";

import { useEffect } from "react";

export function AutoPrint({ enabled }: { enabled: boolean }) {
  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    let timer: number | undefined;

    const tryPrint = () => {
      if (cancelled) return;
      const ready = document.querySelector('[data-document-ready="true"]');
      if (ready) {
        window.print();
        return;
      }
      timer = window.setTimeout(tryPrint, 100);
    };

    timer = window.setTimeout(tryPrint, 100);

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [enabled]);

  return null;
}
