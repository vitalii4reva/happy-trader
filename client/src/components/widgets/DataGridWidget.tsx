import { observer } from 'mobx-react-lite';
import type { WidgetStore } from '../../stores/WidgetStore';
import { symbolRows, formatPrice } from '../../lib/widgetData';
import { assignColors, widgetColors } from '../../lib/symbolColors';

/** Watchlist table: one row per symbol with a colour dot, live price + % change. */
export const DataGridWidget = observer(({ widget }: { widget: WidgetStore }) => {
  const rows = symbolRows(widget.symbols, widget.prices, widget.histories);
  const colors = assignColors(widget.symbols, widgetColors(widget.config));
  return (
    <div className="h-full overflow-auto p-2">
      <table className="w-full font-mono text-sm tabular-nums">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wide text-faint">
            <th className="px-2 py-1 font-medium">Symbol</th>
            <th className="px-2 py-1 text-right font-medium">Price</th>
            <th className="px-2 py-1 text-right font-medium">Change</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const up = r.changePct >= 0;
            return (
              <tr key={r.symbol} className="border-t border-line">
                <td className="px-2 py-1 text-subtle">
                  <span
                    className="mr-2 inline-block h-2 w-2 rounded-full align-middle"
                    style={{ backgroundColor: colors[r.symbol] }}
                  />
                  {r.symbol}
                </td>
                <td className="px-2 py-1 text-right text-ink">{formatPrice(r.price)}</td>
                {/* arrow + color, not color alone — colour-blind safe */}
                <td className={`px-2 py-1 text-right ${up ? 'text-up' : 'text-down'}`}>
                  {r.price == null ? '—' : `${up ? '▲' : '▼'} ${Math.abs(r.changePct).toFixed(2)}%`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
});
