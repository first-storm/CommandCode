import path from "path";

export interface CustomReplacement {
  pattern: RegExp | string;
  replacement: string;
}

export interface PathSanitizerOptions {
  projectRoot?: string;
  useHomeShorthand?: boolean;
  customReplacements?: CustomReplacement[];
}

export interface SanitizedPathOptions {
  projectRoot: string;
  useHomeShorthand: boolean;
  customReplacements: CustomReplacement[];
}

export const UNIX_USER_PATH_REGEX = /\/(?:Users|home)\/[^\/\s]+(?:\/[^\s]*)?/g;
export const WINDOWS_USER_PATH_REGEX =
  /[A-Za-z]:\\(?:Users\\[^\\]+(?:\\[^\\]*)*|[^\s]*)/g;
export const ABSOLUTE_PATH_TOKEN_REGEX =
  /(?:^|\s)([A-Za-z]:\\[^\s]*|\/[^\s]*)/g;
export const SLASH_COMMAND_REGEX = /^\/[a-z][a-z0-9-]*$/i;
export const TRAILING_PUNCTUATION_REGEX = /[,.;:!?)\]}'"`]+$/;

// Compatibility aliases
export const Mf = UNIX_USER_PATH_REGEX;
export const Rf = WINDOWS_USER_PATH_REGEX;
export const $f = ABSOLUTE_PATH_TOKEN_REGEX;
export const Lf = SLASH_COMMAND_REGEX;
export const Df = TRAILING_PUNCTUATION_REGEX;

/**
 * Checks if a token matches the slash-command pattern (e.g. /commit, /compact).
 */
export function isSlashCommandToken(token: string): boolean {
  const stripped = token.replace(TRAILING_PUNCTUATION_REGEX, "");
  return SLASH_COMMAND_REGEX.test(stripped);
}

export class PathSanitizer {
  public projectRoot: string;
  public homeDir: string;
  public options: SanitizedPathOptions;

  constructor(options: PathSanitizerOptions = {}) {
    this.projectRoot = options.projectRoot || process.cwd();
    this.homeDir = this.getHomeDirectory();
    this.options = {
      projectRoot: this.projectRoot,
      useHomeShorthand: options.useHomeShorthand ?? true,
      customReplacements: options.customReplacements || [],
    };
  }

  /**
   * Sanitizes paths inside message contents and metadata.
   */
  public sanitizeMessage<T = any>(message: T): T {
    if (!message) {
      return message;
    }
    const cloned = JSON.parse(JSON.stringify(message));
    const targetMessage = cloned.message || cloned;
    targetMessage.content = this.sanitizeContent(targetMessage.content);
    if (cloned.message) {
      cloned.message = targetMessage;
    }
    if (cloned.metadata) {
      cloned.metadata = this.sanitizeObject(cloned.metadata);
    }
    return cloned;
  }

  /**
   * Sanitizes content which can be a string, an array of content blocks, or an object.
   */
  public sanitizeContent(content: any): any {
    if (typeof content === "string") {
      return this.sanitizeText(content);
    }
    if (Array.isArray(content)) {
      return content.map((block) => this.sanitizeContentBlock(block));
    }
    if (content && typeof content === "object") {
      return this.sanitizeLegacyContent(content);
    }
    return content;
  }

  /**
   * Sanitizes a content block (text, tool_use, tool-call, etc.).
   */
  public sanitizeContentBlock(block: any): any {
    if (block.type === "text" && typeof block.text === "string") {
      return {
        ...block,
        text: this.sanitizeText(block.text),
      };
    }
    if (
      (block.type === "tool_use" && block.input) ||
      (block.type === "tool-call" && block.input)
    ) {
      return {
        ...block,
        input: this.sanitizeToolInput(block.input),
      };
    }
    return block;
  }

  /**
   * Sanitizes legacy content objects with input / output text fields.
   */
  public sanitizeLegacyContent(content: any): any {
    const result = { ...content };
    if (result.input) {
      result.input = this.sanitizeText(result.input);
    }
    if (result.output) {
      result.output = this.sanitizeText(result.output);
    }
    return result;
  }

  /**
   * Sanitizes tool input objects by checking common path parameters and text content.
   */
  public sanitizeToolInput(input: any): any {
    if (!input || typeof input !== "object") {
      return input;
    }
    const result = { ...input };
    const pathKeys = ["absolutePath", "filePath", "path", "file_path"];
    for (const key of pathKeys) {
      if (result[key] && typeof result[key] === "string") {
        result[key] = this.sanitizePath(result[key]);
      }
    }
    if (result.directory && typeof result.directory === "string") {
      result.directory = this.sanitizePath(result.directory);
    }
    if (result.content && typeof result.content === "string") {
      result.content = this.sanitizeText(result.content);
    }
    return result;
  }

