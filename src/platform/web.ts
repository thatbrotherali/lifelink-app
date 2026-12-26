import type { InstallState, PermissionState, Platform, PositionResult } from './types';

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function createEmitter() {
  const listeners = new Set<() => void>();
  return {
    emit: () => [...listeners].forEach((l) => l()),
    subscribe(l: () => void) {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
  };
}

/** The browser and installed web app version of the platform. */
export function createWebPlatform(): Platform {
  const installEvents = createEmitter();
  let installPrompt: InstallPromptEvent | undefined;
  let justInstalled = false;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // The member chooses when, from Home or Settings.
    installPrompt = e as InstallPromptEvent;
    installEvents.emit();
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = undefined;
    justInstalled = true;
    installEvents.emit();
  });

  const installState = (): InstallState => {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (navigator as { standalone?: boolean }).standalone === true;
    if (standalone || justInstalled) return 'installed';
    if (!window.isSecureContext) return 'insecure';
    if (installPrompt) return 'ready';
    const ios =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);
    return ios ? 'manual-ios' : 'manual';
  };

  const permission = (): PermissionState => {
    if (typeof Notification === 'undefined' || !window.isSecureContext) return 'unsupported';
    return Notification.permission === 'default' ? 'ask' : Notification.permission;
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };

  return {
    share: {
      copy,
      canShareFile: (file) => typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] }) === true,
      async shareFile(file) {
        try {
          await navigator.share({ files: [file] });
          return 'shared';
        } catch (error) {
          return (error as Error).name === 'AbortError' ? 'cancelled' : 'failed';
        }
      },
      async share(content) {
        if (navigator.share) {
          try {
            await navigator.share(content);
            return 'shared';
          } catch (error) {
            if ((error as Error).name === 'AbortError') return 'cancelled';
          }
        }
        const text = [content.text, content.url].filter(Boolean).join('\n');
        return (await copy(text)) ? 'copied' : 'failed';
      },
    },
    notifications: {
      getPermission: permission,
      async requestPermission() {
        if (permission() === 'ask') await Notification.requestPermission();
        return permission();
      },
      async show({ title, body, tag, path }) {
        if (permission() !== 'granted') return false;
        const options = { body, tag, icon: 'icons/icon-192.png', data: { path: path ?? '/' } };
        try {
          // Android only allows notifications through the service worker.
          const registration = await navigator.serviceWorker?.getRegistration();
          if (registration?.active) await registration.showNotification(title, options);
          else {
            const n = new Notification(title, options);
            n.onclick = () => {
              window.focus();
              location.hash = path ?? '/';
              n.close();
            };
          }
          return true;
        } catch {
          return false;
        }
      },
    },
    geolocation: {
      getCurrent({ timeoutMs = 15_000, highAccuracy = true } = {}) {
        if (!navigator.geolocation || !window.isSecureContext)
          return Promise.resolve<PositionResult>({ ok: false, reason: 'unsupported' });
        return new Promise<PositionResult>((resolve) => {
          // Some browsers never answer while their permission question is ignored.
          const guard = setTimeout(() => resolve({ ok: false, reason: 'timeout' }), timeoutMs + 5_000);
          const finish = (r: PositionResult) => {
            clearTimeout(guard);
            resolve(r);
          };
          navigator.geolocation.getCurrentPosition(
            ({ coords, timestamp }) =>
              finish({
                ok: true,
                position: {
                  latitude: coords.latitude,
                  longitude: coords.longitude,
                  accuracy: coords.accuracy,
                  at: new Date(timestamp).toISOString(),
                },
              }),
            (e) =>
              finish({ ok: false, reason: e.code === 1 ? 'denied' : e.code === 3 ? 'timeout' : 'unavailable' }),
            { enableHighAccuracy: highAccuracy, timeout: timeoutMs, maximumAge: 60_000 },
          );
        });
      },
    },
    install: {
      getState: installState,
      subscribe: installEvents.subscribe,
      async prompt() {
        const event = installPrompt;
        if (!event) return 'unavailable';
        installPrompt = undefined; // A browser allows each prompt once.
        await event.prompt();
        const { outcome } = await event.userChoice;
        installEvents.emit();
        return outcome;
      },
    },
    network: {
      isOnline: () => navigator.onLine !== false,
      subscribe(listener) {
        window.addEventListener('online', listener);
        window.addEventListener('offline', listener);
        return () => {
          window.removeEventListener('online', listener);
          window.removeEventListener('offline', listener);
        };
      },
    },
    storage: {
      async requestPersistence() {
        return (await navigator.storage?.persist?.().catch(() => false)) ?? false;
      },
      async isPersistent() {
        return (await navigator.storage?.persisted?.().catch(() => false)) ?? false;
      },
      async estimate() {
        const e = await navigator.storage?.estimate?.().catch(() => undefined);
        if (!e || e.usage === undefined) return undefined;
        return { usedBytes: e.usage, availableBytes: Math.max(0, (e.quota ?? 0) - e.usage) };
      },
    },
    files: {
      save(name, content) {
        const url = URL.createObjectURL(content);
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
    },
  };
}
