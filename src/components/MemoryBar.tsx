export type MemoryActionKind = 'mc' | 'mr' | 'm+' | 'm-' | 'ms';

interface MemoryBarProps {
  hasMemory: boolean;
  onMemoryAction: (action: MemoryActionKind) => void;
}

const MEMORY_KEYS: {
  id: MemoryActionKind;
  label: string;
  title: string;
  requiresMemory?: boolean;
}[] = [
  { id: 'mc', label: 'MC', title: 'Clear memory', requiresMemory: true },
  { id: 'mr', label: 'MR', title: 'Recall memory', requiresMemory: true },
  { id: 'm+', label: 'M+', title: 'Add current value to memory' },
  { id: 'm-', label: 'M−', title: 'Subtract current value from memory' },
  { id: 'ms', label: 'MS', title: 'Store current value in memory' },
];

export function MemoryBar({ hasMemory, onMemoryAction }: MemoryBarProps) {
  return (
    <div
      role="group"
      aria-label="Memory registers"
      className="grid grid-cols-5 divide-x divide-slate-200 dark:divide-slate-800/90 border-b border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#11151D]"
    >
      {MEMORY_KEYS.map((item) => {
        const disabled = Boolean(item.requiresMemory && !hasMemory);
        return (
          <button
            key={item.id}
            type="button"
            disabled={disabled}
            title={item.title}
            aria-label={item.title}
            onClick={() => onMemoryAction(item.id)}
            className={`studio-key h-10 font-mono text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600 ${
              disabled
                ? 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:text-blue-400 dark:hover:bg-slate-800/50 cursor-pointer'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
