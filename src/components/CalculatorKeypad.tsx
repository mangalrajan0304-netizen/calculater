import { Delete } from 'lucide-react';
import { Operator, UnaryFunc } from '../utils/calculatorEngine';

export type KeyAction =
  | { kind: 'digit'; value: string }
  | { kind: 'decimal' }
  | { kind: 'operator'; value: Operator }
  | { kind: 'equals' }
  | { kind: 'clear' }
  | { kind: 'backspace' }
  | { kind: 'percent' }
  | { kind: 'sign' }
  | { kind: 'paren'; value: 'left' | 'right' }
  | { kind: 'func'; value: UnaryFunc }
  | { kind: 'constant'; value: 'pi' | 'e' }
  | { kind: 'factorial' }
  | { kind: 'power-preset'; value: '2' | '3' }
  | { kind: 'base-power'; value: '10' | 'e' }
  | { kind: 'reciprocal' }
  | { kind: 'toggle-second' };

export interface KeyDefinition {
  id: string;
  label: string;
  ariaLabel: string;
  variant: 'digit' | 'operator' | 'utility' | 'equals' | 'scientific';
  action: KeyAction;
}

export const CALCULATOR_KEYS: KeyDefinition[] = [
  {
    id: 'clear',
    label: 'AC',
    ariaLabel: 'All Clear',
    variant: 'utility',
    action: { kind: 'clear' },
  },
  {
    id: 'backspace',
    label: '⌫',
    ariaLabel: 'Backspace',
    variant: 'utility',
    action: { kind: 'backspace' },
  },
  {
    id: 'percent',
    label: '%',
    ariaLabel: 'Percent',
    variant: 'utility',
    action: { kind: 'percent' },
  },
  {
    id: 'op-/',
    label: '÷',
    ariaLabel: 'Divide',
    variant: 'operator',
    action: { kind: 'operator', value: '/' },
  },

  {
    id: 'digit-7',
    label: '7',
    ariaLabel: '7',
    variant: 'digit',
    action: { kind: 'digit', value: '7' },
  },
  {
    id: 'digit-8',
    label: '8',
    ariaLabel: '8',
    variant: 'digit',
    action: { kind: 'digit', value: '8' },
  },
  {
    id: 'digit-9',
    label: '9',
    ariaLabel: '9',
    variant: 'digit',
    action: { kind: 'digit', value: '9' },
  },
  {
    id: 'op-*',
    label: '×',
    ariaLabel: 'Multiply',
    variant: 'operator',
    action: { kind: 'operator', value: '*' },
  },

  {
    id: 'digit-4',
    label: '4',
    ariaLabel: '4',
    variant: 'digit',
    action: { kind: 'digit', value: '4' },
  },
  {
    id: 'digit-5',
    label: '5',
    ariaLabel: '5',
    variant: 'digit',
    action: { kind: 'digit', value: '5' },
  },
  {
    id: 'digit-6',
    label: '6',
    ariaLabel: '6',
    variant: 'digit',
    action: { kind: 'digit', value: '6' },
  },
  {
    id: 'op--',
    label: '−',
    ariaLabel: 'Subtract',
    variant: 'operator',
    action: { kind: 'operator', value: '-' },
  },

  {
    id: 'digit-1',
    label: '1',
    ariaLabel: '1',
    variant: 'digit',
    action: { kind: 'digit', value: '1' },
  },
  {
    id: 'digit-2',
    label: '2',
    ariaLabel: '2',
    variant: 'digit',
    action: { kind: 'digit', value: '2' },
  },
  {
    id: 'digit-3',
    label: '3',
    ariaLabel: '3',
    variant: 'digit',
    action: { kind: 'digit', value: '3' },
  },
  {
    id: 'op-+',
    label: '+',
    ariaLabel: 'Add',
    variant: 'operator',
    action: { kind: 'operator', value: '+' },
  },

  {
    id: 'sign',
    label: '±',
    ariaLabel: 'Toggle positive or negative sign',
    variant: 'utility',
    action: { kind: 'sign' },
  },
  {
    id: 'digit-0',
    label: '0',
    ariaLabel: '0',
    variant: 'digit',
    action: { kind: 'digit', value: '0' },
  },
  {
    id: 'decimal',
    label: '.',
    ariaLabel: 'Decimal point',
    variant: 'digit',
    action: { kind: 'decimal' },
  },
  {
    id: 'equals',
    label: '=',
    ariaLabel: 'Equals',
    variant: 'equals',
    action: { kind: 'equals' },
  },
];

