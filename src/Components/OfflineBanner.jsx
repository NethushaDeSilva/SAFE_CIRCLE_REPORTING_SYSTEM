import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "../hooks/useOnlineStatus";

// Shown only while the device has no connection. The service worker still
// serves the cached app shell, so the app keeps working — this tells the user
// why new reports are not appearing.
export default function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 bg-accent-500 px-4 py-2 text-center text-sm font-semibold text-slate-900"
    >
      <WifiOff size={16} aria-hidden="true" />
      You are offline. Reports cannot be sent until the connection returns.
    </div>
  );
}
