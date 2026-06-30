/** 10-colour palette — one slot per symbol in the fixed pool. */
export const SYMBOL_PALETTE = [
  '#448AFF', '#00E676', '#FFAB40', '#FF1744', '#B388FF',
  '#18FFFF', '#FFD740', '#69F0AE', '#FF8A80', '#8C9EFF',
];

/** Read a widget's saved symbol→colour map from its config (defensive). */
export function widgetColors(config: Record<string, unknown>): Record<string, string> {
  const c = config.colors;
  if (c && typeof c === 'object' && !Array.isArray(c)) return c as Record<string, string>;
  return {};
}

/**
 * Ensure every symbol has a colour: keep existing assignments, and give each new
 * symbol the next palette colour not already used in this widget (cycling). Colours
 * are per-widget, so the same ticker may differ between widgets.
 */
export function assignColors(
  symbols: string[],
  existing: Record<string, string> = {},
): Record<string, string> {
  const result: Record<string, string> = {};
  const used = new Set<string>();
  for (const s of symbols) {
    if (existing[s]) {
      result[s] = existing[s];
      used.add(existing[s]);
    }
  }
  let idx = 0;
  for (const s of symbols) {
    if (result[s]) continue;
    while (used.size < SYMBOL_PALETTE.length && used.has(SYMBOL_PALETTE[idx % SYMBOL_PALETTE.length])) {
      idx++;
    }
    const color = SYMBOL_PALETTE[idx % SYMBOL_PALETTE.length];
    result[s] = color;
    used.add(color);
    idx++;
  }
  return result;
}
