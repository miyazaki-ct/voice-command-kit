import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';

const source = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      {
        find: '@austinmywork/voice-command-kit/web-speech',
        replacement: source('../../packages/core/src/web-speech.ts'),
      },
      {
        find: '@austinmywork/voice-command-kit',
        replacement: source('../../packages/core/src/index.ts'),
      },
      {
        find: '@austinmywork/voice-command-kit-react',
        replacement: source('../../packages/react/src/index.ts'),
      },
      {
        find: '@austinmywork/voice-command-kit-ui',
        replacement: source('../../packages/ui/src/index.ts'),
      },
    ],
  },
});
