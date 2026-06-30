import { useState } from 'react';
import { WIDGET_TYPES, type SymbolMeta, type WidgetType } from 'shared';

const TYPE_LABELS: Record<WidgetType, string> = {
  candle: 'Candlestick',
  bar: 'Bar',
  pie: 'Pie',
  datagrid: 'Data grid',
  text: 'Trade notes',
};

/** Modal to pick a widget type + its symbols. `text` needs no symbols. */
export function AddWidget({
  symbols,
  onAdd,
  onClose,
}: {
  symbols: SymbolMeta[];
  onAdd: (type: WidgetType, symbols: string[]) => void;
  onClose: () => void;
}) {
  const [type, setType] = useState<WidgetType>('candle');
  const [selected, setSelected] = useState<string[]>([]);
  const needsSymbols = type !== 'text';
  const canAdd = !needsSymbols || selected.length > 0;

  function toggle(sym: string) {
    setSelected((cur) => (cur.includes(sym) ? cur.filter((s) => s !== sym) : [...cur, sym]));
  }

  const chip = (on: boolean) =>
    on
      ? 'border-accent bg-accent/15 text-ink'
      : 'border-line text-subtle hover:bg-elevated';

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-lg border border-line bg-panel p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="mb-4 text-lg font-semibold text-ink">Add widget</h3>

        <p className="mb-1 text-xs uppercase tracking-wide text-faint">Type</p>
        <div className="mb-4 grid grid-cols-3 gap-2">
          {WIDGET_TYPES.map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`rounded border px-2 py-2 text-sm ${chip(type === t)}`}
            >
              {TYPE_LABELS[t]}
            </button>
          ))}
        </div>

        {needsSymbols && (
          <>
            <p className="mb-1 text-xs uppercase tracking-wide text-faint">Symbols</p>
            <div className="mb-4 flex flex-wrap gap-2">
              {symbols.map((s) => (
                <button
                  key={s.symbol}
                  onClick={() => toggle(s.symbol)}
                  title={s.name}
                  className={`rounded-full border px-3 py-1 font-mono text-xs ${chip(selected.includes(s.symbol))}`}
                >
                  {s.symbol}
                </button>
              ))}
            </div>
          </>
        )}

        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded px-4 py-2 text-sm text-subtle hover:bg-elevated"
          >
            Cancel
          </button>
          <button
            onClick={() => onAdd(type, needsSymbols ? selected : [])}
            disabled={!canAdd}
            className="rounded bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-40"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
