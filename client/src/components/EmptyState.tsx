interface Props {
  onAdd: () => void;
  onDemo: () => void;
  onBigDemo: () => void;
}

/** Shown when the dashboard has no widgets — CTA plus one-click demo layouts. */
export function EmptyState({ onAdd, onDemo, onBigDemo }: Props) {
  return (
    <div className="grid h-full place-items-center p-8 text-center">
      <div className="max-w-md space-y-4">
        <h2 className="text-xl font-semibold text-ink">Your dashboard is empty</h2>
        <p className="text-muted">
          Add a widget to start tracking the market, or load a ready-made demo layout.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={onAdd}
            className="rounded bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
          >
            + Add widget
          </button>
          <button
            onClick={onDemo}
            className="rounded border border-line px-4 py-2 text-sm text-subtle hover:bg-elevated"
          >
            Load demo layout
          </button>
          <button
            onClick={onBigDemo}
            className="rounded border border-line px-4 py-2 text-sm text-subtle hover:bg-elevated"
          >
            Load 20-widget demo
          </button>
        </div>
      </div>
    </div>
  );
}
