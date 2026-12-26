/**
 * NOT BUILT. This file is a plan written as types: there is no working code behind it, nothing in the
 * app calls it, and no provider has agreed to a connection.
 *
 * Connected: accounts, enrolment or progress shared with another learning system, such as Moodle, a
 * Kolibri server or a college. To build one:
 *   1. The provider agrees in writing, and says which standard it supports.
 *   2. Most standards need a server that keeps a secret (LTI 1.3 signs messages; OAuth needs a client
 *      secret or PKCE with a registered address). LifeLink has no such server yet.
 *   3. Implement ConnectedProvider, and add it to `connectedProviders`.
 *   4. Before `connect`, show the member every line of `shares`, and accept only a clear yes.
 *   5. Correct the privacy page: data then leaves the device.
 */
import type { ItemRef } from '../types';
import type { ProviderAdapter } from './types';

export type ConnectionStandard =
  /** Opens a lesson as a known learner, and can return a result. IMS LTI 1.3 Advantage. */
  | 'lti-1.3'
  /** Moodle's web services: courses, enrolment, completion. */
  | 'moodle-web-services'
  /** Learning records sent to a record store the member chose. */
  | 'xapi'
  /** Class lists and results, usually run by a school. */
  | 'oneroster-1.2';

export type ConnectionState =
  | { status: 'disconnected' }
  | { status: 'connecting' }
  | { status: 'connected'; accountName: string; since: string }
  | { status: 'failed'; reason: 'refused' | 'expired' | 'offline' | 'provider-error' };

export interface RemoteProgress {
  ref: ItemRef;
  /** 0 to 1, as reported by the provider. Never mixed up with what the member marked by hand. */
  completion: number;
  finishedAt?: string;
  reportedAt: string;
}

export interface ConnectedProvider extends ProviderAdapter {
  readonly kind: 'connected';
  readonly providerId: string;
  readonly standard: ConnectionStandard;
  /** Plain-word list of everything the provider would receive, such as "Your name". */
  readonly shares: readonly string[];
  getState(): ConnectionState;
  subscribe(listener: () => void): () => void;
  /** Only after the member has seen `shares` and agreed. */
  connect(): Promise<ConnectionState>;
  /** Must also remove tokens from this device, and ask the provider to forget the link. */
  disconnect(): Promise<void>;
  fetchProgress(): Promise<RemoteProgress[]>;
}

/** Empty on purpose. See the note at the top. */
export const connectedProviders: readonly ConnectedProvider[] = [];
