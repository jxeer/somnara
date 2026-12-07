/// <reference types="vite/client" />

interface ImportMetaEnv {
  /**
   * Stringified Firebase web config JSON. Expected to match the shape of
   * `firebase-config.example.json` in the repo root. In Vercel this is set
   * under Project Settings → Environment Variables; locally it can come
   * from `.env.local` or `firebase-config.local.json`.
   */
  readonly VITE_FIREBASE_CONFIG?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
