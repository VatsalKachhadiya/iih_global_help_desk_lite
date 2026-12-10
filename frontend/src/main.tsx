import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { store } from './app/store';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><Provider store={store}><BrowserRouter><App/><Toaster position="top-right" toastOptions={{ duration: 3500, style: { borderRadius: '14px', background: '#172550', color: '#fff', padding: '12px 16px', boxShadow: '0 18px 45px -20px rgba(18,35,75,.55)' } }}/></BrowserRouter></Provider></React.StrictMode>);
