import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpDown, Check, Copy } from 'lucide-react';
import { formatDisplayNumber } from '../utils/calculatorEngine';
import {
  convertUnitValue,
  UNIT_CATEGORIES,
  UnitCategoryId,
} from '../utils/unitConverter';

interface UnitConverterPanelProps {
  currentCalcRawValue: string | null;
  onSendToCalculator: (rawValue: string) => void;
}

export function UnitConverterPanel({
  currentCalcRawValue,
  onSendToCalculator,
}: UnitConverterPanelProps) {
  const [categoryId, setCategoryId] = useState<UnitCategoryId>('length');
  const [fromUnit, setFromUnit] = useState<string>('m');
  const [toUnit, setToUnit] = useState<string>('ft');
  const [inputValue, setInputValue] = useState<string>('1');
  const [copied, setCopied] = useState(false);

  const category = useMemo(
    () =>
      UNIT_CATEGORIES.find((c) => c.id === categoryId) ?? UNIT_CATEGORIES[0],
    [categoryId]
  );

  const handleCategoryChange = (nextId: UnitCategoryId) => {
    const nextCat = UNIT_CATEGORIES.find((c) => c.id === nextId);
    if (!nextCat) return;
    setCategoryId(nextId);
    setFromUnit(nextCat.defaultFrom);
    setToUnit(nextCat.defaultTo);
  };

  const handleSwap = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  };

  const handleInputChange = (val: string) => {
    if (/^-?\d*\.?\d*$/.test(val)) {
      setInputValue(val);
    }
  };

  const parsedInput = useMemo(() => {
    if (inputValue === '' || inputValue === '-' || inputValue === '.') {
      return 0;
    }
    const n = Number(inputValue);
    return Number.isFinite(n) ? n : 0;
  }, [inputValue]);

  const convertedRaw = useMemo(
    () => convertUnitValue(categoryId, fromUnit, toUnit, parsedInput),
    [categoryId, fromUnit, toUnit, parsedInput]
  );

  const unitRateRaw = useMemo(
    () => convertUnitValue(categoryId, fromUnit, toUnit, 1),
    [categoryId, fromUnit, toUnit]
  );

  const fromMeta = category.units.find((u) => u.id === fromUnit);
  const toMeta = category.units.find((u) => u.id === toUnit);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(convertedRaw);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handlePullFromCalc = () => {
    if (currentCalcRawValue && !currentCalcRawValue.includes('e')) {
      setInputValue(currentCalcRawValue);
    }
  };

  return (
    <div className="p-5 sm:p-6 space-y-5 bg-white dark:bg-[#11151D]">
      {/* Category tabs */}
      <div
        role="tablist"
        aria-label="Unit conversion category"
        className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-slate-800/80"
      >
        {UNIT_CATEGORIES.map((cat) => {
          const active = cat.id === categoryId;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleCategoryChange(cat.id)}
              className={`h-9 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                active
                  ? 'bg-white dark:bg-[#1B222E] text-blue-600 dark:text-blue-400 border border-slate-200/80 dark:border-slate-700/70'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Conversion grid */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0E14] divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
        {/* Source Input */}
        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <label
              htmlFor="converter-from-input"
              className="text-xs font-medium text-slate-500 dark:text-slate-400"
            >
              Input value
            </label>
            {currentCalcRawValue &&
              currentCalcRawValue !== '0' &&
              !currentCalcRawValue.includes('e') && (
                <button
                  type="button"
                  onClick={handlePullFromCalc}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Use calculator ({formatDisplayNumber(currentCalcRawValue)})
                </button>
              )}
          </div>

          <div className="flex items-center gap-3">
            <input
              id="converter-from-input"
              type="text"
              inputMode="decimal"
              value={inputValue}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder="0"
              className="w-full min-w-0 bg-transparent font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50 focus:outline-none"
            />
            <select
              aria-label="From unit"
              value={fromUnit}
              onChange={(e) => setFromUnit(e.target.value)}
              className="h-11 px-3 rounded-xl bg-white dark:bg-[#161B24] border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-slate-100 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              {category.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.symbol} · {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Swap & Ratio strip */}
        <div className="px-4 sm:px-5 py-2.5 bg-white dark:bg-[#11151D] flex items-center justify-between gap-3">
          <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400 truncate">
            1 {fromMeta?.symbol} = {formatDisplayNumber(unitRateRaw)}{' '}
            {toMeta?.symbol}
          </span>

          <button
            type="button"
            onClick={handleSwap}
            className="studio-key inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-slate-100 hover:bg-slate-200/80 dark:bg-[#19202B] dark:hover:bg-[#222B3A] text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
          >
            <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Swap</span>
          </button>
        </div>

        {/* Target Output */}
        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Converted result
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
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
          </div>

          <div className="flex items-center gap-3">
            <div
              className="w-full min-w-0 overflow-x-auto tape-scroll font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap"
              aria-live="polite"
            >
              {formatDisplayNumber(convertedRaw)}
            </div>

            <select
              aria-label="To unit"
              value={toUnit}
              onChange={(e) => setToUnit(e.target.value)}
              className="h-11 px-3 rounded-xl bg-white dark:bg-[#161B24] border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-slate-100 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              {category.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.symbol} · {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Send back to calculator action */}
      <button
        type="button"
        onClick={() => onSendToCalculator(convertedRaw)}
        className="studio-key w-full h-12 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <ArrowDownLeft className="w-4 h-4" aria-hidden="true" />
        <span>Send result to calculator</span>
      </button>
    </div>
  );
}
