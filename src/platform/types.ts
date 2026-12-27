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
  deviceCheck: DeviceCheckService;
  deviceSecret: DeviceSecretService;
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
  /** Without asking. "ask" also where the browser does not say. */
  getPermission(): Promise<PermissionState>;
  /** Reports a recent reading at once if there is one, then each new one, until the returned function is called. */
  watch(listener: (result: PositionResult) => void, options?: { maxAgeMs?: number }): () => void;
  getCurrent(options?: { timeoutMs?: number; highAccuracy?: boolean }): Promise<PositionResult>;
}

/** What the device gave when the check was set up. Nothing in it is secret. */
export interface DeviceCheckKey {
  id: Uint8Array<ArrayBuffer>;
  /** SPKI. */
  publicKey: Uint8Array<ArrayBuffer>;
  algorithm: number;
}
/** cancelled: dismissed, failed or timed out. The browser does not say which. */
export type DeviceCheckOutcome = 'confirmed' | 'cancelled' | 'failed';
/**
 * The device's own unlock: fingerprint, face or device PIN. It shows that someone who can unlock this
 * device was there. It does not show who that person is.
 */
export interface DeviceCheckService {
  isAvailable(): Promise<boolean>;
  /** Must be called from a tap. undefined if the member stopped or the device refused. */
  setUp(name: string): Promise<DeviceCheckKey | undefined>;
  /** Must be called from a tap. Works offline. The answer is checked here, against the kept public key. */
  confirm(key: DeviceCheckKey, signal?: AbortSignal): Promise<DeviceCheckOutcome>;
  /** Asks the device to remove its side. Not every browser can; the member may have to do it. */
  forget(key: DeviceCheckKey): Promise<void>;
}

/**
 * A secret that only the device can compute, and only after its own unlock (WebAuthn PRF). Used to open the private space.
 * Not every device has it, and it is only known after trying.
 */
export interface DeviceSecretService {
  isAvailable(): Promise<boolean>;
  /** Must be called from a tap. Makes a new key on the device, and 32 bytes from it and `input`. */
  setUp(name: string, input: Uint8Array<ArrayBuffer>): Promise<{ id: Uint8Array<ArrayBuffer>; output: Uint8Array<ArrayBuffer> } | 'cancelled' | 'unsupported'>;
  /** Must be called from a tap. The same 32 bytes again. undefined if the member stopped or the device refused. */
  ask(id: Uint8Array<ArrayBuffer>, input: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer> | undefined>;
  /** Asks the device to remove its side. Not every browser can. */
  forget(id: Uint8Array<ArrayBuffer>): Promise<void>;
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
