import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { Button, LeaveDialog } from '@/ui';

export interface OutLink {
  name: string;
  url: string;
  /** What the button says, when that is not the name of the website. */
  label?: string;
}

/** Buttons to other websites. Each asks first, and says who will be visited. */
export function OutLinks({ links }: { links: OutLink[] }) {
  const [going, setGoing] = useState<OutLink>();
  return (
    <>
      <div className="create-links">
        {links.map((l) => <Button key={l.url} icon={ExternalLink} onClick={() => setGoing(l)}>{l.label ?? l.name}</Button>)}
      </div>
      {going && <LeaveDialog url={going.url} provider={going.name} onClose={() => setGoing(undefined)} />}
    </>
  );
}
