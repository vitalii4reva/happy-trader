import { useMemo } from 'react';
import { observer } from 'mobx-react-lite';
import { Pie } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import '../../lib/chartSetup';
import type { WidgetStore } from '../../stores/WidgetStore';
import { authStore } from '../../stores';
import { chartTheme } from '../../lib/theme';
import { symbolRows, pieWeights } from '../../lib/widgetData';
import { assignColors, widgetColors } from '../../lib/symbolColors';
import { useThrottled } from '../../lib/useThrottled';

const REDRAW_MS = 400;

/** Watchlist portfolio shares by current price — slices coloured by symbol. */
export const PieWidget = observer(({ widget }: { widget: WidgetStore }) => {
  const t = chartTheme(authStore.theme);
  const options = useMemo<ChartOptions<'pie'>>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'right', labels: { color: t.text } } },
    }),
    [t.text],
  );

  const rows = symbolRows(widget.symbols, widget.prices, widget.histories);
  const weights = pieWeights(rows);
  const colors = assignColors(widget.symbols, widgetColors(widget.config));
  const data = {
    labels: weights.map((w) => w.symbol),
    datasets: [
      {
        data: weights.map((w) => w.pct),
        backgroundColor: weights.map((w) => colors[w.symbol]),
        borderColor: t.bg,
        borderWidth: 1,
      },
    ],
  };
  return (
    <div className="h-full w-full p-2">
      <Pie data={useThrottled(data, REDRAW_MS)} options={options} />
    </div>
  );
});
