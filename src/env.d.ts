declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  /** Messaging server offered to members, for example chat.example.org. Empty: they type one. */
  readonly VITE_LIFELINK_SERVER?: string;
}
