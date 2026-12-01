import type { Design } from "./types";

export const DESIGN_KEY = "phosphor-design-v1";
export const PUBLISHED_KEY = "phosphor-published-v1";

export function loadDesign(): Design | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(DESIGN_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Design;
  } catch {
    return null;
  }
}

export function saveDesign(design: Design) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(DESIGN_KEY, JSON.stringify(design));
}

export function loadPublished(): Design[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(PUBLISHED_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as Design[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function publishDesign(design: Design) {
  const copy = structuredClone(design);
  copy.sample = false;
  copy.id = `${design.template}-mine-${Date.now().toString(36)}`;
  copy.story = `${copy.story} Saved in this browser only — not a store listing.`;
  const next = [copy, ...loadPublished()].slice(0, 12);
  window.localStorage.setItem(PUBLISHED_KEY, JSON.stringify(next));
  return copy;
}
