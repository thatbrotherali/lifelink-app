import { useEffect, useState } from 'react';

/** undefined while loading, null when it could not be loaded. */
export function useText(load: (id: string) => Promise<string | undefined>, id: string): string | null | undefined {
  const [found, setFound] = useState<{ id: string; text: string | null }>();
  useEffect(() => {
    let here = true;
    load(id).then((x) => here && setFound({ id, text: x ?? null }), () => here && setFound({ id, text: null }));
    return () => { here = false; };
  }, [load, id]);
  return found?.id === id ? found.text : undefined;
}
