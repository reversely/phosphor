"use client";

import { useSyncExternalStore } from "react";
import type { Finish, Licence, MaskColor, SilkColor } from "./pieces";

/**
 * Demo state kept in this browser only: what was "bought" and what was listed. Every read and write
 * is guarded, so private windows and blocked storage just behave as empty.
 */

export interface Purchase {
  id: string;
  title: string;
  maker: string;
  priceUsd: number;
  at: string;
  reference: string;
}

export interface Listing {
  id: string;
  title: string;
  maker: string;
  priceUsd: number;
  licence: Licence;
  mask: MaskColor;
  silk: SilkColor;
  finish: Finish;
  widthMm: number;
  heightMm: number;
  story: string;
  top: string;
  bottom: string | null;
  files: string[];
  at: string;
}

const KEYS = { purchases: "phosphor-purchases-v1", listings: "phosphor-listings-v1" } as const;
const EVENT = "phosphor-store";

function read<T>(key: string): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function write<T>(key: string, value: T[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(EVENT));
    return true;
  } catch {
    return false;
  }
}

const cache = new Map<string, { raw: string | null; value: unknown[] }>();

function snapshot<T>(key: string): T[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    raw = null;
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T[];
  const value = read<T>(key);
  cache.set(key, { raw, value });
  return value;
}

const EMPTY: never[] = [];

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function usePurchases() {
  return useSyncExternalStore(subscribe, () => snapshot<Purchase>(KEYS.purchases), () => EMPTY as Purchase[]);
}

export function useListings() {
  return useSyncExternalStore(subscribe, () => snapshot<Listing>(KEYS.listings), () => EMPTY as Listing[]);
}

export function addPurchase(p: Purchase) {
  const list = read<Purchase>(KEYS.purchases).filter((x) => x.id !== p.id);
  return write(KEYS.purchases, [p, ...list]);
}

export function addListing(l: Listing) {
  const list = read<Listing>(KEYS.listings).filter((x) => x.id !== l.id);
  if (write(KEYS.listings, [l, ...list])) return true;
  // Storage is small. Drop the back render and try once more before giving up.
  return write(KEYS.listings, [{ ...l, bottom: null }, ...list]);
}

export function removeListing(id: string) {
  return write(KEYS.listings, read<Listing>(KEYS.listings).filter((x) => x.id !== id));
}
