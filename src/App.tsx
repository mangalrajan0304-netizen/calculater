import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { Keyboard, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { CalculatorDisplay } from './components/CalculatorDisplay';
import {
  CALCULATOR_KEYS,
  CalculatorKeypad,
  getScientificKeys,
  KeyAction,
  KeyDefinition,
} from './components/CalculatorKeypad';
import { HistoryTape } from './components/HistoryTape';
import { KeyboardLegend } from './components/KeyboardLegend';
import { MemoryActionKind, MemoryBar } from './components/MemoryBar';
import { UnitConverterPanel } from './components/UnitConverterPanel';
import {
  AngleUnit,
  CalcToken,
  CalculatorState,
  clearAll,
  evaluateCurrent,
  getCurrentNumericValue,
  getLivePreview,
  HistoryEntry,
  INITIAL_CALCULATOR_STATE,
  inputBackspace,
  inputBasePower,
  inputConstant,
  inputDecimal,
  inputDigit,
  inputFactorial,
  inputFunction,
  inputOperator,
  inputParenthesis,
  inputPercent,
  inputPowerPreset,
  inputReciprocal,
  insertValue,
  loadExpressionTokens,
  normalizeNumber,
  Operator,
  toggleSign,
} from './utils/calculatorEngine';
import { KeyTone, playKeyClick } from './utils/sound';

type CalcMode = 'standard' | 'scientific' | 'converter';

const HISTORY_STORAGE_KEY = 'calcule_history_v1';
const THEME_STORAGE_KEY = 'calcule_theme_v1';
const SOUND_STORAGE_KEY = 'calcule_sound_v1';
const MEMORY_STORAGE_KEY = 'calcule_memory_v1';
const MODE_STORAGE_KEY = 'calcule_mode_v1';
const SHORTCUTS_STORAGE_KEY = 'calcule_shortcuts_v1';
const MAX_HISTORY_ITEMS = 40;

function loadHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY_ITEMS) : [];
  } catch {
    return [];
  }
}

