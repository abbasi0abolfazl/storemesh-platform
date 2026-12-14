import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider } from '../core/auth';
import { isLocalTestHost } from '../core/env';
import '../styles/index.css';
import TerminalApp from './TerminalApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider defaultDeviceId={isLocalTestHost() ? 'LOCAL-RECEIVING-TERMINAL' : ''}>
      <TerminalApp />
    </AuthProvider>
  </StrictMode>,
);
