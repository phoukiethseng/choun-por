/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** `desktop` in the Electrobun build (`--mode desktop`); unset for web/PWA builds. */
  readonly VITE_PLATFORM?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
