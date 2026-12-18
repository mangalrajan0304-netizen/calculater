import { useMemo } from 'react';
import {
  CornerDownLeft,
  Download,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  CalcToken,
  formatDisplayNumber,
  HistoryEntry,
  normalizeNumber,
} from '../utils/calculatorEngine';

interface HistoryTapeProps {
  entries: HistoryEntry[];
  onSelectResult: (rawResult: string) => void;
  onEditExpression: (tokens: CalcToken[]) => void;
  onRemoveEntry: (id: string) => void;
  onClearHistory: () => void;
}

function formatTime(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

export function HistoryTape({
  entries,
  onSelectResult,
  onEditExpression,
  onRemoveEntry,
  onClearHistory,
}: HistoryTapeProps) {
  const grandTotal = useMemo(() => {
    if (entries.length < 2) return null;
    let sum = 0;
    for (const entry of entries) {
      const n = Number(entry.rawResult);
      if (!Number.isFinite(n)) return null;
      sum += n;
    }
    if (!Number.isFinite(sum)) return null;
    const raw = normalizeNumber(sum);
    return { raw, formatted: formatDisplayNumber(raw) };
  }, [entries]);

  const handleExportTape = () => {
    if (entries.length === 0) return;
    const lines = [
      'Calcule — Calculation Tape',
      '--------------------------',
      ...[...entries]
        .reverse()
        .map((e) => `${e.expression} = ${e.result}`),
    ];
    if (grandTotal) {
      lines.push('--------------------------');
      lines.push(`Grand Total: ${grandTotal.formatted}`);
    }
    const blob = new Blob([lines.join('\n') + '\n'], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'calcule-tape.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Calculation history"
      className="h-full rounded-2xl bg-white dark:bg-[#11151D] border border-slate-200 dark:border-slate-800/90 flex flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800/90">
        <div className="flex items-baseline gap-2 min-w-0">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
            Calculation Tape
          </h2>
          {entries.length > 0 && (
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
              · {entries.length}
            </span>
          )}
        </div>

        {entries.length > 0 && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleExportTape}
              title="Download calculation tape as text"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap py-1 px-2 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export</span>
            </button>

            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors cursor-pointer whitespace-nowrap py-1 px-2 -mr-2 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Ledger is empty
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 max-w-[28ch] leading-relaxed">
            Evaluate an expression to record it here. Click any line to insert
            its result or reload the formula.
          </p>
        </div>
      ) : (
        <>
          <ul className="flex-1 divide-y divide-slate-100 dark:divide-slate-800/70 max-h-[440px] lg:max-h-[460px] overflow-y-auto tape-scroll">
            {entries.map((entry) => (
              <li
                key={entry.id}
                className="group flex items-stretch justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onSelectResult(entry.rawResult)}
                  title={`Use result ${entry.result}`}
                  className="flex-1 min-w-0 text-left px-5 py-3.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums truncate">
                      {entry.expression} =
                    </span>
                    <span className="shrink-0 tabular-nums opacity-75">
                      {formatTime(entry.timestamp)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="font-mono tabular-nums text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {entry.result}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity shrink-0">
                      <CornerDownLeft className="w-3 h-3" aria-hidden="true" />
                      <span>Use</span>
                    </span>
                  </div>
                </button>

                <div className="flex items-center gap-0.5 pr-2.5">
                  {Array.isArray(entry.tokens) && entry.tokens.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onEditExpression(entry.tokens)}
                      title="Edit full expression"
                      aria-label={`Edit expression ${entry.expression}`}
                      className="p-2 text-slate-400 hover:text-slate-900 dark:text-slate-500 dark:hover:text-slate-100 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-blue-600"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemoveEntry(entry.id)}
                    aria-label={`Remove ${entry.expression} = ${entry.result}`}
                    className="p-2 text-slate-400 hover:text-rose-600 dark:text-slate-500 dark:hover:text-rose-400 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-blue-600"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {grandTotal && (
            <button
              type="button"
              onClick={() => onSelectResult(grandTotal.raw)}
              title="Click to insert Grand Total into calculator"
              className="w-full flex items-center justify-between gap-3 px-5 py-3.5 bg-slate-50 hover:bg-blue-50/70 dark:bg-[#0B0E14] dark:hover:bg-blue-500/10 border-t border-slate-200 dark:border-slate-800/90 transition-colors cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600"
            >
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
                Grand Total (GT)
              </span>
              <span className="font-mono tabular-nums text-sm font-semibold text-blue-600 dark:text-blue-400 truncate">
                {grandTotal.formatted}
              </span>
            </button>
          )}
        </>
      )}
    </section>
  );
}
