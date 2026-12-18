import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Copy } from 'lucide-react';
import {
  AngleUnit,
  CalculatorState,
  EvalOutcome,
  formatDisplayNumber,
  formatTokensExpression,
  getUnclosedParenCount,
  normalizeNumber,
} from '../utils/calculatorEngine';

interface CalculatorDisplayProps {
  state: CalculatorState;
  livePreview: EvalOutcome | null;
  memoryValue: number | null;
  onRecallMemory: () => void;
  showAngleToggle: boolean;
  angleUnit: AngleUnit;
  onToggleAngleUnit: () => void;
}

export function CalculatorDisplay({
  state,
  livePreview,
  memoryValue,
  onRecallMemory,
  showAngleToggle,
  angleUnit,
  onToggleAngleUnit,
}: CalculatorDisplayProps) {
  const [copied, setCopied] = useState(false);
  const mainScrollRef = useRef<HTMLDivElement>(null);
  const topScrollRef = useRef<HTMLDivElement>(null);

  const mainText = formatTokensExpression(state.tokens);
  const unclosedParens = state.error ? 0 : getUnclosedParenCount(state.tokens);

  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollLeft = mainScrollRef.current.scrollWidth;
    }
    if (topScrollRef.current) {
      topScrollRef.current.scrollLeft = topScrollRef.current.scrollWidth;
    }
  }, [mainText, state.lastExpression]);

  const getMainFontSize = (len: number) => {
    if (len <= 12) return 'text-4xl sm:text-5xl';
    if (len <= 18) return 'text-3xl sm:text-4xl';
    if (len <= 24) return 'text-2xl sm:text-3xl';
    return 'text-xl sm:text-2xl';
  };

  const handleCopy = async () => {
    if (state.error) return;
    const textToCopy =
      livePreview && livePreview.ok
        ? livePreview.raw
        : mainText
            .replace(/,/g, '')
            .replace(/−/g, '-')
            .replace(/×/g, '*')
            .replace(/÷/g, '/');
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  return (
    <div
      className="relative bg-slate-50/90 dark:bg-[#0B0E14] border-b border-slate-200 dark:border-slate-800/90 px-5 sm:px-7 pt-4 pb-5 select-text"
      role="region"
      aria-label="Calculator display"
    >
      {/* Top utility row: unboxed inline tools + previous expression */}
      <div className="flex items-center justify-between gap-4 min-h-[28px] mb-2">
        <div className="flex items-center gap-3 shrink-0 text-xs">
          <button
            type="button"
            onClick={handleCopy}
            disabled={Boolean(state.error)}
            aria-label={copied ? 'Copied to clipboard' : 'Copy current value'}
            className="inline-flex items-center gap-1.5 font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap py-1 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-700 dark:text-emerald-400">
                  Copied
                </span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>

          {showAngleToggle && (
            <>
              <span
                aria-hidden="true"
                className="text-slate-300 dark:text-slate-700 select-none"
              >
                ·
              </span>
              <button
                type="button"
                onClick={onToggleAngleUnit}
                title={`Angle unit: ${angleUnit === 'deg' ? 'Degrees' : 'Radians'}`}
                className="font-mono font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors cursor-pointer whitespace-nowrap py-1 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                {angleUnit === 'deg' ? 'DEG' : 'RAD'}
              </button>
            </>
          )}

          {memoryValue !== null && (
            <>
              <span
                aria-hidden="true"
                className="text-slate-300 dark:text-slate-700 select-none"
              >
                ·
              </span>
              <button
                type="button"
                onClick={onRecallMemory}
                title="Click to recall stored memory value"
                className="font-mono tabular-nums font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap max-w-[130px] truncate py-1 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                M = {formatDisplayNumber(normalizeNumber(memoryValue))}
              </button>
            </>
          )}
        </div>

        <div
          ref={topScrollRef}
          className="flex-1 overflow-x-auto tape-scroll text-right font-mono tabular-nums text-xs sm:text-sm text-slate-500 dark:text-slate-400 whitespace-nowrap"
          aria-live="off"
        >
          {state.lastExpression ? state.lastExpression : '\u00A0'}
        </div>
      </div>

      {/* Primary readout */}
      <div
        ref={mainScrollRef}
        className="w-full overflow-x-auto tape-scroll text-right min-h-[58px] sm:min-h-[68px] flex items-center justify-end"
        aria-live="polite"
        aria-atomic="true"
      >
        {state.error ? (
          <div className="inline-flex items-center gap-2 text-rose-600 dark:text-rose-400 font-medium text-lg sm:text-xl whitespace-nowrap">
            <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{state.error}</span>
          </div>
        ) : (
          <span
            className={`font-mono tabular-nums font-semibold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap transition-[font-size] duration-100 ${getMainFontSize(
              mainText.length + unclosedParens
            )}`}
          >
            {mainText}
            {unclosedParens > 0 && (
              <span
                aria-hidden="true"
                className="text-slate-400/70 dark:text-slate-600"
              >
                {')'.repeat(unclosedParens)}
              </span>
            )}
          </span>
        )}
      </div>

      {/* Real-time live evaluation footer */}
      <div className="mt-2 pt-2.5 border-t border-slate-200/80 dark:border-slate-800/80 min-h-[28px] flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
          {livePreview
            ? 'Live evaluation'
            : state.justEvaluated
              ? 'Evaluated result'
              : 'Ready for input'}
        </span>

        <div
          className="font-mono tabular-nums text-right truncate"
          aria-live="polite"
        >
          {livePreview ? (
            livePreview.ok ? (
              <span className="text-base sm:text-lg font-semibold text-blue-600 dark:text-blue-400">
                = {livePreview.formatted}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-rose-600 dark:text-rose-400">
                <AlertCircle
                  className="w-3.5 h-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{livePreview.error}</span>
              </span>
            )
          ) : (
            <span className="text-sm text-slate-400 dark:text-slate-600">
              —
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
