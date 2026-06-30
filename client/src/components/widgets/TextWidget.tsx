import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import type { WidgetStore } from '../../stores/WidgetStore';

/** Editable trade-notes widget. Edit → Save persists via `onSave` (PATCH upstream). */
export const TextWidget = observer(
  ({ widget, onSave }: { widget: WidgetStore; onSave: (content: string) => void }) => {
    const content = String(widget.config.content ?? '');
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(content);

    function startEdit() {
      setDraft(content);
      setEditing(true);
    }
    function save() {
      onSave(draft);
      setEditing(false);
    }

    if (editing) {
      return (
        <div className="flex h-full flex-col gap-2 p-2">
          <textarea
            aria-label="Notes"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="flex-1 resize-none rounded bg-elevated p-2 text-sm text-ink outline-none focus:ring-1 focus:ring-accent"
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setEditing(false)}
              className="rounded px-3 py-1 text-sm text-subtle hover:bg-elevated"
            >
              Cancel
            </button>
            <button
              onClick={save}
              className="rounded bg-accent px-3 py-1 text-sm text-white hover:bg-accent-hover"
            >
              Save
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="group relative h-full overflow-auto p-3">
        <button
          onClick={startEdit}
          className="absolute right-2 top-2 rounded bg-elevated px-2 py-0.5 text-xs text-subtle opacity-0 transition group-hover:opacity-100 hover:bg-hover"
        >
          Edit
        </button>
        <div className="whitespace-pre-wrap text-sm text-subtle">
          {content || <span className="text-faint">No notes yet — click Edit.</span>}
        </div>
      </div>
    );
  },
);
