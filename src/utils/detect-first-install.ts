import { trackLifecycleEvent } from "../api/track-lifecycle-event.ts";
import { dlog } from "./dlog.ts";
import { getPackageJson } from "./package.ts";
import { loadUserConfig, updateUserConfig } from "./user-config.ts";

export let firstInstallPromise: Promise<void> | null = null;

export async function hasBeenInstalled(): Promise<boolean> {
  try {
    const config = await loadUserConfig();
    return config.installed === true;
  } catch {
    return false;
  }
}

export async function markAsInstalled(): Promise<void> {
  try {
    await updateUserConfig({
      installed: true,
    });
  } catch (error) {
    dlog("[detect-first-install] failed to mark as installed", {
      error,
    });
  }
}

export async function detectAndTrackFirstInstall(): Promise<void> {
  if (await hasBeenInstalled()) {
    return;
  }
  if (!firstInstallPromise) {
    firstInstallPromise = (async () => {
      try {
        const cliVersion = getPackageJson().version || "unknown";
        await trackLifecycleEvent({
          eventType: "cli_installed",
          metadata: {
            cliVersion,
          },
        });
        await markAsInstalled();
        dlog("[detect-first-install] tracked first install");
      } catch (error) {
        dlog("[detect-first-install] failed to track", {
          error,
        });
      } finally {
        firstInstallPromise = null;
      }
    })();
  }
  return firstInstallPromise;
}

// Backward compatibility exports
export { firstInstallPromise as oE };
export function pE(): void {}
