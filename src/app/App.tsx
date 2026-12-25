import { useState } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { useProfile, useT } from '@/core';
import { ModuleBoundary } from './ErrorBoundary';
import Home from './home/Home';
import { ModulePage } from './ModulePage';
import { More } from './More';
import { NotFound } from './NotFound';
import { modules, sosModule } from './registry';
import { Shell } from './Shell';
import { Welcome } from './Welcome';

export function App() {
  const t = useT();
  const { pathname } = useLocation();
  const profile = useProfile();
  // Set at start-up: the profile appears halfway through the welcome, which must then continue.
  const [welcoming, setWelcoming] = useState(!profile);
  const onSos = sosModule !== undefined && pathname.startsWith(`/${sosModule.id}`);

  return (
    <>
      {/* Kept mounted behind SOS, so nothing typed is lost by looking at it. */}
      {welcoming && <div hidden={onSos}><Welcome onDone={() => setWelcoming(false)} /></div>}
      {(!welcoming || onSos) && (
        <Shell bare={welcoming}>
          <Routes>
            <Route index element={<ModuleBoundary name={t('app.home')}><Home /></ModuleBoundary>} />
            <Route path="more" element={<More />} />
            {modules.map((m) => <Route key={m.id} path={`${m.id}/*`} element={<ModulePage module={m} />} />)}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Shell>
      )}
    </>
  );
}
