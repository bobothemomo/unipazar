import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { Route, Tab } from './types';

export interface Nav {
  tab: Tab;
  seen: Tab[]; // tabs stay mounted, so they keep their scroll position
  stack: { key: number; route: Route }[];
}
const TABS: string[] = ['home', 'categories', 'messages', 'profile'];

let nav: Nav = { tab: 'home', seen: ['home'], stack: [] };
let key = 0;
const listeners = new Set<() => void>();
const set = (next: Nav) => {
  nav = next;
  listeners.forEach((f) => f());
  arm();
};
export const useNav = () => useSyncExternalStore((f) => (listeners.add(f), () => listeners.delete(f)), () => nav);

export const isTab = (r: Route): r is { name: Tab } => TABS.includes(r.name);
export function go(route: Route) {
  if (isTab(route)) return set({ tab: route.name, seen: [...new Set([...nav.seen, route.name])], stack: [] });
  const top = nav.stack[nav.stack.length - 1]?.route;
  if (top && JSON.stringify(top) === JSON.stringify(route)) return;
  set({ ...nav, stack: [...nav.stack, { key: ++key, route }] });
}
/** Replaces the top page, e.g. the form with the listing it just made. */
export const swapTop = (route: Route) => set({ ...nav, stack: [...nav.stack.slice(0, -1), { key: ++key, route }] });
/** Leaves the page itself, also while one of its dialogs is still closing. */
export const leave = () => set({ ...nav, stack: nav.stack.slice(0, -1) });
export const resetNav = () => set({ tab: 'home', seen: ['home'], stack: [] });

// Sheets and dialogs close first when the user goes back.
const closers: (() => void)[] = [];
export function useBackClose(open: boolean, close: () => void) {
  const ref = useRef(close);
  ref.current = close;
  useEffect(() => {
    if (!open) return;
    const f = () => ref.current();
    closers.push(f);
    arm();
    return () => {
      closers.splice(closers.indexOf(f), 1);
      arm();
    };
  }, [open]);
}

/** false when there is nowhere left to go back to */
export function back(): boolean {
  const closer = closers[closers.length - 1];
  if (closer) {
    closer();
    return true;
  }
  if (nav.stack.length) {
    set({ ...nav, stack: nav.stack.slice(0, -1) });
    return true;
  }
  if (nav.tab !== 'home') {
    set({ ...nav, tab: 'home' });
    return true;
  }
  return false;
}

// In a normal browser tab the browser's own back button should do the same. One spare
// history entry is kept while there is something to go back to. Inside another page
// (the portfolio) the history belongs to that page and is left alone.
const own = window.top === window.self;
let armed = false;
function arm() {
  if (!own) return;
  const can = closers.length > 0 || nav.stack.length > 0 || nav.tab !== 'home';
  if (can && !armed) {
    armed = true;
    history.pushState({ unipazar: 1 }, '');
  }
}
if (own) {
  window.addEventListener('popstate', () => {
    armed = false;
    back();
    arm();
  });
}
