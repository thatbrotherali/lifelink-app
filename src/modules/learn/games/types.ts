export const GAMES = ['decision', 'memory', 'focus'] as const;
export type GameId = (typeof GAMES)[number];

/** Only Decision has short and long. */
export type Mode = 'daily' | 'practice' | 'short' | 'long' | 'endless';

/** timed: the owner's rules. relaxed: no clock at all. sound: Focus with sounds instead of signs. */
export type Way = 'timed' | 'relaxed' | 'sound';

export type Ending = 'finished' | 'stopped' | 'mistake' | 'time' | 'chances';

/** One go at a game. Times are in milliseconds and missing for relaxed runs. */
export interface Run {
  game: GameId;
  mode: Mode;
  way: Way;
  /** ISO time it ended. */
  at: string;
  /** Daily only: the date of the puzzle, fixed when the run began. */
  day?: string;
  questions: number;
  correct: number;
  /** Right or wrong, in order. */
  marks: boolean[];
  averageMs?: number;
  /** Focus: the kinds of mistake. */
  slips?: { circle: number; slow: number; soon: number };
  /** The game was hidden or the device slept part-way. Never a best, never the day's result. */
  interrupted?: true;
}

/** What every game's state tells the clock that drives it (useRound). */
export interface Timed {
  phase: string;
  /** When the next thing happens by itself, on the performance.now() clock. null: nothing until the member acts. */
  due: number | null;
  /** The member may answer until `due`. An answer made just in time but delivered late must still count. */
  answering: boolean;
  /** Something new was just put on the screen, and its time starts when it is really visible. */
  showing: boolean;
  interrupted: boolean;
}

export interface Rules<S extends Timed> {
  /** `due` has come. */
  tick(state: S, at: number): S;
  /** The new thing became visible at `at`. */
  shown(state: S, at: number): S;
  pause(state: S): S;
  resume(state: S, at: number): S;
}
