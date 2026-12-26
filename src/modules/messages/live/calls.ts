/** One-to-one voice and video calls. At most one at a time. */
import type { MatrixCall, MatrixClient } from 'matrix-js-sdk';
import { createNewMatrixCall } from 'matrix-js-sdk';
import { CallErrorCode, CallEvent, CallState } from 'matrix-js-sdk/lib/webrtc/call.js';
import { CallFeedEvent, type CallFeed } from 'matrix-js-sdk/lib/webrtc/callFeed.js';
import { CallEventHandlerEvent } from 'matrix-js-sdk/lib/webrtc/callEventHandler.js';
import { alerts, interruptSound, noteActivity, t } from '@/core';
import { platform } from '@/platform';
import { MessagingError } from '../lib/errors';
import { Observable } from '../lib/observable';
import { startTone } from '../lib/tone';
import { conversation } from './model';

/** Text: `messages.call.end.<reason>`. */
export type EndReason = 'over' | 'declined' | 'no-answer' | 'missed' | 'elsewhere' | 'no-media' | 'no-route' | 'failed';
export interface CallView {
  id: string;
  roomId: string;
  name: string;
  incoming: boolean;
  video: boolean;
  stage: 'ringing' | 'connecting' | 'connected' | 'ended';
  end?: EndReason;
  since?: number;
  muted: boolean;
  cameraOff: boolean;
  cameras: number;
  local?: MediaStream;
  remote?: MediaStream;
  remoteVideo: boolean;
  /** The server offers no relay, so the call may only work on a shared network. */
  noRelay: boolean;
}

const END: Partial<Record<CallErrorCode, EndReason>> = {
  [CallErrorCode.NoUserMedia]: 'no-media',
  [CallErrorCode.IceFailed]: 'no-route',
  [CallErrorCode.InviteTimeout]: 'no-answer',
  [CallErrorCode.AnsweredElsewhere]: 'elsewhere',
  [CallErrorCode.UserHangup]: 'over',
};

export class Calls {
  readonly view = new Observable<CallView | undefined>(undefined);
  private call: MatrixCall | undefined;
  private since: number | undefined;
  private cameras = 0;
  /** The other side's sound and picture, watched for being switched off and on. */
  private feed: CallFeed | undefined;
  private accepted = false;
  private refused = false;
  private wasConnected = false;
  private problem: CallErrorCode | undefined;
  private stopTone: (() => void) | undefined;
  /** Music and videos stay off until this is called. */
  private soundOver: (() => void) | undefined;
  private awake: ReturnType<typeof setInterval> | undefined;

  constructor(private readonly client: MatrixClient, private relay: boolean) {
    client.on(CallEventHandlerEvent.Incoming, this.onIncoming);
  }

  setRelay(relay: boolean): void {
    this.relay = relay;
    this.client.setForceTURN(relay);
  }

  /** Whether calls can leave the local network. Asks the member's own server. */
  async hasRelay(): Promise<boolean> {
    await this.client.checkTurnServers().catch(() => undefined);
    return this.client.getTurnServers().length > 0;
  }

  private onIncoming = (call: MatrixCall): void => {
    const room = this.client.getRoom(call.roomId);
    const info = room && conversation(room, this.client.getUserId()!);
    // Ring only for the one other person in an encrypted one-to-one conversation.
    if (!info || info.group || !info.encrypted || room.getJoinedMemberCount() !== 2 || this.client.isUserIgnored(call.getOpponentMember()?.userId ?? '')) return;
    if (this.call && this.view.get()?.stage !== 'ended') {
      call.hangup(CallErrorCode.UserBusy, false);
      return;
    }
    this.attach(call);
    this.stopTone = startTone('incoming');
    if (!alerts.isQuiet()) void platform.notifications.show({ title: t('messages.notify.call', { name: info.name }), path: `/messages/chat/${encodeURIComponent(room.roomId)}`, tag: 'call' });
  };

  async place(roomId: string, video: boolean): Promise<void> {
    if (this.call && this.view.get()?.stage !== 'ended') throw new MessagingError('other', 'already in a call');
    const room = this.client.getRoom(roomId);
    const info = room && conversation(room, this.client.getUserId()!);
    if (!info?.encrypted || info.other?.state !== 'here') throw new MessagingError('not-allowed');
    const call = createNewMatrixCall(this.client, roomId, { invitee: info.other.id, forceTURN: this.relay });
    if (!call) throw new MessagingError('unsupported');
    // Registered so that the camera can be changed while it rings.
    this.attach(call);
    this.stopTone = startTone('outgoing');
    try {
      await (video ? call.placeVideoCall() : call.placeVoiceCall());
    } catch {
      // The library has reported it through CallEvent.Error and ended the call, or does so now.
      if (!call.callHasEnded()) call.hangup(CallErrorCode.LocalOfferFailed, true);
    }
  }

  private attach(call: MatrixCall): void {
    this.reset();
    this.call = call;
    this.soundOver = interruptSound('call');
    call.on(CallEvent.State, this.update);
    call.on(CallEvent.FeedsChanged, this.update);
    call.on(CallEvent.Hangup, this.update);
    call.on(CallEvent.Error, (e) => {
      this.problem = e.code as CallErrorCode;
      this.update();
    });
    call.on(CallEvent.Replaced, (next) => {
      // Both called each other at once: carry on with the call that won.
      if (this.call === call) this.attach(next);
    });
    this.awake = setInterval(noteActivity, 20_000);
    this.update();
  }

