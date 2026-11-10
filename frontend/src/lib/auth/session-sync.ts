export const AUTH_SESSION_CHANGE_STORAGE_KEY = "fi360:auth-session-changed";

const CHANNEL_NAME = "fi360-auth-session";
export const AUTH_SESSION_EXPIRED_EVENT = "fi360:session-expired";

export function createAuthSessionSync(onSessionChange: () => void) {
  let channel: BroadcastChannel | null = null;
  let notificationTimer: number | undefined;

  const scheduleNotification = () => {
    if (notificationTimer !== undefined) return;
    notificationTimer = window.setTimeout(() => {
      notificationTimer = undefined;
      onSessionChange();
    }, 0);
  };
  const handleStorage = (event: StorageEvent) => {
    if (event.key === AUTH_SESSION_CHANGE_STORAGE_KEY) scheduleNotification();
  };
  const handleSessionExpired = () => scheduleNotification();

  if ("BroadcastChannel" in window) {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.addEventListener("message", scheduleNotification);
  }
  window.addEventListener("storage", handleStorage);
  window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, handleSessionExpired);

  return {
    announce() {
      channel?.postMessage({ type: "session-changed" });
      try {
        window.localStorage.setItem(AUTH_SESSION_CHANGE_STORAGE_KEY, crypto.randomUUID());
      } catch {
        // BroadcastChannel remains available when local storage is unavailable.
      }
    },
    close() {
      if (notificationTimer !== undefined) window.clearTimeout(notificationTimer);
      channel?.close();
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(AUTH_SESSION_EXPIRED_EVENT, handleSessionExpired);
    },
  };
}
