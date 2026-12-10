import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(fileURLToPath(import.meta.url));
/** @type {import('tailwindcss').Config} */
export default { darkMode: 'class', content: [join(root, 'index.html'), join(root, 'src/**/*.{ts,tsx}')], theme: { extend: {} }, plugins: [] };