  private reset(): void {
    this.stopTone?.();
    this.stopTone = undefined;
    clearInterval(this.awake);
    this.soundOver?.();
    this.call?.removeAllListeners();
    this.feed?.off(CallFeedEvent.MuteStateChanged, this.update);
    this.call = this.feed = undefined;
    this.since = undefined;
    this.accepted = this.refused = this.wasConnected = false;
    this.problem = undefined;
  }

  private endReason(call: MatrixCall): EndReason {
    if (this.refused) return 'over';
    const reason = (this.problem ?? call.hangupReason) as CallErrorCode | undefined;
    if (reason === CallErrorCode.NoUserMedia || reason === CallErrorCode.IceFailed || reason === CallErrorCode.AnsweredElsewhere) return END[reason]!;
    if (this.wasConnected) return 'over';
    const incoming = call.direction === 'inbound';
    if (incoming && !this.accepted) return 'missed';
    if (!incoming && String(call.hangupParty) === 'remote') return 'declined';
    return (reason && END[reason]) ?? 'failed';
  }

  private update = (): void => {
    const call = this.call;
    if (!call) return;
    const { state } = call;
    const ended = state === CallState.Ended;
    if (this.feed !== call.remoteUsermediaFeed) {
      this.feed?.off(CallFeedEvent.MuteStateChanged, this.update);
      this.feed = call.remoteUsermediaFeed;
      this.feed?.on(CallFeedEvent.MuteStateChanged, this.update);
    }
    if (state === CallState.Connected && !this.since) {
      this.since = Date.now();
      this.wasConnected = true;
      void this.countCameras();
    }
    if (ended || state === CallState.Connecting || state === CallState.Connected || this.accepted) {
      this.stopTone?.();
      this.stopTone = undefined;
    }
    if (ended) {
      clearInterval(this.awake);
      this.soundOver?.();
    }
    const incoming = call.direction === 'inbound';
    const waiting = incoming ? state === CallState.Ringing && !this.accepted : ![CallState.Connecting, CallState.Connected, CallState.Ended].includes(state);
    const room = this.client.getRoom(call.roomId);
    this.view.set({
      id: call.callId,
      roomId: call.roomId,
      name: (room && conversation(room, this.client.getUserId()!).name) ?? '',
      incoming,
      video: this.view.get()?.id === call.callId && this.view.get()!.video ? true : (call.type as string) === 'video' || call.hasLocalUserMediaVideoTrack,
      stage: ended ? 'ended' : waiting ? 'ringing' : state === CallState.Connected ? 'connected' : 'connecting',
      end: ended ? this.endReason(call) : undefined,
      since: this.since,
      muted: !ended && call.isMicrophoneMuted(),
      cameraOff: ended || call.isLocalVideoMuted() || !call.hasLocalUserMediaVideoTrack,
      cameras: this.cameras,
      local: ended ? undefined : call.localUsermediaStream,
      remote: ended ? undefined : call.remoteUsermediaStream,
      remoteVideo: !ended && !!call.remoteUsermediaFeed && !call.remoteUsermediaFeed.isVideoMuted(),
      noRelay: this.client.getTurnServers().length === 0,
    });
  };

  async answer(video: boolean): Promise<void> {
    this.accepted = true;
    this.update();
    await this.call?.answer(true, video);
    this.update();
  }
  decline(): void {
    this.refused = true;
    if (this.call?.state === CallState.Ringing) this.call.reject();
    this.dismiss();
  }
  hangUp(): void {
    if (this.view.get()?.stage === 'ended') return this.dismiss();
    this.refused = true;
    this.call?.hangup(CallErrorCode.UserHangup, false);
    this.dismiss();
  }
  dismiss(): void {
    this.reset();
    this.view.set(undefined);
  }
  async toggleMute(): Promise<void> {
    await this.call?.setMicrophoneMuted(!this.call.isMicrophoneMuted());
    this.update();
  }
  async toggleCamera(): Promise<void> {
    const off = this.view.get()?.cameraOff;
    const muted = this.call?.isMicrophoneMuted();
    await this.call?.setLocalVideoMuted(!off);
    // Turning the camera on asks for a new stream, which would otherwise come with an open microphone.
    if (muted) await this.call?.setMicrophoneMuted(true);
    await this.countCameras();
  }
  private async countCameras(): Promise<void> {
    this.cameras = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput').length;
    this.update();
  }
  /** Goes to the next camera, for example from the front of a phone to the back. */
  async switchCamera(): Promise<void> {
    const list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
    const current = this.call?.localUsermediaStream?.getVideoTracks()[0]?.getSettings().deviceId;
    const next = list[(list.findIndex((d) => d.deviceId === current) + 1) % list.length];
    if (!next || next.deviceId === current) return;
    const muted = this.call?.isMicrophoneMuted();
    await this.client.getMediaHandler().setVideoInput(next.deviceId);
    if (muted) await this.call?.setMicrophoneMuted(true);
    this.update();
  }

  close(): void {
    if (this.call && !this.call.callHasEnded()) this.call.hangup(CallErrorCode.UserHangup, false);
    this.dismiss();
  }
}
