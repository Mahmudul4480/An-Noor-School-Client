/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN: string;
  readonly VITE_FIREBASE_PROJECT_ID: string;
  readonly VITE_FIREBASE_STORAGE_BUCKET: string;
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID: string;
  readonly VITE_FIREBASE_APP_ID: string;
  readonly VITE_FIREBASE_MEASUREMENT_ID?: string;
  readonly VITE_ENABLE_DEMO_LOGIN?: string;
  readonly VITE_PUBLIC_HOST?: string;
  readonly VITE_ADMIN_HOST?: string;
  readonly VITE_WEBMAIL_URL?: string;
  readonly NEXT_PUBLIC_WEBMAIL_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
