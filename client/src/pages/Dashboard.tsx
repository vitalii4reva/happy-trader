import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Mosaic, MosaicWindow } from 'react-mosaic-component';
import 'react-mosaic-component/react-mosaic-component.css';
import type { WidgetType } from 'shared';
import { useDashboard } from '../stores/context';
import type { WidgetStore } from '../stores/WidgetStore';
import { WidgetFrame } from '../components/widgets/WidgetFrame';
import { EmptyState } from '../components/EmptyState';
import { AddWidget } from '../components/AddWidget';
import { SymbolEditor } from '../components/SymbolEditor';
import { ProfileMenu } from '../components/ProfileMenu';
import { HeaderClock } from '../components/HeaderClock';

function titleFor(w: WidgetStore): string {
  const subject = w.type === 'text' ? 'notes' : w.symbols.join(', ') || '—';
  return `${w.type.toUpperCase()} · ${subject}`;
}

export const Dashboard = observer(() => {
  const dash = useDashboard();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  async function handleAdd(type: WidgetType, symbols: string[]) {
    setAdding(false);
    await dash.addWidget(type, symbols);
  }

  return (
    <div className="flex h-screen flex-col bg-surface text-ink">
      <header className="flex items-center justify-between border-b border-line px-4 py-2">
        <div className="flex items-center gap-3">
          <span className="font-semibold tracking-tight">Happy Trader</span>
          <span className="flex items-center gap-1 text-xs text-faint">
            <span
              className={`h-2 w-2 rounded-full ${dash.root.connected ? 'bg-green-500' : 'bg-faint'}`}
            />
            {dash.root.connected ? 'Live' : 'Offline'}
          </span>
        </div>
        <HeaderClock />
        <div className="flex items-center gap-3">
          <button
            onClick={() => setAdding(true)}
            className="rounded bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent-hover"
          >
            + Add widget
          </button>
          <ProfileMenu />
        </div>
      </header>

      <main className="relative flex-1">
        {dash.status === 'loading' && (
          <div className="grid h-full place-items-center text-muted">Loading dashboard…</div>
        )}
        {dash.status === 'error' && (
          <div className="grid h-full place-items-center text-red-500">Failed to load dashboard.</div>
        )}
        {dash.status === 'ready' && dash.layout == null && (
          <EmptyState
            onAdd={() => setAdding(true)}
            onDemo={() => void dash.loadDemoLayout()}
            onBigDemo={() => void dash.loadBigDemo()}
          />
        )}
        {dash.status === 'ready' && dash.layout != null && (
          <Mosaic<string>
            className="ht-mosaic"
            value={dash.layout}
            onChange={(tree) => dash.setLayout(tree)}
            renderTile={(id, path) => {
              const widget = dash.root.widgets.get(id);
              const title = widget ? titleFor(widget) : id;
              return (
                <MosaicWindow<string>
                  path={path}
                  title={title}
                  renderToolbar={() => (
                    <div className="flex w-full items-center justify-between px-2">
                      <span className="truncate text-xs font-medium text-subtle">{title}</span>
                      <div className="ml-2 flex items-center gap-1">
                        {widget && widget.type !== 'text' && (
                          <button
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingId(id);
                            }}
                            aria-label="Edit symbols"
                            title="Edit symbols"
                            className="rounded px-1.5 text-muted hover:bg-hover hover:text-ink"
                          >
                            ✎
                          </button>
                        )}
                        <button
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            void dash.removeWidget(id);
                          }}
                          aria-label="Remove widget"
                          title="Remove widget"
                          className="rounded px-1.5 text-muted hover:bg-hover hover:text-ink"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  )}
                >
                  {widget ? (
                    <WidgetFrame
                      widget={widget}
                      onRetry={() => void dash.retryWidget(id)}
                      onSaveText={(content) => void dash.updateWidgetConfig(id, { content })}
                    />
                  ) : (
                    <div />
                  )}
                </MosaicWindow>
              );
            }}
          />
        )}
      </main>

      {adding && (
        <AddWidget symbols={dash.symbols} onAdd={handleAdd} onClose={() => setAdding(false)} />
      )}

      {editingId &&
        (() => {
          const w = dash.root.widgets.get(editingId);
          if (!w) return null;
          return (
            <SymbolEditor
              symbols={w.symbols}
              config={w.config}
              allSymbols={dash.symbols}
              onSave={(symbols, colors) => {
                setEditingId(null);
                void dash.updateWidgetSymbols(editingId, symbols, colors);
              }}
              onClose={() => setEditingId(null)}
            />
          );
        })()}
    </div>
  );
});
