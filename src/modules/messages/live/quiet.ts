import { logger, type Logger } from 'matrix-js-sdk/lib/logger.js';

const nothing = () => undefined;
const loud = import.meta.env.DEV;

/** The library logs a lot, including who talks to whom. None of that belongs in a browser console. */
export const quiet: Logger = {
  trace: nothing,
  debug: nothing,
  info: nothing,
  warn: loud ? (...m) => console.warn(...(m as unknown[])) : nothing,
  error: loud ? (...m) => console.warn(...(m as unknown[])) : nothing,
  getChild: () => quiet,
};

/** Parts of the library use a shared logger instead. `false`: do not write the choice to localStorage. */
(logger as unknown as { setLevel(level: string, persist: boolean): void }).setLevel(loud ? 'warn' : 'silent', false);
