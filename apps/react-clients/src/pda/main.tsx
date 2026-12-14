import React from 'react';
import ReactDOM from 'react-dom/client';
import '../styles/index.css';
import { AuthProvider } from '../core/auth';
import { isLocalTestHost } from '../core/env';
import { PDAApp } from './PDAApp';

// Retire only the classic PDA worker when replacing it on the same origin.
// Its cache is network-first and can otherwise keep serving the old shell.
if ('serviceWorker' in navigator) {
  void (async () => {
    const registrations = await navigator.serviceWorker.getRegistrations();
    const legacyCaches = (await caches.keys()).filter(key => /^storemesh-pda-v\d+$/.test(key));
    if (!legacyCaches.length) return;
    for (const registration of registrations) {
      const worker = registration.active || registration.waiting || registration.installing;
      if (worker && new URL(worker.scriptURL).pathname === '/service-worker.js' && registration.scope === `${location.origin}/`) {
        await registration.unregister();
        for (const key of legacyCaches) await caches.delete(key);
      }
    }
  })().catch(error => console.warn('Unable to retire classic PDA service worker', error));
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider storageKey="storemesh_pda_token" defaultDeviceId={isLocalTestHost() ? 'LOCAL-PDA-01' : ''}>
      <PDAApp />
    </AuthProvider>
  </React.StrictMode>,
);
