/// <reference types="vite/client" />

/** App version injected by Vite from `package.json`. */
declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  /** `desktop` in the Electrobun build (`--mode desktop`); unset for web/PWA builds. */
  readonly VITE_PLATFORM?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
