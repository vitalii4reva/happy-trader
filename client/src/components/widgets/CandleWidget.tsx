import { useEffect, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import { autorun } from 'mobx';
import {
  createChart,
  CandlestickSeries,
  LineSeries,
  ColorType,
  type IChartApi,
  type ISeriesApi,
  type CandlestickData,
  type UTCTimestamp,
} from 'lightweight-charts';
import type { WidgetStore } from '../../stores/WidgetStore';
import { authStore } from '../../stores';
import { chartTheme } from '../../lib/theme';
import { toCandlestickData, toNormalizedLine } from '../../lib/widgetData';
import { assignColors, widgetColors } from '../../lib/symbolColors';

function chartOptions(t: ReturnType<typeof chartTheme>) {
  return {
    autoSize: true,
    layout: { background: { type: ColorType.Solid, color: t.bg }, textColor: t.text },
    grid: { vertLines: { color: t.grid }, horzLines: { color: t.grid } },
    timeScale: { borderColor: t.border },
    rightPriceScale: { borderColor: t.border },
  };
}

const CANDLE_COLORS = {
  upColor: '#00E676',
  downColor: '#FF1744',
  wickUpColor: '#00E676',
  wickDownColor: '#FF1744',
  borderVisible: false,
};

const PCT_FORMAT = {
  type: 'custom' as const,
  formatter: (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`,
};

type Entry =
  | { kind: 'candle'; series: ISeriesApi<'Candlestick'>; last: CandlestickData | null }
  | { kind: 'line'; series: ISeriesApi<'Line'>; base: number; time: UTCTimestamp };

/**
 * One symbol → candlestick (absolute price). Two or more → a normalized %-change
 * line per symbol in its colour, so different price scales compare on one axis.
 * Live ticks fold into the last candle / update the last line point incrementally.
 */
export const CandleWidget = observer(({ widget }: { widget: WidgetStore }) => {
  const elRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const entriesRef = useRef<Map<string, Entry>>(new Map());

  const symbols = widget.symbols;
  const multi = symbols.length > 1;
  const colors = assignColors(symbols, widgetColors(widget.config));
  const theme = authStore.theme;

  // Create the chart once.
  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    const chart = createChart(el, chartOptions(chartTheme(theme)));
    chartRef.current = chart;
    return () => {
      chart.remove();
      chartRef.current = null;
      entriesRef.current.clear();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Re-theme the chart when the app theme changes.
  useEffect(() => {
    chartRef.current?.applyOptions(chartOptions(chartTheme(theme)));
  }, [theme]);

  // Rebuild series when the symbol set, mode, colours, or history availability changes.
  const rebuildKey = [
    symbols.join(','),
    symbols.map((s) => colors[s]).join(','),
    symbols.map((s) => widget.histories.get(s)?.length ?? 0).join(','),
  ].join('|');
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    for (const e of entriesRef.current.values()) chart.removeSeries(e.series);
    entriesRef.current.clear();

    if (!multi) {
      const sym = symbols[0] ?? '';
      const series = chart.addSeries(CandlestickSeries, CANDLE_COLORS);
      const candles = widget.histories.get(sym);
      let last: CandlestickData | null = null;
      if (candles?.length) {
        const data = toCandlestickData(candles);
        series.setData(data);
        last = { ...data[data.length - 1] };
      }
      entriesRef.current.set(sym, { kind: 'candle', series, last });
    } else {
      for (const sym of symbols) {
        const series = chart.addSeries(LineSeries, {
          color: colors[sym],
          lineWidth: 2,
          priceFormat: PCT_FORMAT,
        });
        const candles = widget.histories.get(sym);
        let base = 0;
        let time = 0 as UTCTimestamp;
        if (candles?.length) {
          base = candles[0].c;
          const data = toNormalizedLine(candles);
          series.setData(data);
          time = data[data.length - 1].time;
        }
        entriesRef.current.set(sym, { kind: 'line', series, base, time });
      }
    }
    chart.timeScale().fitContent();
  }, [rebuildKey, multi]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live ticks → update each series' last point.
  useEffect(() => {
    return autorun(() => {
      for (const [sym, entry] of entriesRef.current) {
        const price = widget.prices.get(sym);
        if (price == null) continue;
        if (entry.kind === 'candle') {
          if (!entry.last) continue;
          const updated: CandlestickData = {
            ...entry.last,
            high: Math.max(entry.last.high, price),
            low: Math.min(entry.last.low, price),
            close: price,
          };
          entry.last = updated;
          entry.series.update(updated);
        } else if (entry.base) {
          entry.series.update({ time: entry.time, value: (price / entry.base - 1) * 100 });
        }
      }
    });
  }, [widget]);

  return <div ref={elRef} className="h-full w-full" />;
});
