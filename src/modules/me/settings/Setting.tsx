import type { ReactNode } from 'react';

/** One setting: what it is on one side, its control on the other. */
export function Setting({ title, detail, children }: { title: string; detail?: ReactNode; children?: ReactNode }) {
  return (
    <div className="setting">
      <div>
        <h3>{title}</h3>
        {detail && <p>{detail}</p>}
      </div>
      {children && <div className="ll-row">{children}</div>}
    </div>
  );
}
