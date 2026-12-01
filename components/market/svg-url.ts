"use client";

import { useEffect, useMemo } from "react";

/**
 * A short blob: URL for an SVG string, made once per string and released when it changes. Data URLs
 * of large renders cost over a second to encode and parse, and were rebuilt on every keystroke.
 */
export function useSvgUrl(svg: string | null | undefined) {
  const url = useMemo(() => (svg && typeof window !== "undefined" ? URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })) : null), [svg]);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  return url;
}