export function getScientificKeys(secondMode: boolean): KeyDefinition[] {
  return [
    {
      id: 'sci-2nd',
      label: '2nd',
      ariaLabel: 'Toggle inverse scientific functions',
      variant: 'scientific',
      action: { kind: 'toggle-second' },
    },
    {
      id: 'paren-left',
      label: '(',
      ariaLabel: 'Open parenthesis',
      variant: 'scientific',
      action: { kind: 'paren', value: 'left' },
    },
    {
      id: 'paren-right',
      label: ')',
      ariaLabel: 'Close parenthesis',
      variant: 'scientific',
      action: { kind: 'paren', value: 'right' },
    },

    {
      id: secondMode ? 'func-asin' : 'func-sin',
      label: secondMode ? 'sin⁻¹' : 'sin',
      ariaLabel: secondMode ? 'Inverse sine' : 'Sine',
      variant: 'scientific',
      action: { kind: 'func', value: secondMode ? 'asin' : 'sin' },
    },
    {
      id: secondMode ? 'func-acos' : 'func-cos',
      label: secondMode ? 'cos⁻¹' : 'cos',
      ariaLabel: secondMode ? 'Inverse cosine' : 'Cosine',
      variant: 'scientific',
      action: { kind: 'func', value: secondMode ? 'acos' : 'cos' },
    },
    {
      id: secondMode ? 'func-atan' : 'func-tan',
      label: secondMode ? 'tan⁻¹' : 'tan',
      ariaLabel: secondMode ? 'Inverse tangent' : 'Tangent',
      variant: 'scientific',
      action: { kind: 'func', value: secondMode ? 'atan' : 'tan' },
    },

    {
      id: 'op-^',
      label: 'xʸ',
      ariaLabel: 'Power',
      variant: 'scientific',
      action: { kind: 'operator', value: '^' },
    },
    {
      id: secondMode ? 'sci-epow' : 'func-ln',
      label: secondMode ? 'eˣ' : 'ln',
      ariaLabel: secondMode ? 'e to the power of x' : 'Natural logarithm',
      variant: 'scientific',
      action: secondMode
        ? { kind: 'base-power', value: 'e' }
        : { kind: 'func', value: 'ln' },
    },
    {
      id: secondMode ? 'sci-10pow' : 'func-log',
      label: secondMode ? '10ˣ' : 'log',
      ariaLabel: secondMode ? '10 to the power of x' : 'Logarithm base 10',
      variant: 'scientific',
      action: secondMode
        ? { kind: 'base-power', value: '10' }
        : { kind: 'func', value: 'log' },
    },

    {
      id: secondMode ? 'sci-cube' : 'sci-square',
      label: secondMode ? 'x³' : 'x²',
      ariaLabel: secondMode ? 'Cube' : 'Square',
      variant: 'scientific',
      action: { kind: 'power-preset', value: secondMode ? '3' : '2' },
    },
    {
      id: secondMode ? 'func-cbrt' : 'func-sqrt',
      label: secondMode ? '∛x' : '√x',
      ariaLabel: secondMode ? 'Cube root' : 'Square root',
      variant: 'scientific',
      action: { kind: 'func', value: secondMode ? 'cbrt' : 'sqrt' },
    },
    {
      id: 'sci-reciprocal',
      label: '1/x',
      ariaLabel: 'Reciprocal',
      variant: 'scientific',
      action: { kind: 'reciprocal' },
    },

    {
      id: 'sci-fact',
      label: 'n!',
      ariaLabel: 'Factorial',
      variant: 'scientific',
      action: { kind: 'factorial' },
    },
    {
      id: 'const-pi',
      label: 'π',
      ariaLabel: 'Pi constant',
      variant: 'scientific',
      action: { kind: 'constant', value: 'pi' },
    },
    {
      id: secondMode ? 'func-abs' : 'const-e',
      label: secondMode ? '|x|' : 'e',
      ariaLabel: secondMode ? 'Absolute value' : "Euler's number e",
      variant: 'scientific',
      action: secondMode
        ? { kind: 'func', value: 'abs' }
        : { kind: 'constant', value: 'e' },
    },
  ];
}

interface CalculatorKeypadProps {
  onKeyAction: (key: KeyDefinition) => void;
  pressedKeyId: string | null;
  pendingOperator: Operator | null;
  isScientific: boolean;
  secondMode: boolean;
}

