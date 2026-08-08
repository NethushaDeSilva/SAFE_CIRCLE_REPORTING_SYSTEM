import { useCallback, useEffect, useState } from "react";

/*
 * Wraps the `beforeinstallprompt` flow.
 *
 * The browser fires that event only when it considers the app installable
 * (served over HTTPS, has a manifest with icons, has a registered service
 * worker). The event must be stored, because `prompt()` can only be called
 * from a user gesture later on — which is why the install button cannot
 * simply call an install API directly.
 */
export function useInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() => isRunningStandalone());

  useEffect(() => {
    function handleBeforeInstallPrompt(event) {
      // Stop Chrome's own mini-infobar so we can place the button ourselves.
      event.preventDefault();
      setDeferredPrompt(event);
    }

    function handleAppInstalled() {
      setDeferredPrompt(null);
      setIsInstalled(true);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return "unavailable";

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    // The event is single-use; a fresh one arrives if the user declines and
    // becomes eligible again later.
    setDeferredPrompt(null);
    if (outcome === "accepted") setIsInstalled(true);
    return outcome;
  }, [deferredPrompt]);

  return {
    canInstall: Boolean(deferredPrompt) && !isInstalled,
    isInstalled,
    promptInstall,
  };
}

function isRunningStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari does not implement display-mode.
    window.navigator.standalone === true
  );
}
