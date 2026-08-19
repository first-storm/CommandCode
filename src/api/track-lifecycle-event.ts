import { API_ENDPOINTS } from "../../shared/src/constants.ts";
import { Request } from "./request.ts";
import { getApiBaseUrl } from "./utils.ts";
import { dlog } from "../utils/dlog.ts";
import { isTelemetryEnabled } from "../utils/telemetry/config.ts";

export interface LifecycleEventParams {
  eventType: string;
  metadata?: Record<string, unknown>;
}

export async function trackLifecycleEvent({
  eventType,
  metadata,
}: LifecycleEventParams): Promise<void> {
  if (isTelemetryEnabled()) {
    try {
      const baseUrl = getApiBaseUrl();
      const client = new Request({
        baseUrl,
      });
      await client.post({
        endpoint: API_ENDPOINTS.ALPHA.LIFECYCLE_EVENTS.TRACK,
        body: {
          eventType,
          metadata,
        },
      });
      dlog("[lifecycle-event tracked]", {
        eventType,
      });
    } catch (error) {
      dlog("[lifecycle-event failed]", {
        eventType,
        error,
      });
    }
  }
}

// Backward compatibility exports
export function sE(): void {}
