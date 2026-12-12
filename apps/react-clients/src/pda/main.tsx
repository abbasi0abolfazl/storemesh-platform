import React from 'react';
import ReactDOM from 'react-dom/client';
import '../styles/index.css';
import { AuthProvider } from '../core/auth';
import { PDAApp } from './PDAApp';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider storageKey="storemesh_pda_token">
      <PDAApp />
    </AuthProvider>
  </React.StrictMode>,
);
