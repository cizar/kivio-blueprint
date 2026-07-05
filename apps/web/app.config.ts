import { defineConfig } from '@solidjs/start/config';

export default defineConfig({
  server: {
    preset: 'cloudflare-module',
    // Doesn't auto-enable despite nitro's own docs implying it does for this preset
    // (verified: without this, no wrangler.json was generated and node compat stayed off).
    cloudflare: {
      deployConfig: true,
      nodeCompat: true,
    },
  },
});
