import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { store } from './app/store';
import App from './App';
import { ThemeProvider } from './providers/ThemeProvider';
import { AppToaster } from './components/feedback/AppToaster';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><Provider store={store}><ThemeProvider><BrowserRouter><App/><AppToaster/></BrowserRouter></ThemeProvider></Provider></React.StrictMode>);
