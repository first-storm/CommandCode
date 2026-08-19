import fs from "fs/promises";
import os from "os";
import path from "path";
import { z } from "zod";
import { getApiEnv } from "../utils/env.ts";

export const OAuthAuthInfo = z.object({
  type: z.literal("oauth"),
  refresh: z.string(),
  access: z.string(),
  expires: z.number(),
  accountId: z.string().optional(),
});

export type OAuthAuthInfo = z.infer<typeof OAuthAuthInfo>;

export const ApiKeyAuthInfo = z.object({
  type: z.literal("api"),
  key: z.string(),
});

export type ApiKeyAuthInfo = z.infer<typeof ApiKeyAuthInfo>;

export const AuthInfo = z.discriminatedUnion("type", [
  OAuthAuthInfo,
  ApiKeyAuthInfo,
]);

export type AuthInfo = z.infer<typeof AuthInfo>;

export function getAuthDir(): string {
  return path.join(os.homedir(), ".commandcode");
}

export function getAuthFile(): string {
  const env = getApiEnv();
  const filename =
    env === "local"
      ? "auth.local.json"
      : env === "staging"
        ? "auth.staging.json"
        : "auth.json";
  return path.join(getAuthDir(), filename);
}

export async function get(provider: string): Promise<AuthInfo | undefined> {
  try {
    const filePath = getAuthFile();
    const content = await fs.readFile(filePath, "utf-8");
    return JSON.parse(content)[provider];
  } catch {
    return undefined;
  }
}

export async function set(provider: string, info: AuthInfo): Promise<void> {
  const dir = getAuthDir();
  const filePath = getAuthFile();
  await fs.mkdir(dir, { recursive: true });

  let data: Record<string, AuthInfo> = {};
  try {
    const content = await fs.readFile(filePath, "utf-8");
    data = JSON.parse(content);
  } catch {}

  data[provider] = info;
  await fs.writeFile(filePath, JSON.stringify(data, null, 2));
  await fs.chmod(filePath, 0o600);
}

export async function remove(provider: string): Promise<void> {
  const filePath = getAuthFile();
  try {
    const content = await fs.readFile(filePath, "utf-8");
    const data = JSON.parse(content);
    delete data[provider];

    if (Object.keys(data).length === 0) {
      await fs.unlink(filePath);
    } else {
      await fs.writeFile(filePath, JSON.stringify(data, null, 2));
      await fs.chmod(filePath, 0o600);
    }
  } catch {}
}

export async function list(): Promise<Record<string, AuthInfo>> {
  try {
    const filePath = getAuthFile();
    const content = await fs.readFile(filePath, "utf-8");
    return JSON.parse(content);
  } catch {
    return {};
  }
}

export const AuthStorage = {
  OAuth: OAuthAuthInfo,
  ApiKey: ApiKeyAuthInfo,
  Info: AuthInfo,
  get,
  set,
  remove,
  list,
};

// Backward compatibility exports
export { AuthStorage as Ln };
export function Wn(): void {}
