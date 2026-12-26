import { useRef, type ReactNode } from 'react';
import { cx } from '@/ui';

/**
 * A button that answers the moment it is touched, for games where the time matters. Keyboards and screen
 * readers use it like any other button. `onPress` gets the time of the touch or key press itself.
 */
export function PressButton({
  onPress,
  className,
  disabled,
  children,
}: {
  onPress: (at: number) => void;
  className?: string;
  disabled?: boolean;
  children: ReactNode;
}) {
  // The click that a browser sends after a touch it has already reported.
  const echo = useRef(false);
  return (
    <button
      type="button"
      className={cx('learn-g-press', className)}
      aria-disabled={disabled || undefined}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        echo.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        if (!disabled) onPress(e.timeStamp);
      }}
      onPointerUp={() => setTimeout(() => { echo.current = false; }, 50)}
      onPointerCancel={() => { echo.current = false; }}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        if (echo.current) echo.current = false;
        else if (!disabled) onPress(e.timeStamp);
      }}
    >
      {children}
    </button>
  );
}