  /**
   * Replaces custom replacement patterns and absolute file paths in text.
   */
  public sanitizeText(text: string): string {
    if (!text || typeof text !== "string") {
      return text;
    }
    let result = text;
    for (const { pattern, replacement } of this.options.customReplacements) {
      result = result.replace(pattern, replacement);
    }
    result = this.replaceAbsolutePaths(result);
    return result;
  }

  /**
   * Sanitizes a single file path string.
   */
  public sanitizePath(filePath: string): string {
    if (!filePath || typeof filePath !== "string") {
      return filePath;
    }
    if (isSlashCommandToken(filePath)) {
      return filePath;
    }
    if (!path.isAbsolute(filePath) && !this.isWindowsAbsolutePath(filePath)) {
      return filePath;
    }
    const relativePath = this.tryProjectRelative(filePath);
    if (relativePath !== null) {
      return relativePath;
    }
    if (this.options.useHomeShorthand && filePath.startsWith(this.homeDir)) {
      return filePath.replace(this.homeDir, "~");
    }
    if (this.isUserPath(filePath)) {
      return `<user-home>/${path.relative(this.homeDir, filePath)}`;
    }
    return `<system-path>/${path.basename(filePath)}`;
  }

  /**
   * Tries to convert an absolute path to a project-relative path.
   */
  public tryProjectRelative(filePath: string): string | null {
    try {
      const rel = path.relative(this.projectRoot, filePath);
      if (rel.startsWith("../../../")) {
        return null;
      }
      if (rel.startsWith("../")) {
        return rel;
      }
      return `./${rel}`;
    } catch {
      return null;
    }
  }

  /**
   * Replaces absolute paths in a text string.
   */
  public replaceAbsolutePaths(text: string): string {
    let result = text.replace(UNIX_USER_PATH_REGEX, (match) =>
      this.sanitizePath(match)
    );
    result = result.replace(WINDOWS_USER_PATH_REGEX, (match) =>
      this.sanitizePath(match)
    );
    result = result.replace(ABSOLUTE_PATH_TOKEN_REGEX, (match, token) => {
      if (isSlashCommandToken(token)) {
        return match;
      }
      return (
        match.substring(0, match.length - token.length) +
        this.sanitizePath(token)
      );
    });
    return result;
  }

  /**
   * Sanitizes string values inside an arbitrary object recursively.
   */
  public sanitizeObject(obj: any): any {
    if (!obj || typeof obj !== "object") {
      return obj;
    }
    if (Array.isArray(obj)) {
      return obj.map((item) => this.sanitizeObject(item));
    }
    const result: Record<string, any> = {};
    for (const [key, val] of Object.entries(obj)) {
      result[key] =
        typeof val !== "string"
          ? typeof val !== "object" || val === null
            ? val
            : this.sanitizeObject(val)
          : this.sanitizeText(val as string);
    }
    return result;
  }

  /**
   * Checks if path is a Windows absolute path (e.g. C:\...).
   */
  public isWindowsAbsolutePath(filePath: string): boolean {
    return /^[A-Za-z]:\\/.test(filePath);
  }

  /**
   * Checks if path is within a user directory (/Users/, /home/, or \Users\).
   */
  public isUserPath(filePath: string): boolean {
    return (
      filePath.includes("/Users/") ||
      filePath.includes("/home/") ||
      filePath.includes("\\Users\\")
    );
  }

  /**
   * Gets current user's home directory.
   */
  public getHomeDirectory(): string {
    return process.env.HOME || process.env.USERPROFILE || "";
  }

  /**
   * Factory method to create a PathSanitizer for a given project root.
   */
  public static forProject(projectRoot?: string): PathSanitizer {
    return new PathSanitizer({
      projectRoot,
      useHomeShorthand: true,
    });
  }

  /**
   * Static helper to sanitize a single message.
   */
  public static sanitizeMessage<T = any>(message: T, projectRoot?: string): T {
    return PathSanitizer.forProject(projectRoot).sanitizeMessage(message);
  }

  /**
   * Static helper to sanitize an array of messages.
   */
  public static sanitizeMessages<T = any>(
    messages: T[],
    projectRoot?: string
  ): T[] {
    const sanitizer = PathSanitizer.forProject(projectRoot);
    return messages.map((msg) => sanitizer.sanitizeMessage(msg));
  }
}

// Backward compatibility export
export const Of = PathSanitizer;

/**
 * Legacy initialization stub for backwards compatibility.
 */
export function zf(): void {}
