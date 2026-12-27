/**
 * What an AI may do in LifeLink. Each module offers its own tools; the assistant, and AIs built into a browser, use
 * the same list. A tool never reaches private stores: what it returns may be read by a company the member chose.
 */
import type { Findable } from './module';

export interface ToolResult {
  /** For the AI: short, factual, and true. */
  text: string;
  /** For the member: shown as rows under the answer. */
  links?: Findable[];
  /** Opens this page. */
  open?: string;
}
export interface Tool {
  /** snake_case, unique in LifeLink. */
  name: string;
  /** For the AI: when to use it and what comes back. */
  description: string;
  /** JSON Schema of the arguments, always an object. */
  input: { type: 'object'; properties: Record<string, { type: string; description?: string; enum?: string[] }>; required?: string[] };
  /** The question the member answers first, for anything that contacts others, changes something or makes sound. */
  confirm?: (args: Record<string, unknown>) => string | undefined;
  run: (args: Record<string, unknown>) => Promise<ToolResult>;
}

type Loader<T> = () => Promise<T[]>;
const toolLoaders = new Map<string, Loader<Tool>>();
const findLoaders = new Map<string, Loader<Findable>>();
/** Called by the shell for every module. */
export function registerAbilities(id: string, tools?: Loader<Tool>, find?: Loader<Findable>): void {
  if (tools) toolLoaders.set(id, tools);
  if (find) findLoaders.set(id, find);
}
/** One module that fails to load does not take the others with it. */
const gather = async <T,>(loaders: Map<string, Loader<T>>) =>
  (await Promise.all([...loaders.values()].map((load) => load().catch(() => [] as T[])))).flat();
export const allTools = (): Promise<Tool[]> => gather(toolLoaders);
export const allFindables = (): Promise<Findable[]> => gather(findLoaders);

/**
 * What was asked under "Ask or find" is kept in memory until LifeLink closes. A page that is left in a hurry has it
 * forgotten at once, so that going back does not show it.
 */
const forgetters = new Set<() => void>();
export const conversation = {
  forget(): void { for (const f of forgetters) f(); },
  onForget(run: () => void): () => void {
    forgetters.add(run);
    return () => void forgetters.delete(run);
  },
};
