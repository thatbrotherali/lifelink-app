import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { Button, LeaveDialog } from '@/ui';

export function Out({ url, label, name }: { url: string; label: string; name?: string }) {
  const [going, setGoing] = useState(false);
  return (
    <>
      <Button icon={ExternalLink} onClick={() => setGoing(true)}>{label}</Button>
      {going && <LeaveDialog url={url} provider={name} onClose={() => setGoing(false)} />}
    </>
  );
}
