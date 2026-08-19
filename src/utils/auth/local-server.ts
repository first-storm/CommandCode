import http from "http";
import net from "net";
import { URL } from "url";

export interface AuthCallbackData {
  apiKey: string;
  state: string;
  userId: string;
  userName: string;
  keyName: string;
  [key: string]: unknown;
}

export interface AuthServerResult {
  server: http.Server;
  waitForCallback: Promise<AuthCallbackData>;
}

export class AuthAccessDeniedError extends Error {
  constructor(message: string = "Authorization was denied by the user") {
    super(message);
    this.name = "AuthAccessDeniedError";
  }
}

// Backward compatibility alias
export { AuthAccessDeniedError as Ub };

const ALLOWED_ORIGINS = [
  "http://localhost:3000",
  "https://staging.commandcode.ai",
  "https://commandcode.ai",
];

const DEFAULT_START_PORT = 5959;
const DEFAULT_MAX_ATTEMPTS = 10;

/**
 * Checks if a specific TCP port is available on localhost (127.0.0.1).
 */
export async function checkPortAvailable(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => {
      resolve(false);
    });
    server.once("listening", () => {
      server.close(() => {
        resolve(true);
      });
    });
    server.listen(port, "127.0.0.1");
  });
}

/**
 * Finds an available port starting from startPort up to maxAttempts.
 */
