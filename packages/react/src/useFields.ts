import { useCallback, useState, useSyncExternalStore } from 'react';
import type { AnyField } from './core/field.js';
import { everyField } from './core/form.js';

/** Redraws the component when any of the fields, or their follow-up questions, change. */
export function useFieldChanges(fields: readonly AnyField[]) {
  const all = everyField(fields);
  // Keeps the same list while its fields are the same, so we only stop and start listening when they change.
  const [listened, setListened] = useState(all);
  const isSame = all.length === listened.length && all.every((field, i) => field === listened[i]);
  if (!isSame) setListened(all);

  const current = isSame ? listened : all;
  const subscribe = useCallback(
    (listener: () => void) => {
      const stops = current.map((field) => field.subscribe(listener));
      return () => stops.forEach((stop) => stop());
    },
    [current],
  );
  const versions = () => current.map((field) => field.version).join();
  useSyncExternalStore(subscribe, versions, versions);
}

/**
 * Makes a form's fields once and keeps them for as long as the component is on the page. The component redraws
 * when an answer or error changes, so it can show or use them.
 *
 *     const { fullName } = useFields(() => ({ fullName: new TextField('full-name', 'Full name') }));
 */
export function useFields<T extends Record<string, AnyField>>(create: () => T): T {
  const [fields] = useState(create);
  useFieldChanges(Object.values(fields));
  return fields;
}
