import { useSyncExternalStore } from 'react';

/** A value outside React that components can follow with `useValue`. */
export class Observable<T> {
  private listeners = new Set<() => void>();
  constructor(private value: T) {}
  get = (): T => this.value;
  set(next: T): void {
    if (Object.is(next, this.value)) return;
    this.value = next;
    for (const l of [...this.listeners]) l();
  }
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
}
export const useValue = <T,>(source: Observable<T>): T => useSyncExternalStore(source.subscribe, source.get);
