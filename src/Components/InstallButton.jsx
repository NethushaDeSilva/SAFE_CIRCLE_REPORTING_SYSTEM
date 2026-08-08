import { Download } from "lucide-react";
import { useInstallPrompt } from "../hooks/useInstallPrompt";

/*
 * Renders nothing unless the browser has told us the app is installable, so
 * the UI never offers an action that would silently fail.
 */
export default function InstallButton({ className = "", compact = false }) {
  const { canInstall, promptInstall } = useInstallPrompt();

  if (!canInstall) return null;

  return (
    <button
      type="button"
      onClick={promptInstall}
      aria-label="Install SafeCircle on this device"
      className={
        compact
          ? `grid h-10 w-10 place-items-center rounded-lg border border-black/10 bg-white/70 text-brand-700 transition hover:bg-white dark:border-white/10 dark:bg-white/10 dark:text-white ${className}`
          : `inline-flex h-10 items-center gap-2 rounded-lg bg-accent-600 px-4 text-sm font-bold text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-700 ${className}`
      }
    >
      <Download size={17} aria-hidden="true" />
      {compact ? null : "Install app"}
    </button>
  );
}
