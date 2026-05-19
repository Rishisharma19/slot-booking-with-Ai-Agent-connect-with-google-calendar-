import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css'; // Create empty or basic
import App from './App';

const container = document.getElementById('root');
const root = createRoot(container);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Basic index.css not created, but react-scripts handles