export async function findAvailablePort(
  startPort: number = DEFAULT_START_PORT,
  maxAttempts: number = DEFAULT_MAX_ATTEMPTS,
): Promise<number> {
  for (let i = 0; i < maxAttempts; i++) {
    const port = startPort + i;
    if (await checkPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(
    `No available port found after ${maxAttempts} attempts starting from port ${startPort}`,
  );
}

function getSuccessHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Authentication Successful</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: #0f172a;
      color: #f8fafc;
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100vh;
      margin: 0;
    }
    .card {
      background: #1e293b;
      padding: 2.5rem;
      border-radius: 1rem;
      box-shadow: 0 10px 25px rgba(0,0,0,0.5);
      text-align: center;
      max-width: 420px;
    }
    .icon {
      font-size: 3rem;
      margin-bottom: 1rem;
      color: #22c55e;
    }
    h1 {
      font-size: 1.5rem;
      margin-bottom: 0.5rem;
    }
    p {
      color: #94a3b8;
      font-size: 0.95rem;
      line-height: 1.5;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">&#10004;</div>
    <h1>Authentication Successful</h1>
    <p>You may now close this browser tab and return to your terminal.</p>
  </div>
</body>
</html>`;
}

function getErrorHtml(errorMessage: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Authentication Failed</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: #0f172a;
      color: #f8fafc;
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100vh;
      margin: 0;
    }
    .card {
      background: #1e293b;
      padding: 2.5rem;
      border-radius: 1rem;
      box-shadow: 0 10px 25px rgba(0,0,0,0.5);
      text-align: center;
      max-width: 420px;
    }
    .icon {
      font-size: 3rem;
      margin-bottom: 1rem;
      color: #ef4444;
    }
    h1 {
      font-size: 1.5rem;
      margin-bottom: 0.5rem;
    }
    p {
      color: #94a3b8;
      font-size: 0.95rem;
      line-height: 1.5;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">&#10008;</div>
    <h1>Authentication Failed</h1>
    <p>${errorMessage}</p>
  </div>
</body>
</html>`;
}

/**
 * Creates a local HTTP server to receive OAuth / CLI login callbacks.
 */
export function createAuthServer(
  port: number,
  expectedState: string,
): AuthServerResult {
  let resolveCallback: (data: AuthCallbackData) => void;
  let rejectCallback: (error: Error) => void;

  const waitForCallback = new Promise<AuthCallbackData>((resolve, reject) => {
    resolveCallback = resolve;
    rejectCallback = reject;
  });

  const server = http.createServer((req, res) => {
    const origin = req.headers.origin || "";
    const matchedOrigin = ALLOWED_ORIGINS.includes(origin)
      ? origin
      : ALLOWED_ORIGINS[0];

    res.setHeader("Access-Control-Allow-Origin", matchedOrigin);
    res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const reqUrl = req.url || "";
    const parsedUrl = new URL(reqUrl, `http://localhost:${port}`);

    if (parsedUrl.pathname !== "/callback") {
      res.setHeader("Content-Type", "application/json");
      res.writeHead(404);
      res.end(JSON.stringify({ success: false, error: "Not found" }));
      return;
    }

    // Handle GET redirect from browser
    if (req.method === "GET") {
      const error = parsedUrl.searchParams.get("error");
      const errorDescription =
        parsedUrl.searchParams.get("error_description") || "";
      const state = parsedUrl.searchParams.get("state");
      const apiKey = parsedUrl.searchParams.get("apiKey");
      const userId = parsedUrl.searchParams.get("userId");
      const userName = parsedUrl.searchParams.get("userName");
      const keyName = parsedUrl.searchParams.get("keyName");

      if (error) {
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.writeHead(200);
        res.end(getErrorHtml(errorDescription || error));
        if (error === "access_denied") {
          rejectCallback(
            new AuthAccessDeniedError(
              errorDescription || "Authorization was denied by the user",
            ),
          );
        } else {
          rejectCallback(new Error(errorDescription || error));
        }
        server.close();
        return;
      }

      if (apiKey && state && userId && userName && keyName) {
        if (state !== expectedState) {
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.writeHead(403);
          res.end(getErrorHtml("Invalid state token"));
          return;
        }

        const data: AuthCallbackData = {
          apiKey,
          state,
          userId,
          userName,
          keyName,
        };

        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.writeHead(200);
        res.end(getSuccessHtml());
        resolveCallback(data);
        server.close();
        return;
      }

      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.writeHead(400);
      res.end(getErrorHtml("Missing required authentication parameters"));
      return;
    }

    if (req.method !== "POST") {
      res.setHeader("Content-Type", "application/json");
      res.writeHead(405);
      res.end(
        JSON.stringify({
          success: false,
          error: "Method not allowed. Use POST or GET.",
        }),
      );
      return;
    }

    res.setHeader("Content-Type", "application/json");

    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString();
      if (body.length > 10000) {
        req.destroy();
      }
    });

    req.on("end", () => {
      try {
        const payload = JSON.parse(body);
        if (payload.error) {
          res.writeHead(200);
          res.end(JSON.stringify({ success: true }));

          if (payload.error === "access_denied") {
            rejectCallback(
              new AuthAccessDeniedError(
                payload.error_description ||
                  "Authorization was denied by the user",
              ),
            );
          } else {
            rejectCallback(
              new Error(payload.error_description || payload.error),
            );
          }
          server.close();
          return;
        }

        const data = payload as AuthCallbackData;
        if (
          !(
            data.apiKey &&
            data.state &&
            data.userId &&
            data.userName &&
            data.keyName
          )
        ) {
          res.writeHead(400);
          res.end(
            JSON.stringify({
              success: false,
              error: "Missing required fields",
            }),
          );
          return;
        }

        if (data.state !== expectedState) {
          res.writeHead(403);
          res.end(
            JSON.stringify({
              success: false,
              error: "Invalid state token",
            }),
          );
          return;
        }

        res.writeHead(200);
        res.end(JSON.stringify({ success: true }));
        resolveCallback(data);
        server.close();
      } catch {
        res.writeHead(400);
        res.end(JSON.stringify({ success: false, error: "Invalid JSON" }));
      }
    });

    req.on("error", () => {
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: "Request error" }));
    });
  });

  server.on("error", (err) => {
    rejectCallback(err);
  });

  server.listen(port, "127.0.0.1");

  return {
    server,
    waitForCallback,
  };
}

/**
 * Stops an active HTTP server cleanly.
 */
export function stopServer(server: http.Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((err) => {
      if (err) {
        if ((err as NodeJS.ErrnoException).code === "ERR_SERVER_NOT_RUNNING") {
          resolve();
        } else {
          reject(err);
        }
      } else {
        resolve();
      }
    });
  });
}

// Backward compatibility initializer
export function Bb(): void {}
