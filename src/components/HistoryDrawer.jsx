import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy, Trash2, X } from 'lucide-react';
import { formatCustomerQuote, formatDuration, formatTRY } from '../utils/pricing';

const HistoryDrawer = ({
  isOpen,
  history,
  onLoadQuote,
  onDeleteQuote,
  onClearHistory,
  onClose,
}) => {
  const dialogRef = useRef(null);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onPointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const handleCopyItem = async (entry) => {
    const text = formatCustomerQuote(entry.project, entry.quote, 'tr');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(entry.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <dialog
      ref={dialogRef}
      className="drawer-dialog"
      closedby="any"
      aria-labelledby="history-drawer-title"
      onClose={onClose}
    >
      <div className="drawer">
        <div className="drawer__header">
          <div>
            <h1 id="history-drawer-title" className="drawer__title">
              Saved Quotes
            </h1>
            <p className="drawer__subtitle">
              Stored locally in your browser for quick student follow-ups
            </p>
          </div>
          <button
            type="button"
            className="btn btn--icon"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close history"
            autoFocus
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer__body">
          {history.length === 0 ? (
            <div className="empty-history">
              <p className="empty-history__title">No saved quotes yet</p>
              <p className="empty-history__hint">
                Click &ldquo;Save Quote to History&rdquo; on any estimate to keep track of student jobs.
              </p>
            </div>
          ) : (
            <ul className="history-list">
              {history.map((entry) => {
                const dateLabel = new Date(entry.savedAt).toLocaleDateString('tr-TR', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <li key={entry.id} className="history-item">
                    <div className="history-item__top">
                      <div>
                        <p className="history-item__title">
                          {entry.project.projectName?.trim() || 'Untitled Print Job'}
                        </p>
                        <p className="history-item__meta">
                          {dateLabel} · {entry.quote.materialName}
                          {entry.quote.totalGrams > 0
                            ? ` · ${Math.round(entry.quote.totalGrams)}g`
                            : ''}
                          {entry.quote.totalPrintHours > 0
                            ? ` · ${formatDuration(entry.quote.totalPrintHours)}`
                            : ''}
                          {entry.quote.quantity > 1 ? ` · ×${entry.quote.quantity}` : ''}
                        </p>
                      </div>
                      <div className="history-item__price">
                        <strong>{formatTRY(entry.quote.suggestedPrice)}</strong>
                        <span>+{formatTRY(entry.quote.netProfit)} net</span>
                      </div>
                    </div>

                    <div className="history-item__actions">
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => {
                          onLoadQuote(entry.project);
                          dialogRef.current?.close();
                        }}
                      >
                        <ArrowUpRight size={14} aria-hidden="true" />
                        Load
                      </button>

                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => handleCopyItem(entry)}
                      >
                        {copiedId === entry.id ? (
                          <>
                            <Check size={14} aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy size={14} aria-hidden="true" />
                            Copy TR
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        className="btn btn--icon btn--sm btn--danger"
                        onClick={() => onDeleteQuote(entry.id)}
                        aria-label="Delete saved quote"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="drawer__footer">
          {history.length > 0 ? (
            <button
              type="button"
              className="btn btn--ghost btn--danger-text"
              onClick={onClearHistory}
            >
              <Trash2 size={14} aria-hidden="true" />
              Clear All
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => dialogRef.current?.close()}
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
};

export default HistoryDrawer;
