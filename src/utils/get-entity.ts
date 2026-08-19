import { API_ENDPOINTS } from "../../shared/src/constants.ts";
import { Gw as Request } from "../api/request.ts";
import { getApiBaseUrl } from "../api/utils.ts";

export async function getAuthenticatedEntity(): Promise<any> {
  const baseUrl = getApiBaseUrl();
  const request = new Request({
    baseUrl,
  });
  return await request.get({
    endpoint: API_ENDPOINTS.ALPHA.WHOAMI,
  });
}

// Backward compatibility exports
export function $E(): void {}
