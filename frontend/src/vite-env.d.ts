/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The site's address for the mobile apps, e.g. https://lifeadvice.example.kz */
  readonly VITE_SERVER_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
