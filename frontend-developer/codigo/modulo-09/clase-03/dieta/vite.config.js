import { defineConfig } from 'vite';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig({
  plugins: [visualizer({ template: 'raw-data', filename: 'stats.json', gzipSize: true })],
});
