import 'dhcw-design-system/dist/nhsw.css';
import 'dhcw-design-system/dist/nhsw-behaviours.js';
import 'dhcw-design-system/dist/nhsw-date-picker.js';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
