/** Keeps the member's keys safe: recovery key, encrypted key backup, and comparing emoji. */
import type { MatrixClient } from 'matrix-js-sdk';
import {
  CryptoEvent, decodeRecoveryKey, VerificationPhase, VerificationRequestEvent, VerifierEvent,
  type CryptoCallbacks, type ShowSasCallbacks, type VerificationRequest, type Verifier,
} from 'matrix-js-sdk/lib/crypto-api/index.js';
import { errorCode, MessagingError } from '../lib/errors';
import { Observable } from '../lib/observable';
import { conversation } from './model';

/**
 * - `none`: no recovery key exists. Losing this device loses the messages.
 * - `restore`: one exists, but this device has not been given it (or been compared with another device).
 * - `ok`: keys are backed up and this device is confirmed.
 */
export type Safety = 'checking' | 'none' | 'restore' | 'ok';
export interface Trust {
  verified: boolean;
  /** This person's keys are not the ones seen before. */
  changed: boolean;
  /** This person has been verified, but this device cannot confirm that any more. */
  wasVerified: boolean;
}
export interface Comparison {
  name: string;
  ownDevice: boolean;
  step: 'asked' | 'asking' | 'preparing' | 'compare' | 'confirming' | 'done' | 'different' | 'stopped';
  emoji?: { symbol: string; word: string }[];
}

/** The recovery key in use for one operation. It is never stored. */
let currentKey: Uint8Array<ArrayBuffer> | undefined;

export class Keys {
  readonly safety = new Observable<Safety>('checking');
  readonly comparison = new Observable<Comparison | undefined>(undefined);
  private request: VerificationRequest | undefined;
  private verifier: Verifier | undefined;
  private sas: ShowSasCallbacks | undefined;
  private mismatch = false;
  private lastCheck = 0;
  private closed = false;

  constructor(private readonly client: MatrixClient) {
    client.on(CryptoEvent.VerificationRequestReceived, this.onRequest);
    for (const e of [CryptoEvent.KeyBackupStatus, CryptoEvent.KeysChanged, CryptoEvent.UserTrustStatusChanged, CryptoEvent.KeyBackupDecryptionKeyCached] as const)
      client.on(e, () => void this.refresh(true));
  }

  static callbacks(): CryptoCallbacks {
    return {
      getSecretStorageKey: async ({ keys }) => {
        const id = Object.keys(keys)[0];
        return currentKey && id ? [id, currentKey] : null;
      },
      cacheSecretStorageKey: (_id, _info, key) => {
        currentKey = key;
      },
    };
  }

  private get crypto() {
    const crypto = this.client.getCrypto();
    if (!crypto) throw new MessagingError('keys');
    return crypto;
  }
  private get me(): string {
    return this.client.getUserId()!;
  }

  async refresh(force = false): Promise<void> {
    if (this.closed || (!force && Date.now() - this.lastCheck < 30_000)) return;
    this.lastCheck = Date.now();
    try {
      const [recovery, device, backup] = await Promise.all([
        this.client.secretStorage.getDefaultKeyId(),
        this.crypto.getDeviceVerificationStatus(this.me, this.client.getDeviceId()!),
        this.crypto.getActiveSessionBackupVersion(),
      ]);
      this.safety.set(!recovery ? 'none' : device?.crossSigningVerified && backup ? 'ok' : 'restore');
    } catch {
      this.lastCheck = 0; // Offline or closing: ask again next time.
    }
  }

  private withPassword(password: string) {
    return async <T,>(send: (auth: never) => Promise<T>): Promise<T> => {
      try {
        return await send(null as never);
      } catch (error) {
        const e = error as { httpStatus?: number; data?: { session?: string } };
        if (e.httpStatus !== 401) throw error;
        try {
          return await send({ type: 'm.login.password', identifier: { type: 'm.id.user', user: this.me }, password, session: e.data?.session } as never);
        } catch (second) {
          if ((second as { httpStatus?: number }).httpStatus === 401 || errorCode(second) === 'not-allowed') throw new MessagingError('wrong-login');
          throw second;
        }
      }
    };
  }

  /** After signing in: makes the account's identity keys if it has none yet. */
  async prepare(password: string): Promise<void> {
    if (!(await this.crypto.userHasCrossSigningKeys(this.me, true)))
      await this.crypto.bootstrapCrossSigning({ authUploadDeviceSigningKeys: this.withPassword(password) as never });
    await this.refresh(true);
  }

  /** Makes a new recovery key and a fresh encrypted backup. The key is shown once and kept nowhere. */
  async createRecovery(): Promise<string> {
    const key = await this.crypto.createRecoveryKeyFromPassphrase();
    currentKey = key.privateKey;
    try {
      await this.crypto.bootstrapSecretStorage({ createSecretStorageKey: async () => key, setupNewSecretStorage: true, setupNewKeyBackup: true });
      await this.crypto.checkKeyBackupAndEnable();
    } finally {
      currentKey = undefined;
    }
    await this.refresh(true);
    return key.encodedPrivateKey!;
  }

