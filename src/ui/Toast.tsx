import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { useT } from '@/core/react';
import { Button } from './components';

interface ToastOptions {
  action?: { label: string; run: () => void };
}
type Show = (text: string, options?: ToastOptions) => void;
interface Item extends ToastOptions {
  id: number;
  text: string;
}

const ToastContext = createContext<Show>(() => undefined);

/** `toast('Saved')`. For confirmations only; put errors next to what failed. */
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const t = useT();
  const [items, setItems] = useState<Item[]>([]);
  const nextId = useRef(0);
  const remove = useCallback((id: number) => setItems((all) => all.filter((i) => i.id !== id)), []);
  const show = useCallback<Show>(
    (text, options) => {
      const id = ++nextId.current;
      setItems((all) => [...all.slice(-1), { id, text, ...options }]);
      // Messages with an action stay until dismissed: nobody should have to race a timer.
      if (!options?.action) setTimeout(() => remove(id), 6000);
    },
    [remove],
  );
  const value = useMemo(() => show, [show]);
  return (
    <ToastContext value={value}>
      {children}
      <div className="ll-toasts" role="status" aria-live="polite">
        {items.map((i) => (
          <div key={i.id} className="ll-toast">
            <span>{i.text}</span>
            <Button
              variant="quiet"
              onClick={() => {
                i.action?.run();
                remove(i.id);
              }}
            >
              {i.action?.label ?? t('common.close')}
            </Button>
          </div>
        ))}
      </div>
    </ToastContext>
  );
}
