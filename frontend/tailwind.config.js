import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(fileURLToPath(import.meta.url));
/** @type {import('tailwindcss').Config} */
export default { content: [join(root, 'index.html'), join(root, 'src/**/*.{ts,tsx}')], theme: { extend: {} }, plugins: [] };
