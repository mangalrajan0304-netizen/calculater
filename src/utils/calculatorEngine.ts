export type Operator = '+' | '-' | '*' | '/' | '^';

export type UnaryFunc =
  | 'sin'
  | 'cos'
  | 'tan'
  | 'asin'
  | 'acos'
  | 'atan'
  | 'ln'
  | 'log'
  | 'sqrt'
  | 'cbrt'
  | 'abs';

export type AngleUnit = 'deg' | 'rad';

export type CalcToken =
  | { type: 'number'; value: string }
  | { type: 'constant'; value: 'pi' | 'e' }
  | { type: 'operator'; value: Operator }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'func'; value: UnaryFunc }
  | { type: 'factorial' };

export interface HistoryEntry {
  id: string;
  expression: string;
  tokens: CalcToken[];
  result: string;
  rawResult: string;
  timestamp: number;
}

export interface CalculatorState {
  tokens: CalcToken[];
  justEvaluated: boolean;
  error: string | null;
  lastOperation: { operator: Operator; operand: string } | null;
  lastExpression: string | null;
}

export type EvalOutcome =
  | { ok: true; value: number; raw: string; formatted: string }
  | { ok: false; error: string };

export const OPERATOR_SYMBOLS: Record<Operator, string> = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷',
  '^': '^',
};

export const FUNC_LABELS: Record<UnaryFunc, string> = {
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  asin: 'sin⁻¹',
  acos: 'cos⁻¹',
  atan: 'tan⁻¹',
  ln: 'ln',
  log: 'log',
  sqrt: '√',
  cbrt: '∛',
  abs: 'abs',
};

const MAX_OPERAND_DIGITS = 15;

export const INITIAL_CALCULATOR_STATE: CalculatorState = {
  tokens: [{ type: 'number', value: '0' }],
  justEvaluated: false,
  error: null,
  lastOperation: null,
  lastExpression: null,
};

/**
 * Formats a numeric result safely without IEEE-754 floating point artifacts
 * (e.g., 0.1 + 0.2 -> "0.3"). Returns raw parseable string (no commas).
 */
export function normalizeNumber(value: number): string {
  if (!Number.isFinite(value)) {
    return '0';
  }
  if (Object.is(value, -0) || Math.abs(value) === 0) {
    return '0';
  }

  const abs = Math.abs(value);
  if (abs >= 1e12 || (abs > 0 && abs < 1e-8)) {
    const exp = value.toExponential(8);
    return exp.replace(/\.?0+e/, 'e');
  }

  const cleaned = Number(value.toPrecision(12));
  return String(cleaned);
}

/**
 * Adds locale thousands separators to an unformatted number string while
 * preserving trailing decimals and trailing fractional zeros during entry.
 */
export function formatDisplayNumber(raw: string): string {
  if (!raw) return '0';
  if (raw.includes('e') || raw.includes('E')) {
    return raw.replace('e+', ' × 10^').replace('e-', ' × 10^−');
  }

  const isNegative = raw.startsWith('-');
  const unsigned = isNegative ? raw.slice(1) : raw;
  const [intPart, decPart] = unsigned.split('.');

  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const signPrefix = isNegative ? '−' : '';

  if (decPart !== undefined) {
    return `${signPrefix}${formattedInt}.${decPart}`;
  }
  return `${signPrefix}${formattedInt}`;
}

/**
 * Renders a token list as a clean, typographically formatted expression string.
 */
