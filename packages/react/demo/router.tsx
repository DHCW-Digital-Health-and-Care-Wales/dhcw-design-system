import { useSyncExternalStore, type ComponentProps } from 'react';

// Just enough of a router for the demo. A real app would use its own, such as React Router.

const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());
window.addEventListener('popstate', changed);

export function goTo(href: string) {
  const isNewPage = new URL(href, location.href).pathname !== location.pathname;
  history.pushState(null, '', href);
  if (isNewPage) window.scrollTo(0, 0);
  changed();
}

/** The page's address, such as "/filter?status=Final". */
export function useAddress(): URL {
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return new URL(useSyncExternalStore(subscribe, () => location.href));
}

/** A link that changes the page without loading it again. */
export function RouterLink({ onClick, ...rest }: ComponentProps<'a'>) {
  return (
    <a
      {...rest}
      onClick={(event) => {
        onClick?.(event);
        const opensElsewhere = event.ctrlKey || event.metaKey || event.shiftKey || event.currentTarget.origin !== location.origin;
        if (event.defaultPrevented || opensElsewhere) return;
        event.preventDefault();
        goTo(event.currentTarget.href);
      }}
    />
  );
}
