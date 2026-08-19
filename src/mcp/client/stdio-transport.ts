import { spawn, type ChildProcess } from "child_process";
import { EventEmitter } from "events";

/**
 * Checks whether a given command string looks like an HTTP/HTTPS URL.
 * Used to provide clear guidance if a user accidentally passes a URL to stdio transport.
 *
 * @param str - The command string to inspect.
 * @returns True if the string starts with http: or https: scheme.
 */
export function looksLikeHttpUrl(str: string): boolean {
  try {
    const parsed = new URL(str);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export interface StdioTransportOptions {
  command: string;
  args?: string[];
  env?: Record<string, string>;
}

export interface StdioServerConfig {
  transport?: string;
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  [key: string]: unknown;
}

interface PendingRequest {
  resolve: (value: any) => void;
  reject: (err: Error) => void;
}

/**
 * Client transport for MCP servers communicating over stdio (child processes).
 * Spawns the process, frames requests/responses via newline-delimited JSON-RPC 2.0,
 * and handles lifecycle, error, and timeout events.
 */
export class StdioClientTransport extends EventEmitter {
  public static readonly REQUEST_TIMEOUT_MS = 80000;

  public readonly options: StdioTransportOptions;
  private process: ChildProcess | null = null;
  private buffer: string = "";
  private pendingRequests: Map<number | string, PendingRequest> = new Map();
  private nextRequestId: number = 0;
  private isConnected: boolean = false;

  constructor(options: StdioTransportOptions) {
    super();
    this.options = options;
  }

  /**
   * Instantiates a StdioClientTransport from a server configuration object.
   */
  public static fromConfig(config: StdioServerConfig): StdioClientTransport {
    if (config.transport !== "stdio") {
      throw new Error("Config is not for stdio transport");
    }
    if (!config.command) {
      throw new Error("Command is required for stdio transport");
    }
    return new StdioClientTransport({
      command: config.command,
      args: config.args,
      env: config.env,
    });
  }

  /**
   * Whether the transport is currently connected and the child process is alive.
   */
  public get connected(): boolean {
    return this.isConnected;
  }

  /**
   * Spawns the child process and establishes stdio communication.
   */
  public async connect(): Promise<void> {
    if (this.isConnected) {
      return;
    }

    if (looksLikeHttpUrl(this.options.command)) {
      throw new Error(
        `MCP stdio command looks like a URL (${this.options.command}). Use the http transport for hosted MCP servers (e.g. \`cmd mcp add --transport http <name> <url>\`).`,
      );
    }

    return new Promise<void>((resolve, reject) => {
      try {
        this.process = spawn(
          this.options.command,
          this.options.args || [],
          {
            stdio: ["pipe", "pipe", "pipe"],
            env: {
              ...process.env,
              ...this.options.env,
            },
            shell: process.platform === "win32",
          },
        );

        let settled = false;
        const settleOnce = (callback: () => void) => {
          if (!settled) {
            settled = true;
            callback();
          }
        };

        this.process.once("spawn", () => {
          settleOnce(() => {
            this.isConnected = true;
            resolve();
          });
        });

        this.process.on("error", (err) => {
          const explained = this.explainSpawnError(err);
          if (settled) {
            this.handleError(explained);
          } else {
            settleOnce(() => reject(explained));
          }
        });

        this.process.on("exit", (code, signal) => {
          this.isConnected = false;
          this.emit("close", code, signal);

          const reason = signal ? `signal ${signal}` : `code ${code}`;
          for (const [, pending] of this.pendingRequests) {
            pending.reject(new Error(`Process exited with ${reason}`));
          }
          this.pendingRequests.clear();
        });

        this.process.stdout?.on("data", (chunk: Buffer | string) => {
          this.handleData(chunk.toString());
        });

        this.process.stderr?.on("data", (chunk: Buffer | string) => {
          this.emit("stderr", chunk.toString());
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Sends a JSON-RPC 2.0 request to the child process and awaits a response.
   */
  public async request<T = any>(
    method: string,
    params?: Record<string, unknown>,
  ): Promise<T> {
    if (!this.isConnected || !this.process?.stdin) {
      throw new Error("Transport is not connected");
    }

    const id = this.nextRequestId++;
    const message = {
      jsonrpc: "2.0",
      method,
      id,
      ...(params !== undefined ? { params } : {}),
    };

    return new Promise<T>((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        this.pendingRequests.delete(id);
        reject(new Error("Request timed out"));
      }, StdioClientTransport.REQUEST_TIMEOUT_MS);

      this.pendingRequests.set(id, {
        resolve: (response: T) => {
          clearTimeout(timeoutId);
          resolve(response);
        },
        reject: (err: Error) => {
          clearTimeout(timeoutId);
          reject(err);
        },
      });

      const line = `${JSON.stringify(message)}\n`;
      this.process?.stdin?.write(line, (err) => {
        if (err) {
          clearTimeout(timeoutId);
          this.pendingRequests.delete(id);
          reject(err);
        }
      });
    });
  }

  /**
   * Sends a JSON-RPC 2.0 notification to the child process (no response expected).
   */
  public notify(method: string, params?: Record<string, unknown>): void {
    if (!this.isConnected || !this.process?.stdin) {
      throw new Error("Transport is not connected");
    }

    const message = {
      jsonrpc: "2.0",
      method,
      ...(params !== undefined ? { params } : {}),
    };

    const line = `${JSON.stringify(message)}\n`;
    this.process.stdin.write(line, (err) => {
      if (err) {
        this.handleError(err);
      }
    });
  }

  /**
   * Terminates the child process and cleans up resources.
   */
  public async close(): Promise<void> {
    if (this.process) {
      this.process.stdin?.end();
      this.process.kill();
      this.process = null;
    }
    this.isConnected = false;
    this.pendingRequests.clear();
  }

  private handleData(data: string): void {
    this.buffer += data;
    let newlineIdx: number;
    while ((newlineIdx = this.buffer.indexOf("\n")) !== -1) {
      const line = this.buffer.substring(0, newlineIdx);
      this.buffer = this.buffer.substring(newlineIdx + 1);
      if (line.trim()) {
        this.handleMessage(line);
      }
    }
  }

  private handleMessage(rawMessage: string): void {
    try {
      const parsed = JSON.parse(rawMessage);
      if (
        parsed &&
        typeof parsed === "object" &&
        "id" in parsed &&
        parsed.id !== undefined
      ) {
        const pending = this.pendingRequests.get(parsed.id);
        if (pending) {
          this.pendingRequests.delete(parsed.id);
          pending.resolve(parsed);
        }
      } else {
        this.emit("notification", parsed);
      }
    } catch {
      this.safeEmitError(new Error(`Failed to parse message: ${rawMessage}`));
    }
  }

  private handleError(err: Error): void {
    this.isConnected = false;
    this.safeEmitError(err);
  }

  private explainSpawnError(err: any): Error {
    if (err?.code !== "ENOENT") {
      return err instanceof Error ? err : new Error(String(err));
    }
    const command = this.options.command;
    const hint =
      process.platform === "win32"
        ? "Make sure it's installed and on PATH (Windows ships some commands as .cmd shims)."
        : "Make sure it's installed and on PATH.";
    return new Error(`Command "${command}" not found. ${hint}`);
  }

  private safeEmitError(err: Error): void {
    if (this.listenerCount("error") > 0) {
      this.emit("error", err);
    }
  }
}

// Backward-compatible exports
export {
  StdioClientTransport as OS,
  StdioClientTransport as StdioTransport,
};

export function jS(): void {}