export function CalculatorKeypad({
  onKeyAction,
  pressedKeyId,
  pendingOperator,
  isScientific,
  secondMode,
}: CalculatorKeypadProps) {
  const scientificKeys = getScientificKeys(secondMode);

  const getMainKeyClasses = (key: KeyDefinition, isActiveOp: boolean) => {
    const base =
      'studio-key relative flex items-center justify-center h-14 sm:h-[60px] min-h-[48px] rounded-xl font-mono tabular-nums select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600';

    if (key.variant === 'equals') {
      return `${base} bg-blue-600 hover:bg-blue-700 active:bg-blue-800 dark:bg-blue-500 dark:hover:bg-blue-600 text-white text-2xl font-semibold border border-blue-700/30 dark:border-blue-400/20 data-[pressed=true]:bg-blue-700`;
    }

    if (key.variant === 'operator') {
      if (isActiveOp) {
        return `${base} bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-2xl font-semibold border border-blue-500/60 dark:border-blue-400/50`;
      }
      return `${base} bg-slate-100 hover:bg-slate-200/80 dark:bg-[#19202B] dark:hover:bg-[#212A38] text-blue-700 dark:text-blue-400 text-2xl font-medium border border-slate-200/90 dark:border-slate-700/70 data-[pressed=true]:bg-slate-200 dark:data-[pressed=true]:bg-[#273142]`;
    }

    if (key.variant === 'utility') {
      const isClear = key.id === 'clear';
      return `${base} bg-slate-100/80 hover:bg-slate-200/70 dark:bg-[#161C26] dark:hover:bg-[#1E2634] ${
        isClear
          ? 'text-rose-600 dark:text-rose-400 font-semibold text-sm tracking-wide'
          : 'text-slate-700 dark:text-slate-300 text-lg font-medium'
      } border border-slate-200/90 dark:border-slate-800 data-[pressed=true]:bg-slate-200 dark:data-[pressed=true]:bg-[#263042]`;
    }

    // Crisp flat architectural digit keys
    return `${base} bg-white hover:bg-slate-50 dark:bg-[#131820] dark:hover:bg-[#19202B] text-slate-900 dark:text-slate-50 text-xl sm:text-2xl font-medium border border-slate-200 dark:border-slate-800/90 data-[pressed=true]:bg-slate-100 dark:data-[pressed=true]:bg-[#212938]`;
  };

  const getSciKeyClasses = (key: KeyDefinition) => {
    const isSecondActive = key.id === 'sci-2nd' && secondMode;
    const isPowerActive =
      key.action.kind === 'operator' && pendingOperator === key.action.value;

    const base =
      'studio-key relative flex items-center justify-center h-11 md:h-[60px] min-h-[44px] rounded-xl font-mono text-xs sm:text-[13px] font-medium select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600';

    if (isSecondActive || isPowerActive) {
      return `${base} bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 font-semibold border border-blue-500/60 dark:border-blue-400/50`;
    }

    return `${base} bg-slate-50 hover:bg-slate-100 dark:bg-[#141922] dark:hover:bg-[#1C2330] text-slate-700 dark:text-slate-300 border border-slate-200/90 dark:border-slate-800/90 data-[pressed=true]:bg-slate-200 dark:data-[pressed=true]:bg-[#232C3B]`;
  };

  return (
    <div className="p-4 sm:p-5 bg-white dark:bg-[#11151D]">
      <div
        className={
          isScientific
            ? 'grid grid-cols-1 md:grid-cols-7 gap-3 md:gap-4 items-stretch'
            : 'block'
        }
      >
        {isScientific && (
          <div
            className="md:col-span-3 grid grid-cols-5 md:grid-cols-3 gap-2 pb-3 md:pb-0 md:pr-4 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800/90"
            role="group"
            aria-label="Scientific functions"
          >
            {scientificKeys.map((key) => {
              const isPressed = pressedKeyId === key.id;
              const isSecondKey = key.id === 'sci-2nd';
              return (
                <button
                  key={key.id}
                  type="button"
                  data-pressed={isPressed ? 'true' : 'false'}
                  aria-label={key.ariaLabel}
                  aria-pressed={isSecondKey ? secondMode : undefined}
                  onClick={() => onKeyAction(key)}
                  className={getSciKeyClasses(key)}
                >
                  <span>{key.label}</span>
                </button>
              );
            })}
          </div>
        )}

        <div
          className={`${isScientific ? 'md:col-span-4' : ''} grid grid-cols-4 gap-2 sm:gap-2.5`}
          role="group"
          aria-label="Calculator keypad"
        >
          {CALCULATOR_KEYS.map((key) => {
            const isActiveOp =
              key.action.kind === 'operator' &&
              pendingOperator === key.action.value;
            const isPressed = pressedKeyId === key.id;

            return (
              <button
                key={key.id}
                type="button"
                data-pressed={isPressed ? 'true' : 'false'}
                aria-label={key.ariaLabel}
                aria-pressed={isActiveOp ? true : undefined}
                onClick={() => onKeyAction(key)}
                className={getMainKeyClasses(key, isActiveOp)}
              >
                {key.id === 'backspace' ? (
                  <Delete className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <span>{key.label}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
