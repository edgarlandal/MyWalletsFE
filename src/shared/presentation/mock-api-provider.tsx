'use client';

import { useEffect, useState } from 'react';

const mocksEnabled = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';

export function MockApiProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(!mocksEnabled);

  useEffect(() => {
    if (!mocksEnabled) return;
    let active = true;
    void import('@/mocks/browser').then(({ mockApiWorker }) => mockApiWorker.start({ onUnhandledRequest: 'bypass' }))
      .then(() => { if (active) setReady(true); })
      .catch(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  if (!ready) return <div className="mock-loading" aria-busy="true" />;
  return children;
}
