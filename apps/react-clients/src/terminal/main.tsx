import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider } from '../core/auth';
import '../styles/index.css';
import TerminalApp from './TerminalApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <TerminalApp />
    </AuthProvider>
  </StrictMode>,
);
