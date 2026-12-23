import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

interface Script {
  initAll(scope?: Element): void;
  destroy(scope?: Element): void;
}

declare global {
  interface Window {
    NhswBehaviours?: Script;
    NhswDatePicker?: Script;
  }
}

/** The same as useLayoutEffect, but without a warning when a page is drawn on the server. */
export const useBrowserLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

/** Always holds the newest value, for listeners that outlive a render. */
export function useLatest<T>(value: T): RefObject<T> {
  const latest = useRef(value);
  useBrowserLayoutEffect(() => {
    latest.current = value;
  });
  return latest;
}

let warned = false;

/** Starts the design system's own scripts on part of the page. Returns a function that stops them. */
export function startScripts(element: Element): () => void {
  if (!window.NhswBehaviours || !window.NhswDatePicker) {
    if (!warned) {
      warned = true;
      console.warn(
        "The DHCW React components need the design system's scripts. Import dhcw-design-system/dist/nhsw-behaviours.js " +
          "and dhcw-design-system/dist/nhsw-date-picker.js before you draw your app.",
      );
    }
  }
  window.NhswBehaviours?.initAll(element);
  window.NhswDatePicker?.initAll(element);
  return () => {
    window.NhswBehaviours?.destroy(element);
    window.NhswDatePicker?.destroy(element);
  };
}

/**
 * Runs the design system's scripts on a component for as long as it's on the page. The scripts read their settings
 * once, so give the component a key that changes when those do.
 */
export function useScripts<E extends Element>(enabled = true): RefObject<E | null> {
  const ref = useRef<E>(null);
  useBrowserLayoutEffect(() => (enabled && ref.current ? startScripts(ref.current) : undefined), [enabled]);
  return ref;
}