export function formatTokensExpression(tokens: CalcToken[]): string {
  let out = '';
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const prev = tokens[i - 1];

    if (token.type === 'operator') {
      if (token.value === '^') {
        out += '^';
      } else {
        out += ` ${OPERATOR_SYMBOLS[token.value]} `;
      }
      continue;
    }

    if (token.type === 'lparen') {
      out += '(';
      continue;
    }

    if (token.type === 'rparen') {
      out += ')';
      continue;
    }

    if (token.type === 'factorial') {
      out += '!';
      continue;
    }

    if (token.type === 'func') {
      if (
        prev &&
        (prev.type === 'number' ||
          prev.type === 'constant' ||
          prev.type === 'rparen' ||
          prev.type === 'factorial')
      ) {
        out += ' × ';
      }
      out += FUNC_LABELS[token.value];
      continue;
    }

    if (token.type === 'constant') {
      if (
        prev &&
        (prev.type === 'number' ||
          prev.type === 'constant' ||
          prev.type === 'rparen' ||
          prev.type === 'factorial')
      ) {
        out += ' × ';
      }
      out += token.value === 'pi' ? 'π' : 'e';
      continue;
    }

    // Number token
    const formatted = formatDisplayNumber(token.value);
    if (
      prev &&
      (prev.type === 'constant' ||
        prev.type === 'rparen' ||
        prev.type === 'factorial')
    ) {
      out += ' × ';
    }
    if (prev && prev.type === 'operator' && token.value.startsWith('-')) {
      out += `(${formatted})`;
    } else {
      out += formatted;
    }
  }
  return out;
}

export function getUnclosedParenCount(tokens: CalcToken[]): number {
  let balance = 0;
  for (const t of tokens) {
    if (t.type === 'lparen') balance++;
    else if (t.type === 'rparen') balance = Math.max(0, balance - 1);
  }
  return balance;
}

function isValueEnding(token: CalcToken | undefined): boolean {
  if (!token) return false;
  return (
    token.type === 'number' ||
    token.type === 'constant' ||
    token.type === 'rparen' ||
    token.type === 'factorial'
  );
}

function isValueStarting(token: CalcToken | undefined): boolean {
  if (!token) return false;
  return (
    token.type === 'number' ||
    token.type === 'constant' ||
    token.type === 'lparen' ||
    token.type === 'func'
  );
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error('Factorial needs integer ≥ 0');
  }
  if (n > 170) {
    throw new Error('Result out of range');
  }
  let res = 1;
  for (let i = 2; i <= n; i++) {
    res *= i;
  }
  return res;
}

function applyUnaryFunc(
  fn: UnaryFunc,
  arg: number,
  angleUnit: AngleUnit
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const fromRad = (rad: number) => (rad * 180) / Math.PI;
  const snapZero = (v: number) => (Math.abs(v) < 1e-12 ? 0 : v);

  switch (fn) {
    case 'sin': {
      if (angleUnit === 'deg') {
        const mod = ((arg % 360) + 360) % 360;
        if (mod === 0 || mod === 180) return 0;
        if (mod === 90) return 1;
        if (mod === 270) return -1;
        return snapZero(Math.sin(toRad(arg)));
      }
      return snapZero(Math.sin(arg));
    }
    case 'cos': {
      if (angleUnit === 'deg') {
        const mod = ((arg % 360) + 360) % 360;
        if (mod === 90 || mod === 270) return 0;
        if (mod === 0) return 1;
        if (mod === 180) return -1;
        return snapZero(Math.cos(toRad(arg)));
      }
      return snapZero(Math.cos(arg));
    }
    case 'tan': {
      if (angleUnit === 'deg') {
        const mod = ((arg % 180) + 180) % 180;
        if (mod === 90) {
          throw new Error('Undefined value');
        }
        if (mod === 0) return 0;
        return snapZero(Math.tan(toRad(arg)));
      }
      const cosVal = Math.cos(arg);
      if (Math.abs(cosVal) < 1e-12) {
        throw new Error('Undefined value');
      }
      return snapZero(Math.tan(arg));
    }
    case 'asin': {
      if (arg < -1 || arg > 1) {
        throw new Error('Domain error (−1 to 1)');
      }
      const r = Math.asin(arg);
      return angleUnit === 'deg' ? fromRad(r) : r;
    }
    case 'acos': {
      if (arg < -1 || arg > 1) {
        throw new Error('Domain error (−1 to 1)');
      }
      const r = Math.acos(arg);
      return angleUnit === 'deg' ? fromRad(r) : r;
    }
    case 'atan': {
      const r = Math.atan(arg);
      return angleUnit === 'deg' ? fromRad(r) : r;
    }
    case 'ln': {
      if (arg <= 0) {
        throw new Error('Log requires value > 0');
      }
      return Math.log(arg);
    }
    case 'log': {
      if (arg <= 0) {
        throw new Error('Log requires value > 0');
      }
      return Math.log10(arg);
    }
    case 'sqrt': {
      if (arg < 0) {
        throw new Error('Square root of negative');
      }
      return Math.sqrt(arg);
    }
    case 'cbrt':
      return Math.cbrt(arg);
    case 'abs':
      return Math.abs(arg);
  }
}

