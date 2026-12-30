import { useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { useProfile, useT } from '@/core';
import { ModuleBoundary } from './ErrorBoundary';
import Home from './home/Home';
import { ModulePage } from './ModulePage';
import { Find } from './Find';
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

  // A friend's Moment opens for whoever taps the link. The plan is for anyone who wants to understand it. Help comes before a name: whoever needs food or a bed today should not have to introduce themselves first.
  const outside = onSos || /^\/(services|plan|credits|skills|moments\/open)(\/|$)/.test(pathname);

  return (
    <>
      {/* Kept mounted behind SOS and Get help, so nothing typed is lost by looking at them. */}
      {welcoming && <div hidden={outside}><Welcome onDone={() => setWelcoming(false)} /></div>}
      {(!welcoming || outside) && (
        <Shell bare={welcoming}>
          <Routes>
            <Route index element={<ModuleBoundary name={t('app.home')}><Home /></ModuleBoundary>} />
            <Route path="find" element={<Find />} />
            {/* The address of an earlier version. */}
            <Route path="more" element={<Navigate to="/find" replace />} />
            {modules.map((m) => <Route key={m.id} path={`${m.id}/*`} element={<ModulePage module={m} />} />)}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Shell>
      )}
    </>
  );
}
