/**
 * Everything LifeLink asks of the device. Modules use these instead of browser APIs, so a packaged
 * app or a second-generation LifeLink system can supply its own version through `setPlatform`.
 * No method throws for an ordinary refusal: each says what happened.
 */
export interface Platform {
  share: ShareService;
  notifications: NotificationService;
  geolocation: GeolocationService;
  install: InstallService;
  network: NetworkService;
  storage: PersistentStorageService;
  files: FileService;
}

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';
export interface ShareService {
  /** Opens the device's share sheet, or copies the text where there is none. */
  share(content: { title?: string; text: string; url?: string }): Promise<ShareOutcome>;
  copy(text: string): Promise<boolean>;
  /** Whether the device's share sheet takes this file. */
  canShareFile(file: File): boolean;
  /** Opens the share sheet with a file. It never falls back to anything else. */
  shareFile(file: File): Promise<Exclude<ShareOutcome, 'copied'>>;
}

export type PermissionState = 'unsupported' | 'ask' | 'granted' | 'denied';
export interface NotificationService {
  getPermission(): PermissionState;
  /** Must be called from a tap or key press. */
  requestPermission(): Promise<PermissionState>;
  /**
   * Shows a notification while the app is running (open or in the background). It is not push: it
   * cannot arrive when LifeLink is closed. Resolves false if it was not shown.
   */
  show(content: { title: string; body?: string; tag?: string; path?: string }): Promise<boolean>;
}

export interface Position {
  latitude: number;
  longitude: number;
  /** Metres. */
  accuracy: number;
  /** ISO time of the reading, which may be older than now. */
  at: string;
}
export type PositionResult =
  | { ok: true; position: Position }
  | { ok: false; reason: 'unsupported' | 'denied' | 'unavailable' | 'timeout' };
export interface GeolocationService {
  getCurrent(options?: { timeoutMs?: number; highAccuracy?: boolean }): Promise<PositionResult>;
}

export type InstallState =
  | 'installed'
  /** `prompt()` will show the browser's install window. */
  | 'ready'
  /** iPhone and iPad: Share, then Add to Home Screen. */
  | 'manual-ios'
  /** Use the browser's own menu. */
  | 'manual'
  /** Not possible at this address: it is not https. */
  | 'insecure';
export interface InstallService {
  getState(): InstallState;
  subscribe(listener: () => void): () => void;
  prompt(): Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

export interface NetworkService {
  /** False means certainly offline. True means connected to something, not that a server is reachable. */
  isOnline(): boolean;
  subscribe(listener: () => void): () => void;
}

export interface PersistentStorageService {
  /** Asks the device not to clear LifeLink's data when space runs low. */
  requestPersistence(): Promise<boolean>;
  isPersistent(): Promise<boolean>;
  estimate(): Promise<{ usedBytes: number; availableBytes: number } | undefined>;
}

export interface FileService {
  /** Offers a file to the member to save. */
  save(name: string, content: Blob): void;
}
