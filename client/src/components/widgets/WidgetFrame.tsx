import { lazy, Suspense } from 'react';
import { observer } from 'mobx-react-lite';
import type { WidgetStore } from '../../stores/WidgetStore';
import { DataGridWidget } from './DataGridWidget';
import { TextWidget } from './TextWidget';

// Chart widgets pull in heavy Canvas libs (lightweight-charts / chart.js) — split
// them into on-demand chunks so the login + shell + grid load fast.
const CandleWidget = lazy(() => import('./CandleWidget').then((m) => ({ default: m.CandleWidget })));
const BarWidget = lazy(() => import('./BarWidget').then((m) => ({ default: m.BarWidget })));
const PieWidget = lazy(() => import('./PieWidget').then((m) => ({ default: m.PieWidget })));

const ChartFallback = () => (
  <div className="grid h-full place-items-center text-sm text-faint">Loading chart…</div>
);

interface Props {
  widget: WidgetStore;
  onRetry: () => void;
  onSaveText: (content: string) => void;
}

/** Per-widget shell: handles loading/error/retry, then dispatches to the widget body. */
export const WidgetFrame = observer(({ widget, onRetry, onSaveText }: Props) => {
  if (widget.loading) {
    return <div className="grid h-full place-items-center text-sm text-faint">Loading…</div>;
  }
  if (widget.error) {
    return (
      <div className="grid h-full place-items-center gap-2 p-3 text-center">
        <p className="text-sm text-red-500">{widget.error}</p>
        <button
          onClick={onRetry}
          className="rounded bg-elevated px-3 py-1 text-sm text-subtle hover:bg-hover"
        >
          Retry
        </button>
      </div>
    );
  }

  switch (widget.type) {
    case 'candle':
      return (
        <Suspense fallback={<ChartFallback />}>
          <CandleWidget widget={widget} />
        </Suspense>
      );
    case 'bar':
      return (
        <Suspense fallback={<ChartFallback />}>
          <BarWidget widget={widget} />
        </Suspense>
      );
    case 'pie':
      return (
        <Suspense fallback={<ChartFallback />}>
          <PieWidget widget={widget} />
        </Suspense>
      );
    case 'datagrid':
      return <DataGridWidget widget={widget} />;
    case 'text':
      return <TextWidget widget={widget} onSave={onSaveText} />;
    default:
      return null;
  }
});
