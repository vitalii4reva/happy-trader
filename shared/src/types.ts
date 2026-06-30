/** Widget kinds the dashboard can render. `text` is required by the task's acceptance criteria. */
export type WidgetType = 'candle' | 'bar' | 'pie' | 'datagrid' | 'text';

export const WIDGET_TYPES: readonly WidgetType[] = ['candle', 'bar', 'pie', 'datagrid', 'text'];

/** One OHLCV bar. `t` is a unix-seconds timestamp. */
export interface Candle {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

/** A tradable symbol in the fixed pool of 10. */
export interface SymbolMeta {
  symbol: string;
  name: string;
}

export type ThemeName = 'light' | 'dark';
export const THEME_NAMES: readonly ThemeName[] = ['light', 'dark'];

/** Per-user UI settings. `theme` absent → follow the OS preference. */
export interface UserSettings {
  theme?: ThemeName;
}

/** Public user DTO (no password hash) — what /auth/me returns. */
export interface User {
  id: number;
  username: string;
  displayName: string;
  settings: UserSettings;
}

/** A dashboard widget as stored/sent. `config` is per-type (e.g. text content, candle interval). */
export interface Widget {
  id: string;
  type: WidgetType;
  symbols: string[];
  config: Record<string, unknown>;
}
