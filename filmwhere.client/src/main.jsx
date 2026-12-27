// main.jsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import React from 'react';
import './Index.css';
import App from './App';

async function start() {
    if (import.meta.env.MODE === 'demo') (await import('./demo/server')).installDemoServer();
    createRoot(document.getElementById('root')).render(
        <StrictMode>
            <App />
        </StrictMode>
    );
}

start();