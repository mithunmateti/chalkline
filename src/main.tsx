import { createRoot } from 'react-dom/client';
import '@fontsource-variable/anybody/wdth.css';
import '@fontsource-variable/onest';
import './style.css';
import { App } from './App';
// Asks the browser not to clear the log when space runs low.
navigator.storage?.persist?.().catch(() => {});
createRoot(document.getElementById('root')!).render(<App />);
