import "@testing-library/jest-dom";

const store: Record<string, string> = {};
const mockStorage = {
  getItem: (k: string) => (k in store ? store[k] : null),
  setItem: (k: string, v: string) => { store[k] = String(v); },
  removeItem: (k: string) => { delete store[k]; },
  clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
  key: (idx: number) => Object.keys(store)[idx] ?? null,
  get length() { return Object.keys(store).length; },
};

Object.defineProperty(window, "localStorage", { value: mockStorage, configurable: true });
Object.defineProperty(globalThis, "localStorage", { value: mockStorage, configurable: true });

// jsdom has no scrolling; pages call window.scrollTo on navigation.
window.scrollTo = (() => {}) as typeof window.scrollTo;
