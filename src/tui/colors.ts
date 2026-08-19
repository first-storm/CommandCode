import chalk from "chalk";
import pc from "picocolors";

/**
 * Base color palette definition for CommandCode TUI.
 */
export const BASE_COLORS = {
  CYAN: "#7AD4D6",
  GREEN: "#2EBD8E",
  GRAY: "#636D83",
  WHITE: "#E5E5E5",
  YELLOW: "#F5B731",
  RED: "#E84057",
  BLUE: "#5945B1",
  MAGENTA: "#F2608A",
  DIM: "#636D83",
  DIMMER: "#4C556A",
  DIMMEST: "#353D50",
} as const;

export const COLORS = BASE_COLORS;

/**
 * Semantic theme tokens
 */
export const PRIMARY_COLOR = "#E4CCFF";
export const SECONDARY_COLOR = "#B1BAF9";
export const ACCENT_COLOR = "#A599E9";
export const ACCENT_COLOR_ALT = "#E4CCFF";
export const MUTED_COLOR = "#636D83";
export const DIM_COLOR = BASE_COLORS.DIM;
export const WARNING_COLOR = "#F5B731";
export const WARNING_COLOR_ALT = "#F5B731";
export const ORANGE_COLOR = "#F49D2A";
export const PURPLE_COLOR = "#8367F4";
export const BORDER_COLOR = "#6E61A3";

/**
 * MCP and Badge theme colors
 */
export const BADGE_THEME = {
  BADGE_BG: "#08575B",
  BADGE_FG: "#f4f4f4",
  TEXT: "#02888E",
} as const;

export const MCP_COLORS = BADGE_THEME;

/**
 * Diff viewer theme colors
 */
export const DIFF_THEME = {
  REMOVED_BG: "#5C0112",
  ADDED_BG: "#04473A",
  REMOVED_TEXT: "#D95A6A",
  ADDED_TEXT: "#4CC88E",
  REMOVED_HIGHLIGHT_BG: "#7D2233",
  ADDED_HIGHLIGHT_BG: "#2E6B4A",
  LINE_NUM: "#636D83",
} as const;

export const DIFF_COLORS = DIFF_THEME;

/**
 * Chat and message theme colors
 */
export const USER_MESSAGE_THEME = {
  BG: "#5945B1",
  FG: "#f4f4f4",
} as const;

export const ASSISTANT_MESSAGE_THEME = {
  BG: "#2D2B55",
  FG: "#E4CCFF",
} as const;

export const TOOL_MESSAGE_THEME = {
  BG: "#6943FF",
  FG: "#f4f4f4",
} as const;

/**
 * Status indicator colors
 */
export const STATUS_THEME = {
  SUCCESS: "#35AD68",
  ERROR: "#E84057",
  WARNING: "#F5B731",
  IN_PROGRESS: "#E4CCFF",
} as const;

export const STATUS_COLORS = STATUS_THEME;

/**
 * Selection menu colors
 */
export const SELECT_THEME = {
  BG: "#2D2B55",
  POINTER: "#A599E9",
} as const;

/**
 * Pull request status colors
 */
export const PR_STATUS_THEME = {
  OPEN: "#F5B731",
  MERGED: "#A78BFA",
} as const;

/**
 * Markdown rendering colors
 */
export const MARKDOWN_THEME = {
  CODE: "#B1BAF9",
  HEADING: "#A599E9",
} as const;

/**
 * Spinner and animation gradient frames
 */
export const SPINNER_GRADIENT = [
  "#A599E9",
  "#E4CCFF",
  "#ABA5CE",
  "#CCC7E1",
  "#FFFFFF",
  "#EADAFF",
  "#ABA5CE",
  "#E4CCFF",
  "#A599E9",
] as const;

/**
 * Highlight theme colors
 */
export const HIGHLIGHT_THEME = {
  TEXT: "#B1BAF9",
  BG: "#5646AB",
} as const;

/**
 * ANSI Chalk/Picocolors formatters for theme tokens
 */
export const formatters = {
  primary: chalk.hex(PRIMARY_COLOR),
  secondary: chalk.hex(SECONDARY_COLOR),
  accent: chalk.hex(ACCENT_COLOR),
  success: chalk.hex(STATUS_THEME.SUCCESS),
  warning: chalk.hex(STATUS_THEME.WARNING),
  error: chalk.hex(STATUS_THEME.ERROR),
  muted: chalk.hex(MUTED_COLOR),
  dim: chalk.hex(BASE_COLORS.DIM),
  dimmer: chalk.hex(BASE_COLORS.DIMMER),
  dimmest: chalk.hex(BASE_COLORS.DIMMEST),
  cyan: pc.cyan,
  green: pc.green,
  yellow: pc.yellow,
  red: pc.red,
  blue: pc.blue,
  magenta: pc.magenta,
  gray: pc.gray,
  white: pc.white,
};

// Backward-compatibility aliases for unrestored modules
export {
  BASE_COLORS as cr,
  PRIMARY_COLOR as ur,
  BADGE_THEME as dr,
  ACCENT_COLOR_ALT as mr,
  WARNING_COLOR_ALT as pr,
  DIFF_THEME as gr,
  USER_MESSAGE_THEME as hr,
  ASSISTANT_MESSAGE_THEME as fr,
  TOOL_MESSAGE_THEME as yr,
  STATUS_THEME as wr,
  SECONDARY_COLOR as Sr,
  MUTED_COLOR as br,
  SELECT_THEME as Er,
  ACCENT_COLOR as vr,
  WARNING_COLOR as Cr,
  PURPLE_COLOR as kr,
  PR_STATUS_THEME as Tr,
  ORANGE_COLOR as _r,
  MARKDOWN_THEME as xr,
  SPINNER_GRADIENT as Ar,
  BORDER_COLOR as Pr,
  DIM_COLOR as Ir,
  HIGHLIGHT_THEME as Nr,
};

export function $r(): void {}
