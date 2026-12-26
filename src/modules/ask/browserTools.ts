/**
 * Lets an AI that is built into the browser (WebMCP, still an experiment in Chrome and Edge) use the same tools as the
 * assistant. Only those that need no yes from the member are offered.
 */
import { allTools } from '@/core';
import { goTo } from './talk';

interface ModelContext { registerTool(tool: { name: string; description: string; inputSchema: unknown; execute: (args: Record<string, unknown>) => Promise<unknown> }, options?: { signal?: AbortSignal }): unknown }
export function offerToBrowser(): () => void {
  const context = (document as { modelContext?: ModelContext }).modelContext;
  if (!context?.registerTool) return () => undefined;
  const stop = new AbortController();
  void allTools().then((tools) => {
    if (stop.signal.aborted) return;
    for (const tool of tools.filter((x) => !x.confirm)) {
      try {
        context.registerTool({
          name: tool.name, description: tool.description, inputSchema: tool.input,
          async execute(args) {
            const r = await tool.run(args ?? {});
            if (r.open) goTo.current?.(r.open);
            return { content: [{ type: 'text', text: r.text }] };
          },
        }, { signal: stop.signal });
      } catch {
        /* the experiment changed its shape; LifeLink works without it */
      }
    }
  });
  return () => stop.abort();
}