function loadMemory(): number | null {
  try {
    const raw = window.localStorage.getItem(MEMORY_STORAGE_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

function loadInitialMode(): CalcMode {
  try {
    const raw = window.localStorage.getItem(MODE_STORAGE_KEY);
    if (raw === 'standard' || raw === 'scientific' || raw === 'converter') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'standard';
}

function loadInitialDark(): boolean {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // ignore storage errors
  }
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}

function loadInitialSound(): boolean {
  try {
    const saved = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (saved === 'off') return false;
  } catch {
    // ignore storage errors
  }
  return true;
}

function loadInitialShortcuts(): boolean {
  try {
    const saved = window.localStorage.getItem(SHORTCUTS_STORAGE_KEY);
    if (saved === 'hide') return false;
  } catch {
    // ignore storage errors
  }
  return true;
}

function getShortcutGroup(keyId: string): string {
  if (keyId.startsWith('digit-') || keyId === 'decimal') return 'digits';
  if (keyId === 'op-^' || keyId === 'sci-fact' || keyId.startsWith('const-')) {
    return 'sci';
  }
  if (keyId.startsWith('paren-')) return 'parens';
  if (keyId.startsWith('op-')) return 'ops';
  if (keyId === 'equals') return 'equals';
  if (keyId === 'backspace') return 'backspace';
  if (keyId === 'clear') return 'clear';
  return 'percent';
}

interface WorkbenchState {
  calc: CalculatorState;
  history: HistoryEntry[];
  memory: number | null;
}

type WorkbenchAction =
  | { type: 'key'; action: KeyAction; angleUnit: AngleUnit }
  | { type: 'insert'; rawValue: string }
  | { type: 'load-tokens'; tokens: CalcToken[] }
  | { type: 'memory'; kind: MemoryActionKind; angleUnit: AngleUnit }
  | { type: 'remove-history'; id: string }
  | { type: 'clear-history' };

function workbenchReducer(
  state: WorkbenchState,
  msg: WorkbenchAction
): WorkbenchState {
  switch (msg.type) {
    case 'insert':
      return { ...state, calc: insertValue(state.calc, msg.rawValue) };
    case 'load-tokens':
      return { ...state, calc: loadExpressionTokens(msg.tokens) };
    case 'remove-history':
      return {
        ...state,
        history: state.history.filter((entry) => entry.id !== msg.id),
      };
    case 'clear-history':
      return { ...state, history: [] };
    case 'memory': {
      switch (msg.kind) {
        case 'mc':
          return { ...state, memory: null };
        case 'mr':
          if (state.memory === null) return state;
          return {
            ...state,
            calc: insertValue(state.calc, normalizeNumber(state.memory)),
          };
        case 'ms': {
          const val = getCurrentNumericValue(state.calc, msg.angleUnit);
          if (val === null) return state;
          return { ...state, memory: val };
        }
        case 'm+': {
          const val = getCurrentNumericValue(state.calc, msg.angleUnit);
          if (val === null) return state;
          return { ...state, memory: (state.memory ?? 0) + val };
        }
        case 'm-': {
          const val = getCurrentNumericValue(state.calc, msg.angleUnit);
          if (val === null) return state;
          return { ...state, memory: (state.memory ?? 0) - val };
        }
      }
      return state;
    }
    case 'key': {
      const a = msg.action;
      switch (a.kind) {
        case 'digit':
          return { ...state, calc: inputDigit(state.calc, a.value) };
        case 'decimal':
          return { ...state, calc: inputDecimal(state.calc) };
        case 'operator':
          return { ...state, calc: inputOperator(state.calc, a.value) };
        case 'percent':
          return {
            ...state,
            calc: inputPercent(state.calc, msg.angleUnit),
          };
        case 'sign':
          return { ...state, calc: toggleSign(state.calc) };
        case 'backspace':
          return { ...state, calc: inputBackspace(state.calc) };
        case 'clear':
          return { ...state, calc: clearAll() };
        case 'paren':
          return { ...state, calc: inputParenthesis(state.calc, a.value) };
        case 'func':
          return { ...state, calc: inputFunction(state.calc, a.value) };
        case 'constant':
          return { ...state, calc: inputConstant(state.calc, a.value) };
        case 'factorial':
          return { ...state, calc: inputFactorial(state.calc) };
        case 'power-preset':
          return { ...state, calc: inputPowerPreset(state.calc, a.value) };
        case 'base-power':
          return { ...state, calc: inputBasePower(state.calc, a.value) };
        case 'reciprocal':
          return { ...state, calc: inputReciprocal(state.calc) };
        case 'toggle-second':
          return state;
        case 'equals': {
          const { nextState, historyEntry } = evaluateCurrent(
            state.calc,
            msg.angleUnit
          );
          return {
            ...state,
            calc: nextState,
            history: historyEntry
              ? [historyEntry, ...state.history].slice(0, MAX_HISTORY_ITEMS)
              : state.history,
          };
        }
      }
    }
  }
}

const MODE_TABS: { id: CalcMode; label: string }[] = [
  { id: 'standard', label: 'Standard' },
  { id: 'scientific', label: 'Scientific' },
  { id: 'converter', label: 'Converter' },
];

export default function App() {
  const [workbench, dispatch] = useReducer(workbenchReducer, undefined, () => ({
    calc: INITIAL_CALCULATOR_STATE,
    history: loadHistory(),
    memory: loadMemory(),
  }));
  const [mode, setMode] = useState<CalcMode>(loadInitialMode);
  const [angleUnit, setAngleUnit] = useState<AngleUnit>('deg');
  const [secondMode, setSecondMode] = useState<boolean>(false);
  const [isDark, setIsDark] = useState<boolean>(loadInitialDark);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(loadInitialSound);
  const [showShortcuts, setShowShortcuts] =
    useState<boolean>(loadInitialShortcuts);
  const [pressedKeyId, setPressedKeyId] = useState<string | null>(null);
  const [activeShortcutGroup, setActiveShortcutGroup] = useState<string | null>(
    null
  );

  const pressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SOUND_STORAGE_KEY,
        soundEnabled ? 'on' : 'off'
      );
    } catch {
      // ignore storage errors
    }
  }, [soundEnabled]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  }, [mode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SHORTCUTS_STORAGE_KEY,
        showShortcuts ? 'show' : 'hide'
      );
    } catch {
      // ignore storage errors
    }
  }, [showShortcuts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(workbench.history)
      );
    } catch {
      // ignore storage errors
    }
  }, [workbench.history]);

  useEffect(() => {
    try {
      if (workbench.memory === null) {
        window.localStorage.removeItem(MEMORY_STORAGE_KEY);
      } else {
        window.localStorage.setItem(
          MEMORY_STORAGE_KEY,
          String(workbench.memory)
        );
      }
    } catch {
      // ignore storage errors
    }
  }, [workbench.memory]);

  useEffect(() => {
    return () => {
      if (pressTimerRef.current !== null) {
        window.clearTimeout(pressTimerRef.current);
      }
    };
  }, []);

  const livePreview = useMemo(
    () => getLivePreview(workbench.calc, angleUnit),
    [workbench.calc, angleUnit]
  );

  const currentCalcRawValue = useMemo(() => {
    const num = getCurrentNumericValue(workbench.calc, angleUnit);
    return num !== null ? normalizeNumber(num) : null;
  }, [workbench.calc, angleUnit]);

  const pendingOperator: Operator | null = useMemo(() => {
    const last = workbench.calc.tokens[workbench.calc.tokens.length - 1];
    return last && last.type === 'operator' ? last.value : null;
  }, [workbench.calc.tokens]);

  const triggerVisualPress = useCallback(
    (keyId: string, fromKeyboard: boolean) => {
      if (pressTimerRef.current !== null) {
        window.clearTimeout(pressTimerRef.current);
      }
      setPressedKeyId(keyId);
      if (fromKeyboard) {
        setActiveShortcutGroup(getShortcutGroup(keyId));
      }
      pressTimerRef.current = window.setTimeout(() => {
        setPressedKeyId(null);
        setActiveShortcutGroup(null);
        pressTimerRef.current = null;
      }, 140);
    },
    []
  );

  const handleKeyAction = useCallback(
    (key: KeyDefinition, fromKeyboard = false) => {
      if (soundEnabled) {
        const toneMap: Record<KeyDefinition['variant'], KeyTone> = {
          digit: 'digit',
          operator: 'operator',
          utility: 'utility',
          scientific: 'utility',
          equals: 'equals',
        };
        playKeyClick(toneMap[key.variant]);
      }

      if (fromKeyboard) {
        triggerVisualPress(key.id, true);
      }

      if (key.action.kind === 'toggle-second') {
        setSecondMode((s) => !s);
        return;
      }

      dispatch({ type: 'key', action: key.action, angleUnit });
    },
    [soundEnabled, triggerVisualPress, angleUnit]
  );

  const handleMemoryAction = useCallback(
    (kind: MemoryActionKind) => {
      if (soundEnabled) playKeyClick('utility');
      dispatch({ type: 'memory', kind, angleUnit });
    },
    [soundEnabled, angleUnit]
  );

  useEffect(() => {
    const allKeys = [...CALCULATOR_KEYS, ...getScientificKeys(secondMode)];
    const keyById = new Map(allKeys.map((k) => [k.id, k]));

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      const target = e.target as HTMLElement | null;
      if (
        mode === 'converter' ||
        (target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT'))
      ) {
        return;
      }

      let matchedId: string | null = null;

      if (e.key >= '0' && e.key <= '9') {
        matchedId = `digit-${e.key}`;
      } else if (e.key === '.' || e.key === ',') {
        matchedId = 'decimal';
      } else if (e.key === '+') {
        matchedId = 'op-+';
      } else if (e.key === '-') {
        matchedId = 'op--';
      } else if (e.key === '*' || e.key === 'x' || e.key === 'X') {
        matchedId = 'op-*';
      } else if (e.key === '/') {
        matchedId = 'op-/';
      } else if (e.key === 'Enter' || e.key === '=') {
        matchedId = 'equals';
      } else if (e.key === 'Backspace') {
        matchedId = 'backspace';
      } else if (
        e.key === 'Escape' ||
        e.key === 'Delete' ||
        e.key === 'c' ||
        e.key === 'C'
      ) {
        matchedId = 'clear';
      } else if (e.key === '%') {
        matchedId = 'percent';
      } else if (e.key === 'n' || e.key === 'N' || e.key === 'F9') {
        matchedId = 'sign';
      } else if (e.key === '(') {
        matchedId = 'paren-left';
      } else if (e.key === ')') {
        matchedId = 'paren-right';
      } else if (e.key === '^') {
        matchedId = 'op-^';
      } else if (e.key === '!') {
        matchedId = 'sci-fact';
      } else if (e.key === 'p' || e.key === 'P') {
        matchedId = 'const-pi';
      }

      if (matchedId) {
        e.preventDefault();
        const keyDef = keyById.get(matchedId);
        if (keyDef) {
          handleKeyAction(keyDef, true);
        }
      }
    };

    const onPaste = (e: ClipboardEvent) => {
      if (mode === 'converter') return;
      const text = e.clipboardData?.getData('text')?.trim();
      if (!text) return;
      const cleaned = text.replace(/,/g, '').replace(/−/g, '-');
      if (/^-?\d+(\.\d+)?$/.test(cleaned)) {
        e.preventDefault();
        dispatch({ type: 'insert', rawValue: cleaned });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onPaste);
    };
  }, [handleKeyAction, mode, secondMode]);

  const handleSelectHistoryResult = useCallback(
    (rawResult: string) => {
      if (soundEnabled) playKeyClick('digit');
      dispatch({ type: 'insert', rawValue: rawResult });
      if (mode === 'converter') {
        setMode('standard');
      }
    },
    [soundEnabled, mode]
  );

  const handleEditHistoryExpression = useCallback(
    (tokens: CalcToken[]) => {
      if (soundEnabled) playKeyClick('utility');
      dispatch({ type: 'load-tokens', tokens });
      if (mode === 'converter') {
        setMode('scientific');
      }
    },
    [soundEnabled, mode]
  );

  const handleSendConvertedToCalc = useCallback(
    (rawValue: string) => {
      if (soundEnabled) playKeyClick('equals');
      dispatch({ type: 'insert', rawValue });
      setMode('standard');
    },
    [soundEnabled]
  );

  const handleRemoveHistoryEntry = useCallback((id: string) => {
    dispatch({ type: 'remove-history', id });
  }, []);

  const handleClearHistory = useCallback(() => {
    dispatch({ type: 'clear-history' });
  }, []);

  const isScientific = mode === 'scientific';

  return (
    <div className="min-h-dvh bg-[#F4F6F9] dark:bg-[#090C10] text-slate-900 dark:text-slate-100 transition-colors duration-200 flex flex-col">
      {/* Crisp Architectural Header */}
      <header className="w-full border-b border-slate-200 dark:border-slate-800/90 bg-white/85 dark:bg-[#0E1219]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0">
            Calcule
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowShortcuts((s) => !s)}
              aria-label={
                showShortcuts
                  ? 'Hide keyboard shortcuts'
                  : 'Show keyboard shortcuts'
              }
              aria-pressed={showShortcuts}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                showShortcuts
                  ? 'text-blue-700 bg-blue-50 dark:text-blue-300 dark:bg-blue-500/15'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/80'
              }`}
            >
              <Keyboard className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Shortcuts</span>
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={
                soundEnabled ? 'Mute key sounds' : 'Enable key sounds'
              }
              aria-pressed={soundEnabled}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Sound On</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Muted</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label={
                isDark ? 'Switch to light theme' : 'Switch to dark theme'
              }
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {isDark ? (
                <>
                  <Sun className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Studio Console */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10 flex flex-col justify-center gap-5">
        {/* Workspace Toolbar: Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Calculator mode"
            className="inline-grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-[#11151D] border border-slate-200 dark:border-slate-800"
          >
            {MODE_TABS.map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(tab.id)}
                  className={`h-9 px-4 sm:px-5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                    active
                      ? 'bg-white dark:bg-[#1B222E] text-blue-600 dark:text-blue-400 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
            {mode === 'standard' && 'Standard arithmetic & memory registers'}
            {mode === 'scientific' &&
              'Scientific matrix · parentheses · trig & logarithms'}
            {mode === 'converter' &&
              'Precision unit conversions across 6 categories'}
          </span>
        </div>

        {/* Equal-Height 2-Column Instrument Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
          {/* Primary Calculator Console */}
          <section
            aria-label="Calculator workbench"
            className={`${
              isScientific ? 'lg:col-span-8' : 'lg:col-span-7'
            } rounded-2xl bg-white dark:bg-[#11151D] border border-slate-200 dark:border-slate-800/90 overflow-hidden flex flex-col justify-between transition-[grid-column]`}
          >
            {mode === 'converter' ? (
              <UnitConverterPanel
                currentCalcRawValue={currentCalcRawValue}
                onSendToCalculator={handleSendConvertedToCalc}
              />
            ) : (
              <>
                <div>
                  <CalculatorDisplay
                    state={workbench.calc}
                    livePreview={livePreview}
                    memoryValue={workbench.memory}
                    onRecallMemory={() => handleMemoryAction('mr')}
                    showAngleToggle={isScientific}
                    angleUnit={angleUnit}
                    onToggleAngleUnit={() =>
                      setAngleUnit((u) => (u === 'deg' ? 'rad' : 'deg'))
                    }
                  />

                  <MemoryBar
                    hasMemory={workbench.memory !== null}
                    onMemoryAction={handleMemoryAction}
                  />
                </div>

                <CalculatorKeypad
                  onKeyAction={(key) => handleKeyAction(key, false)}
                  pressedKeyId={pressedKeyId}
                  pendingOperator={pendingOperator}
                  isScientific={isScientific}
                  secondMode={secondMode}
                />
              </>
            )}
          </section>

          {/* Full-Height Calculation Tape Ledger */}
          <aside
            className={isScientific ? 'lg:col-span-4' : 'lg:col-span-5'}
          >
            <HistoryTape
              entries={workbench.history}
              onSelectResult={handleSelectHistoryResult}
              onEditExpression={handleEditHistoryExpression}
              onRemoveEntry={handleRemoveHistoryEntry}
              onClearHistory={handleClearHistory}
            />
          </aside>
        </div>

        {/* Optional Bottom Keyboard Reference Strip */}
        {showShortcuts && mode !== 'converter' && (
          <KeyboardLegend
            activeShortcutGroup={activeShortcutGroup}
            isScientific={isScientific}
          />
        )}
      </main>
    </div>
  );
}
