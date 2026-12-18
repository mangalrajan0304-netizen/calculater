interface KeyboardLegendProps {
  activeShortcutGroup: string | null;
  isScientific: boolean;
}

const BASE_SHORTCUTS = [
  { id: 'digits', keys: '0–9, .', label: 'Digits' },
  { id: 'ops', keys: '+ − * /', label: 'Operators' },
  { id: 'equals', keys: 'Enter / =', label: 'Evaluate' },
  { id: 'backspace', keys: 'Bksp', label: 'Delete' },
  { id: 'clear', keys: 'Esc / C', label: 'Clear' },
  { id: 'percent', keys: '% / N', label: '% & sign' },
];

const SCI_SHORTCUTS = [
  { id: 'parens', keys: '( )', label: 'Parens' },
  { id: 'sci', keys: '^  !  P', label: 'Pow, !, π' },
];

export function KeyboardLegend({
  activeShortcutGroup,
  isScientific,
}: KeyboardLegendProps) {
  const items = isScientific
    ? [...BASE_SHORTCUTS, ...SCI_SHORTCUTS]
    : BASE_SHORTCUTS;

  return (
    <section
      aria-label="Keyboard shortcuts"
      className="rounded-2xl bg-white dark:bg-[#11151D] border border-slate-200 dark:border-slate-800/90 px-5 py-4"
    >
      <div className="flex items-center justify-between gap-4 mb-3">
        <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
          Keyboard Shortcuts
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Type anywhere to calculate
        </span>
      </div>

      <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
        {items.map((item) => {
          const isActive = activeShortcutGroup === item.id;
          return (
            <div
              key={item.id}
              className={`flex items-center justify-between gap-2 py-1.5 px-2.5 rounded-lg border transition-colors duration-100 ${
                isActive
                  ? 'bg-blue-50 dark:bg-blue-500/15 border-blue-400/60 text-blue-700 dark:text-blue-300'
                  : 'bg-slate-50/80 dark:bg-[#0B0E14] border-slate-200/80 dark:border-slate-800/80 text-slate-600 dark:text-slate-400'
              }`}
            >
              <dt className="truncate">{item.label}</dt>
              <dd
                className={`font-mono font-medium whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-blue-700 dark:text-blue-300'
                    : 'text-slate-900 dark:text-slate-200'
                }`}
              >
                {item.keys}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