/**
 * Evaluates a token stream with full recursive-descent precedence:
 * Parentheses / Functions -> Factorial -> Power (right-assoc) -> Unary +/- -> * / -> + -.
 * Auto-closes open parentheses and supports implicit multiplication. Never uses eval().
 */
export function evaluateTokens(
  rawTokens: CalcToken[],
  angleUnit: AngleUnit = 'deg'
): EvalOutcome {
  if (rawTokens.length === 0) {
    return { ok: true, value: 0, raw: '0', formatted: '0' };
  }

  // Strip trailing dangling operators so partial expressions evaluate cleanly
  const trimmed = [...rawTokens];
  while (
    trimmed.length > 0 &&
    trimmed[trimmed.length - 1].type === 'operator'
  ) {
    trimmed.pop();
  }

  if (trimmed.length === 0) {
    return { ok: true, value: 0, raw: '0', formatted: '0' };
  }

  // Auto-close any open parentheses
  const openCount = getUnclosedParenCount(trimmed);
  for (let i = 0; i < openCount; i++) {
    trimmed.push({ type: 'rparen' });
  }

  // Insert implicit multiplication tokens where mathematically implied
  const tokens: CalcToken[] = [];
  for (let i = 0; i < trimmed.length; i++) {
    const curr = trimmed[i];
    const prev = tokens[tokens.length - 1];
    if (isValueEnding(prev) && isValueStarting(curr)) {
      tokens.push({ type: 'operator', value: '*' });
    }
    tokens.push(curr);
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (
      peek()?.type === 'operator' &&
      ((peek() as { type: 'operator'; value: Operator }).value === '+' ||
        (peek() as { type: 'operator'; value: Operator }).value === '-')
    ) {
      const op = (consume() as { type: 'operator'; value: Operator }).value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseUnary();
    while (
      peek()?.type === 'operator' &&
      ((peek() as { type: 'operator'; value: Operator }).value === '*' ||
        (peek() as { type: 'operator'; value: Operator }).value === '/')
    ) {
      const op = (consume() as { type: 'operator'; value: Operator }).value;
      const right = parseUnary();
      if (op === '/') {
        if (right === 0) {
          throw new Error('Cannot divide by zero');
        }
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  function parseUnary(): number {
    if (
      peek()?.type === 'operator' &&
      ((peek() as { type: 'operator'; value: Operator }).value === '+' ||
        (peek() as { type: 'operator'; value: Operator }).value === '-')
    ) {
      const op = (consume() as { type: 'operator'; value: Operator }).value;
      const operand = parseUnary();
      return op === '-' ? -operand : operand;
    }
    return parsePower();
  }

  function parsePower(): number {
    const base = parsePostfix();
    if (
      peek()?.type === 'operator' &&
      (peek() as { type: 'operator'; value: Operator }).value === '^'
    ) {
      consume();
      const exponent = parseUnary();
      const res = Math.pow(base, exponent);
      if (Number.isNaN(res)) {
        throw new Error('Invalid power operation');
      }
      return res;
    }
    return base;
  }

  function parsePostfix(): number {
    let val = parsePrimary();
    while (peek()?.type === 'factorial') {
      consume();
      val = factorial(val);
    }
    return val;
  }

  function parsePrimary(): number {
    const token = peek();
    if (!token) {
      throw new Error('Incomplete expression');
    }

    if (token.type === 'number') {
      consume();
      const n = Number(token.value);
      if (Number.isNaN(n)) throw new Error('Invalid number');
      return n;
    }

    if (token.type === 'constant') {
      consume();
      return token.value === 'pi' ? Math.PI : Math.E;
    }

    if (token.type === 'func') {
      consume();
      let arg: number;
      if (peek()?.type === 'lparen') {
        consume();
        arg = parseExpression();
        if (peek()?.type === 'rparen') {
          consume();
        }
      } else {
        arg = parseUnary();
      }
      return applyUnaryFunc(token.value, arg, angleUnit);
    }

    if (token.type === 'lparen') {
      consume();
      const val = parseExpression();
      if (peek()?.type === 'rparen') {
        consume();
      }
      return val;
    }

    throw new Error('Syntax error');
  }

  try {
    const total = parseExpression();
    if (pos < tokens.length) {
      return { ok: false, error: 'Syntax error' };
    }
    if (!Number.isFinite(total)) {
      return { ok: false, error: 'Result out of range' };
    }
    const raw = normalizeNumber(total);
    return {
      ok: true,
      value: Number(raw),
      raw,
      formatted: formatDisplayNumber(raw),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid expression';
    return { ok: false, error: message };
  }
}

/**
 * Computes the live real-time preview result while typing.
 */
export function getLivePreview(
  state: CalculatorState,
  angleUnit: AngleUnit = 'deg'
): EvalOutcome | null {
  if (state.error || state.justEvaluated) {
    return null;
  }

  const isSinglePlainNumber =
    state.tokens.length === 1 && state.tokens[0].type === 'number';
  if (isSinglePlainNumber) {
    return null;
  }

  // If ends with empty open paren like "sin(" or "(", wait for an operand
  const last = state.tokens[state.tokens.length - 1];
  if (last && (last.type === 'lparen' || last.type === 'func')) {
    return null;
  }

  // Only preview simple binary ops once at least two values or a function/constant/factorial exist
  const hasRichConstruct = state.tokens.some(
    (t) =>
      t.type === 'func' ||
      t.type === 'constant' ||
      t.type === 'factorial' ||
      t.type === 'lparen'
  );
  const valueCount = state.tokens.filter(
    (t) => t.type === 'number' || t.type === 'constant'
  ).length;

  if (!hasRichConstruct && valueCount < 2) {
    return null;
  }

  return evaluateTokens(state.tokens, angleUnit);
}

function countDigits(val: string): number {
  return val.replace(/[^0-9]/g, '').length;
}

export function inputDigit(
  state: CalculatorState,
  digit: string
): CalculatorState {
  if (state.error || state.justEvaluated) {
    return {
      ...INITIAL_CALCULATOR_STATE,
      tokens: [{ type: 'number', value: digit }],
    };
  }

  const tokens = [...state.tokens];
  const last = tokens[tokens.length - 1];

  if (!last || last.type !== 'number') {
    tokens.push({ type: 'number', value: digit });
    return { ...state, tokens, lastExpression: null };
  }

  if (last.value === '0') {
    tokens[tokens.length - 1] = { type: 'number', value: digit };
    return { ...state, tokens };
  }
  if (last.value === '-0') {
    tokens[tokens.length - 1] = { type: 'number', value: `-${digit}` };
    return { ...state, tokens };
  }

  if (countDigits(last.value) >= MAX_OPERAND_DIGITS) {
    return state;
  }

  tokens[tokens.length - 1] = { type: 'number', value: last.value + digit };
  return { ...state, tokens };
}

export function inputDecimal(state: CalculatorState): CalculatorState {
  if (state.error || state.justEvaluated) {
    return {
      ...INITIAL_CALCULATOR_STATE,
      tokens: [{ type: 'number', value: '0.' }],
    };
  }

  const tokens = [...state.tokens];
  const last = tokens[tokens.length - 1];

  if (!last || last.type !== 'number') {
    tokens.push({ type: 'number', value: '0.' });
    return { ...state, tokens, lastExpression: null };
  }

  if (last.value.includes('.') || last.value.includes('e')) {
    return state;
  }

  tokens[tokens.length - 1] = { type: 'number', value: `${last.value}.` };
  return { ...state, tokens };
}

export function inputOperator(
  state: CalculatorState,
  operator: Operator
): CalculatorState {
  if (state.error) {
    return {
      ...INITIAL_CALCULATOR_STATE,
      tokens: [
        { type: 'number', value: '0' },
        { type: 'operator', value: operator },
      ],
    };
  }

  const tokens = [...state.tokens];
  const last = tokens[tokens.length - 1];

  if (!last) {
    return {
      ...state,
      tokens: [
        { type: 'number', value: '0' },
        { type: 'operator', value: operator },
      ],
      justEvaluated: false,
      lastExpression: null,
    };
  }

  // Allow unary minus right after '('
  if (last.type === 'lparen') {
    if (operator === '-') {
      tokens.push({ type: 'operator', value: '-' });
      return { ...state, tokens, justEvaluated: false, lastExpression: null };
    }
    return state;
  }

  if (last.type === 'operator') {
    // Allow negative exponent like 2^-3
    if (last.value === '^' && operator === '-') {
      tokens.push({ type: 'operator', value: '-' });
      return { ...state, tokens, justEvaluated: false, lastExpression: null };
    }
    tokens[tokens.length - 1] = { type: 'operator', value: operator };
    return {
      ...state,
      tokens,
      justEvaluated: false,
      lastExpression: null,
    };
  }

  if (last.type === 'number' && last.value.endsWith('.')) {
    tokens[tokens.length - 1] = {
      type: 'number',
      value: last.value.slice(0, -1),
    };
  }

  tokens.push({ type: 'operator', value: operator });
  return {
    ...state,
    tokens,
    justEvaluated: false,
    lastExpression: null,
  };
}

export function inputConstant(
  state: CalculatorState,
  constant: 'pi' | 'e'
): CalculatorState {
  if (state.error || state.justEvaluated) {
    return {
      ...INITIAL_CALCULATOR_STATE,
      tokens: [{ type: 'constant', value: constant }],
    };
  }

  const tokens = [...state.tokens];
  if (
    tokens.length === 1 &&
    tokens[0].type === 'number' &&
    tokens[0].value === '0'
  ) {
    return {
      ...state,
      tokens: [{ type: 'constant', value: constant }],
      lastExpression: null,
    };
  }

  tokens.push({ type: 'constant', value: constant });
  return { ...state, tokens, lastExpression: null };
}

export function inputFunction(
  state: CalculatorState,
  fn: UnaryFunc
): CalculatorState {
  if (state.error) {
    return {
      ...INITIAL_CALCULATOR_STATE,
      tokens: [{ type: 'func', value: fn }, { type: 'lparen' }],
    };
  }

  // If user just evaluated a result (e.g. 90 =), wrap it: sin(90)
  if (
    state.justEvaluated &&
    state.tokens.length === 1 &&
    state.tokens[0].type === 'number'
  ) {
    return {
      ...state,
      tokens: [
        { type: 'func', value: fn },
        { type: 'lparen' },
        state.tokens[0],
        { type: 'rparen' },
      ],
      justEvaluated: false,
      lastExpression: null,
    };
  }

  const tokens = [...state.tokens];
  if (
    tokens.length === 1 &&
    tokens[0].type === 'number' &&
    tokens[0].value === '0'
  ) {
    return {
      ...state,
      tokens: [{ type: 'func', value: fn }, { type: 'lparen' }],
      justEvaluated: false,
      lastExpression: null,
    };
  }

  tokens.push({ type: 'func', value: fn }, { type: 'lparen' });
  return { ...state, tokens, justEvaluated: false, lastExpression: null };
}

export function inputParenthesis(
  state: CalculatorState,
  paren: 'left' | 'right'
): CalculatorState {
  if (state.error) {
    if (paren === 'left') {
      return { ...INITIAL_CALCULATOR_STATE, tokens: [{ type: 'lparen' }] };
    }
    return INITIAL_CALCULATOR_STATE;
  }

  if (paren === 'left') {
    if (state.justEvaluated) {
      return { ...INITIAL_CALCULATOR_STATE, tokens: [{ type: 'lparen' }] };
    }
    const tokens = [...state.tokens];
    if (
      tokens.length === 1 &&
      tokens[0].type === 'number' &&
      tokens[0].value === '0'
    ) {
      return { ...state, tokens: [{ type: 'lparen' }], lastExpression: null };
    }
    tokens.push({ type: 'lparen' });
    return { ...state, tokens, justEvaluated: false, lastExpression: null };
  }

  // Right parenthesis only valid when an open '(' exists and previous token ends a value
  const openCount = getUnclosedParenCount(state.tokens);
  const last = state.tokens[state.tokens.length - 1];
  if (openCount > 0 && isValueEnding(last)) {
    const tokens = [...state.tokens];
    if (last.type === 'number' && last.value.endsWith('.')) {
      tokens[tokens.length - 1] = {
        type: 'number',
        value: last.value.slice(0, -1),
      };
    }
    tokens.push({ type: 'rparen' });
    return { ...state, tokens, justEvaluated: false, lastExpression: null };
  }

  return state;
}

export function inputFactorial(state: CalculatorState): CalculatorState {
  if (state.error) return INITIAL_CALCULATOR_STATE;
  const last = state.tokens[state.tokens.length - 1];
  if (!isValueEnding(last)) return state;

  const tokens = [...state.tokens];
  if (last.type === 'number' && last.value.endsWith('.')) {
    tokens[tokens.length - 1] = {
      type: 'number',
      value: last.value.slice(0, -1),
    };
  }
  tokens.push({ type: 'factorial' });
  return { ...state, tokens, justEvaluated: false, lastExpression: null };
}

export function inputPowerPreset(
  state: CalculatorState,
  exponent: '2' | '3'
): CalculatorState {
  if (state.error) return INITIAL_CALCULATOR_STATE;
  const last = state.tokens[state.tokens.length - 1];
  if (!isValueEnding(last)) return state;

  const tokens = [...state.tokens];
  if (last.type === 'number' && last.value.endsWith('.')) {
    tokens[tokens.length - 1] = {
      type: 'number',
      value: last.value.slice(0, -1),
    };
  }
  tokens.push(
    { type: 'operator', value: '^' },
    { type: 'number', value: exponent }
  );
  return { ...state, tokens, justEvaluated: false, lastExpression: null };
}

export function inputBasePower(
  state: CalculatorState,
  base: '10' | 'e'
): CalculatorState {
  const baseToken: CalcToken =
    base === 'e'
      ? { type: 'constant', value: 'e' }
      : { type: 'number', value: '10' };

  if (state.error || state.justEvaluated) {
    return {
      ...INITIAL_CALCULATOR_STATE,
      tokens: [baseToken, { type: 'operator', value: '^' }],
    };
  }

  const tokens = [...state.tokens];
  if (
    tokens.length === 1 &&
    tokens[0].type === 'number' &&
    tokens[0].value === '0'
  ) {
    return {
      ...state,
      tokens: [baseToken, { type: 'operator', value: '^' }],
      lastExpression: null,
    };
  }

  tokens.push(baseToken, { type: 'operator', value: '^' });
  return { ...state, tokens, justEvaluated: false, lastExpression: null };
}

export function inputReciprocal(state: CalculatorState): CalculatorState {
  if (state.error) return INITIAL_CALCULATOR_STATE;

  // If just evaluated or single number, compute 1 ÷ (value)
  if (state.tokens.length === 1 && isValueEnding(state.tokens[0])) {
    return {
      ...state,
      tokens: [
        { type: 'number', value: '1' },
        { type: 'operator', value: '/' },
        { type: 'lparen' },
        state.tokens[0],
        { type: 'rparen' },
      ],
      justEvaluated: false,
      lastExpression: null,
    };
  }

  const tokens = [...state.tokens];
  tokens.push(
    { type: 'number', value: '1' },
    { type: 'operator', value: '/' },
    { type: 'lparen' }
  );
  return { ...state, tokens, justEvaluated: false, lastExpression: null };
}

export function inputPercent(
  state: CalculatorState,
  angleUnit: AngleUnit = 'deg'
): CalculatorState {
  if (state.error) return INITIAL_CALCULATOR_STATE;

  const tokens = [...state.tokens];
  const last = tokens[tokens.length - 1];
  if (!last || last.type !== 'number') {
    return state;
  }

  const currentVal = Number(last.value);
  if (Number.isNaN(currentVal)) return state;

  let nextVal = currentVal / 100;

  if (tokens.length >= 3) {
    const prevOp = tokens[tokens.length - 2];
    if (
      prevOp.type === 'operator' &&
      (prevOp.value === '+' || prevOp.value === '-')
    ) {
      const prefixEval = evaluateTokens(tokens.slice(0, -2), angleUnit);
      if (prefixEval.ok) {
        nextVal = (prefixEval.value * currentVal) / 100;
      }
    }
  }

  tokens[tokens.length - 1] = {
    type: 'number',
    value: normalizeNumber(nextVal),
  };

  return {
    ...state,
    tokens,
    justEvaluated: false,
  };
}

export function toggleSign(state: CalculatorState): CalculatorState {
  if (state.error) return INITIAL_CALCULATOR_STATE;

  const tokens = [...state.tokens];
  const last = tokens[tokens.length - 1];
  if (!last || last.type !== 'number') {
    return state;
  }

  if (last.value === '0' || last.value === '0.') {
    return state;
  }

  const toggled = last.value.startsWith('-')
    ? last.value.slice(1)
    : `-${last.value}`;
  tokens[tokens.length - 1] = { type: 'number', value: toggled };

  return {
    ...state,
    tokens,
    justEvaluated: false,
  };
}

export function inputBackspace(state: CalculatorState): CalculatorState {
  if (state.error) {
    return INITIAL_CALCULATOR_STATE;
  }

  const tokens = [...state.tokens];
  const last = tokens[tokens.length - 1];
  if (!last) return INITIAL_CALCULATOR_STATE;

  // If deleting the '(' of a function like 'sin(', delete both together
  if (
    last.type === 'lparen' &&
    tokens.length >= 2 &&
    tokens[tokens.length - 2].type === 'func'
  ) {
    tokens.pop();
    tokens.pop();
    return {
      ...state,
      tokens: tokens.length > 0 ? tokens : [{ type: 'number', value: '0' }],
      justEvaluated: false,
      lastExpression: null,
    };
  }

  if (last.type !== 'number') {
    tokens.pop();
    return {
      ...state,
      tokens: tokens.length > 0 ? tokens : [{ type: 'number', value: '0' }],
      justEvaluated: false,
      lastExpression: null,
    };
  }

  if (last.value.includes('e') || last.value.includes('E')) {
    tokens.pop();
    return {
      ...state,
      tokens: tokens.length > 0 ? tokens : [{ type: 'number', value: '0' }],
      justEvaluated: false,
      lastExpression: null,
    };
  }

  const shortened = last.value.slice(0, -1);
  if (shortened === '' || shortened === '-') {
    tokens.pop();
    return {
      ...state,
      tokens: tokens.length > 0 ? tokens : [{ type: 'number', value: '0' }],
      justEvaluated: false,
      lastExpression: null,
    };
  }

  tokens[tokens.length - 1] = { type: 'number', value: shortened };
  return {
    ...state,
    tokens,
    justEvaluated: false,
    lastExpression: null,
  };
}

export function clearAll(): CalculatorState {
  return { ...INITIAL_CALCULATOR_STATE };
}

export function evaluateCurrent(
  state: CalculatorState,
  angleUnit: AngleUnit = 'deg'
): {
  nextState: CalculatorState;
  historyEntry: HistoryEntry | null;
} {
  if (state.error) {
    return { nextState: INITIAL_CALCULATOR_STATE, historyEntry: null };
  }

  let tokensToEval = [...state.tokens];
  let nextLastOp = state.lastOperation;

  if (
    state.justEvaluated &&
    state.lastOperation &&
    tokensToEval.length === 1 &&
    tokensToEval[0].type === 'number'
  ) {
    tokensToEval = [
      tokensToEval[0],
      { type: 'operator', value: state.lastOperation.operator },
      { type: 'number', value: state.lastOperation.operand },
    ];
  } else {
    while (
      tokensToEval.length > 0 &&
      tokensToEval[tokensToEval.length - 1].type === 'operator'
    ) {
      tokensToEval.pop();
    }

    const lastToken = tokensToEval[tokensToEval.length - 1];
    if (
      lastToken &&
      lastToken.type === 'number' &&
      lastToken.value.endsWith('.')
    ) {
      tokensToEval[tokensToEval.length - 1] = {
        type: 'number',
        value: lastToken.value.slice(0, -1),
      };
    }

    // Auto-close unclosed parentheses for clean history recording
    const openCount = getUnclosedParenCount(tokensToEval);
    for (let i = 0; i < openCount; i++) {
      tokensToEval.push({ type: 'rparen' });
    }

    if (tokensToEval.length >= 3) {
      const maybeOp = tokensToEval[tokensToEval.length - 2];
      const maybeOperand = tokensToEval[tokensToEval.length - 1];
      if (maybeOp.type === 'operator' && maybeOperand.type === 'number') {
        nextLastOp = { operator: maybeOp.value, operand: maybeOperand.value };
      } else {
        nextLastOp = null;
      }
    } else {
      nextLastOp = null;
    }
  }

  const outcome = evaluateTokens(tokensToEval, angleUnit);
  if (!outcome.ok) {
    return {
      nextState: {
        ...state,
        error: outcome.error,
        justEvaluated: false,
      },
      historyEntry: null,
    };
  }

  const wasNontrivial = !(
    tokensToEval.length === 1 && tokensToEval[0].type === 'number'
  );
  const expressionString = formatTokensExpression(tokensToEval);

  const historyEntry: HistoryEntry | null = wasNontrivial
    ? {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        expression: expressionString,
        tokens: tokensToEval,
        result: outcome.formatted,
        rawResult: outcome.raw,
        timestamp: Date.now(),
      }
    : null;

  return {
    nextState: {
      tokens: [{ type: 'number', value: outcome.raw }],
      justEvaluated: true,
      error: null,
      lastOperation: nextLastOp,
      lastExpression: wasNontrivial ? `${expressionString} =` : null,
    },
    historyEntry,
  };
}

export function insertValue(
  state: CalculatorState,
  rawNumber: string
): CalculatorState {
  if (state.error || state.justEvaluated) {
    return {
      ...INITIAL_CALCULATOR_STATE,
      tokens: [{ type: 'number', value: rawNumber }],
    };
  }

  const tokens = [...state.tokens];
  const last = tokens[tokens.length - 1];

  if (!last || last.type !== 'number') {
    tokens.push({ type: 'number', value: rawNumber });
    return { ...state, tokens, lastExpression: null };
  }

  tokens[tokens.length - 1] = { type: 'number', value: rawNumber };
  return { ...state, tokens, lastExpression: null };
}

export function loadExpressionTokens(tokens: CalcToken[]): CalculatorState {
  return {
    tokens: tokens.length > 0 ? tokens : [{ type: 'number', value: '0' }],
    justEvaluated: false,
    error: null,
    lastOperation: null,
    lastExpression: null,
  };
}

/**
 * Extracts the current numeric value for memory register operations (M+, M-, MS).
 */
export function getCurrentNumericValue(
  state: CalculatorState,
  angleUnit: AngleUnit = 'deg'
): number | null {
  if (state.error) return null;
  const outcome = evaluateTokens(state.tokens, angleUnit);
  return outcome.ok ? outcome.value : null;
}
