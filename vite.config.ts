import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// Chemins relatifs : sur GitHub Pages, le site est dans /cineterra/.
export default defineConfig({ base: './', plugins: [react()] })