  /** Confirms this device and brings back the keys of earlier messages. Returns how many keys came back. */
  async restore(text: string): Promise<number> {
    let key: Uint8Array<ArrayBuffer>;
    try {
      key = decodeRecoveryKey(text.trim()) as Uint8Array<ArrayBuffer>;
    } catch {
      throw new MessagingError('recovery-bad');
    }
    const stored = await this.client.secretStorage.getKey();
    if (!stored) throw new MessagingError('recovery-none');
    if (!(await this.client.secretStorage.checkKey(key, stored[1]))) throw new MessagingError('recovery-wrong');
    currentKey = key;
    try {
      await this.crypto.bootstrapCrossSigning({});
      await this.crypto.loadSessionBackupPrivateKeyFromSecretStorage();
      await this.crypto.checkKeyBackupAndEnable();
      const { imported } = await this.crypto.restoreKeyBackup();
      return imported;
    } finally {
      currentKey = undefined;
      await this.refresh(true);
    }
  }

  /** For a lost recovery key: new identity keys and an empty backup. Contacts will see that the keys changed. */
  async startAfresh(password: string): Promise<string> {
    await this.crypto.resetEncryption(this.withPassword(password) as never);
    return this.createRecovery();
  }

  async trust(userId: string): Promise<Trust> {
    const s = await this.crypto.getUserVerificationStatus(userId);
    return { verified: s.isCrossSigningVerified(), changed: s.needsUserApproval, wasVerified: s.wasCrossSigningVerified() && !s.isCrossSigningVerified() };
  }
  /** The member has seen the warning about changed keys and wants to go on. */
  async acceptChange(userId: string): Promise<void> {
    const { wasVerified } = await this.trust(userId);
    if (wasVerified) await this.crypto.withdrawVerificationRequirement(userId);
    await this.crypto.pinCurrentUserIdentity(userId);
  }

  async devices(): Promise<{ id: string; current: boolean; name: string; seen?: number; verified: boolean }[]> {
    const { devices } = await this.client.getDevices();
    const current = this.client.getDeviceId();
    return Promise.all(devices.map(async (d) => ({
      id: d.device_id, current: d.device_id === current, name: d.display_name || d.device_id, seen: d.last_seen_ts,
      verified: !!(await this.crypto.getDeviceVerificationStatus(this.me, d.device_id))?.crossSigningVerified,
    })));
  }

  /* ---- Comparing emoji ---- */

  async compareWith(userId: string, roomId: string): Promise<void> {
    this.follow(await this.crypto.requestVerificationDM(userId, roomId));
  }
  async compareOwn(): Promise<void> {
    this.follow(await this.crypto.requestOwnUserVerification());
  }

  private onRequest = (request: VerificationRequest): void => {
    const busy = this.comparison.get();
    if (busy && !['done', 'different', 'stopped'].includes(busy.step)) return;
    if (!request.isSelfVerification && this.client.isUserIgnored(request.otherUserId)) return;
    this.follow(request);
  };

  private follow(request: VerificationRequest): void {
    this.request = request;
    this.verifier = undefined;
    this.sas = undefined;
    this.mismatch = false;
    request.on(VerificationRequestEvent.Change, () => {
      if (this.request === request) this.step();
    });
    this.step();
  }

  private step(): void {
    const { request } = this;
    if (!request) return;
    const { phase } = request;
    if (phase === VerificationPhase.Ready && request.initiatedByMe && !this.verifier) void request.startVerification('m.sas.v1').then((v) => this.run(v), () => this.cancel());
    if (phase === VerificationPhase.Started && request.verifier) this.run(request.verifier);
    this.show(
      phase === VerificationPhase.Done ? 'done'
      : phase === VerificationPhase.Cancelled ? (this.mismatch || request.cancellationCode === 'm.mismatched_sas' ? 'different' : 'stopped')
      : phase <= VerificationPhase.Requested ? (request.initiatedByMe ? 'asking' : 'asked')
      : this.comparison.get()?.step === 'confirming' ? 'confirming'
      : this.sas ? 'compare' : 'preparing',
    );
    if (phase === VerificationPhase.Done) void this.refresh(true);
  }

  private run(verifier: Verifier): void {
    if (this.verifier) return;
    this.verifier = verifier;
    const ready = (sas: ShowSasCallbacks) => {
      this.sas = sas;
      this.step();
    };
    verifier.on(VerifierEvent.ShowSas, ready);
    const already = verifier.getShowSasCallbacks();
    if (already) ready(already);
    verifier.verify().catch(() => this.step());
  }

  private show(step: Comparison['step']): void {
    const { request } = this;
    if (!request) return;
    const room = request.roomId ? this.client.getRoom(request.roomId) : null;
    this.comparison.set({
      name: request.isSelfVerification ? '' : (room && conversation(room, this.me).other?.name) || request.otherUserId,
      ownDevice: request.isSelfVerification,
      step,
      emoji: this.sas?.sas.emoji?.map(([symbol, word]) => ({ symbol, word })),
    });
  }

  async acceptComparison(): Promise<void> {
    await this.request?.accept();
  }
  async match(): Promise<void> {
    this.show('confirming');
    await this.sas?.confirm();
  }
  differ(): void {
    this.mismatch = true;
    this.sas?.mismatch();
    this.show('different');
  }
  private cancel(): void {
    void this.request?.cancel().catch(() => undefined);
  }
  closeComparison(): void {
    const step = this.comparison.get()?.step;
    if (step && !['done', 'different', 'stopped'].includes(step)) this.cancel();
    this.request = undefined;
    this.comparison.set(undefined);
  }

  close(): void {
    this.closed = true;
    this.closeComparison();
    currentKey = undefined;
  }
}
