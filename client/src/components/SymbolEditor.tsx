import { useState } from 'react';
import type { SymbolMeta } from 'shared';
import { assignColors, widgetColors } from '../lib/symbolColors';

interface Props {
  symbols: string[];
  config: Record<string, unknown>;
  allSymbols: SymbolMeta[];
  onSave: (symbols: string[], colors: Record<string, string>) => void;
  onClose: () => void;
}

/** Per-widget symbol editor: toggle pool symbols and pick a colour for each. */
export function SymbolEditor({ symbols, config, allSymbols, onSave, onClose }: Props) {
  const [selected, setSelected] = useState<string[]>(symbols);
  const [colors, setColors] = useState<Record<string, string>>(() =>
    assignColors(symbols, widgetColors(config)),
  );

  function toggle(sym: string) {
    setSelected((cur) => {
      const next = cur.includes(sym) ? cur.filter((s) => s !== sym) : [...cur, sym];
      setColors((c) => assignColors(next, c));
      return next;
    });
  }

  const canSave = selected.length > 0;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-lg border border-line bg-panel p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="mb-1 text-lg font-semibold text-ink">Edit symbols</h3>
        <p className="mb-3 text-xs text-faint">
          Toggle symbols and pick a colour for each. A candle widget shows candlesticks for one
          symbol, normalized %-lines for several.
        </p>

        <div className="mb-4 max-h-72 space-y-1 overflow-auto">
          {allSymbols.map((s) => {
            const on = selected.includes(s.symbol);
            return (
              <div key={s.symbol} className="flex items-center justify-between gap-2">
                <button
                  onClick={() => toggle(s.symbol)}
                  className={`flex flex-1 items-center gap-2 rounded px-2 py-1.5 text-left text-sm ${
                    on ? 'bg-elevated text-ink' : 'text-subtle hover:bg-elevated/60'
                  }`}
                >
                  <span
                    className={`grid h-4 w-4 place-items-center rounded border text-[10px] ${
                      on ? 'border-accent bg-accent text-white' : 'border-line'
                    }`}
                  >
                    {on ? '✓' : ''}
                  </span>
                  <span className="font-mono">{s.symbol}</span>
                  <span className="truncate text-xs text-faint">{s.name}</span>
                </button>
                {on && (
                  <input
                    type="color"
                    aria-label={`Colour for ${s.symbol}`}
                    value={colors[s.symbol] ?? '#448AFF'}
                    onChange={(e) => setColors((c) => ({ ...c, [s.symbol]: e.target.value }))}
                    className="h-7 w-9 shrink-0 cursor-pointer rounded border border-line bg-transparent"
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="rounded px-4 py-2 text-sm text-subtle hover:bg-elevated">
            Cancel
          </button>
          <button
            onClick={() => onSave(selected, assignColors(selected, colors))}
            disabled={!canSave}
            className="rounded bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-40"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
