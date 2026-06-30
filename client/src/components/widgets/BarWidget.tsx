import { useMemo } from 'react';
import { observer } from 'mobx-react-lite';
import { Bar } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import '../../lib/chartSetup';
import type { WidgetStore } from '../../stores/WidgetStore';
import { authStore } from '../../stores';
import { chartTheme } from '../../lib/theme';
import { symbolRows } from '../../lib/widgetData';
import { assignColors, widgetColors } from '../../lib/symbolColors';
import { useThrottled } from '../../lib/useThrottled';

const REDRAW_MS = 400;

/** Compares % change across symbols — each bar coloured by its symbol. */
export const BarWidget = observer(({ widget }: { widget: WidgetStore }) => {
  const t = chartTheme(authStore.theme);
  const options = useMemo<ChartOptions<'bar'>>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: t.text }, grid: { display: false } },
        y: { ticks: { color: t.text }, grid: { color: t.grid } },
      },
    }),
    [t.text, t.grid],
  );

  const rows = symbolRows(widget.symbols, widget.prices, widget.histories);
  const colors = assignColors(widget.symbols, widgetColors(widget.config));
  const data = {
    labels: rows.map((r) => r.symbol),
    datasets: [
      {
        label: 'Change %',
        data: rows.map((r) => r.changePct),
        backgroundColor: rows.map((r) => colors[r.symbol]),
      },
    ],
  };
  return (
    <div className="h-full w-full p-2">
      <Bar data={useThrottled(data, REDRAW_MS)} options={options} />
    </div>
  );
});
