import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator as CalcIcon,
  History,
  Copy,
  Check,
  ArrowUpDown,
  Trash2,
  X,
  Delete,
} from 'lucide-react';
import { useOsStore } from '../../core/os/osStore';

type CalcMode = 'basic' | 'scientific' | 'conversions';
type BinaryOp = '÷' | '×' | '−' | '+' | '^' | 'yroot';

interface ConversionPreset {
  id: string;
  category: string;
  fromUnit: string;
  fromSymbol: string;
  toUnit: string;
  toSymbol: string;
  forward: (v: number) => number;
  backward: (v: number) => number;
}

const CONVERSION_PRESETS: ConversionPreset[] = [
  {
    id: 'temp',
    category: 'Temperature',
    fromUnit: 'Fahrenheit',
    fromSymbol: '°F',
    toUnit: 'Celsius',
    toSymbol: '°C',
    forward: (f) => ((f - 32) * 5) / 9,
    backward: (c) => (c * 9) / 5 + 32,
  },
  {
    id: 'length',
    category: 'Length',
    fromUnit: 'Miles',
    fromSymbol: 'mi',
    toUnit: 'Kilometers',
    toSymbol: 'km',
    forward: (mi) => mi * 1.609344,
    backward: (km) => km / 1.609344,
  },
  {
    id: 'weight',
    category: 'Weight',
    fromUnit: 'Pounds',
    fromSymbol: 'lb',
    toUnit: 'Kilograms',
    toSymbol: 'kg',
    forward: (lb) => lb * 0.45359237,
    backward: (kg) => kg / 0.45359237,
  },
  {
    id: 'currency',
    category: 'Currency',
    fromUnit: 'US Dollar',
    fromSymbol: 'USD',
    toUnit: 'Euro',
    toSymbol: 'EUR',
    forward: (usd) => usd * 0.92,
    backward: (eur) => eur / 0.92,
  },
  {
    id: 'data',
    category: 'Data',
    fromUnit: 'Gigabytes',
    fromSymbol: 'GB',
    toUnit: 'Megabytes',
    toSymbol: 'MB',
    forward: (gb) => gb * 1024,
    backward: (mb) => mb / 1024,
  },
];

function formatCalcNumber(raw: string): string {
  if (raw === 'Error' || raw === 'NaN' || raw === 'Infinity' || raw === '-Infinity') {
    return 'Error';
  }
  if (!raw) return '0';
  const isNeg = raw.startsWith('-');
  const unsigned = isNeg ? raw.slice(1) : raw;
  if (unsigned.includes('e') || unsigned.includes('E')) {
    const n = Number(raw);
    return Number.isFinite(n) ? n.toExponential(6).replace(/\.?0+e/, 'e') : 'Error';
  }
  const [intPart, decPart] = unsigned.split('.');
  const formattedInt = Number(intPart || '0').toLocaleString('en-US');
  const sign = isNeg ? '−' : '';
  return decPart !== undefined ? `${sign}${formattedInt}.${decPart}` : `${sign}${formattedInt}`;
}

function cleanResult(val: number): string {
  if (!Number.isFinite(val) || Number.isNaN(val)) return 'Error';
  if (Math.abs(val) >= 1e12 || (Math.abs(val) > 0 && Math.abs(val) < 1e-8)) {
    return val.toPrecision(8).replace(/\.?0+e/, 'e');
  }
  return Number(val.toFixed(9)).toString();
}

function factorial(n: number): number {
  if (n < 0 || !Number.isInteger(n) || n > 170) return NaN;
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

export const Calculator: React.FC = () => {
  const copyToClipboard = useOsStore((s) => s.copyToClipboard);

  const [mode, setMode] = useState<CalcMode>('basic');
  const [modePopoverOpen, setModePopoverOpen] = useState(false);
  const [tapeOpen, setTapeOpen] = useState(false);
  const [copiedFlash, setCopiedFlash] = useState(false);

  // Core Apple Calculator register state
  const [inputStr, setInputStr] = useState<string>('0');
  const [accumulator, setAccumulator] = useState<number | null>(null);
  const [pendingOp, setPendingOp] = useState<BinaryOp | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState<boolean>(false);
  const [expressionHint, setExpressionHint] = useState<string>('');
  const [memory, setMemory] = useState<number>(0);
  const [useRadians, setUseRadians] = useState<boolean>(false);
  const [secondFn, setSecondFn] = useState<boolean>(false);

  // History Tape
  const [tape, setTape] = useState<Array<{ expr: string; result: string }>>([]);

  // Conversions state
  const [convPresetId, setConvPresetId] = useState<string>('temp');
  const [convReversed, setConvReversed] = useState<boolean>(false);

  const activeConv = useMemo(
    () => CONVERSION_PRESETS.find((c) => c.id === convPresetId) ?? CONVERSION_PRESETS[0],
    [convPresetId]
  );

  const numericValue = Number(inputStr);
  const convertedOutput = useMemo(() => {
    if (Number.isNaN(numericValue)) return '0';
    const v = convReversed
      ? activeConv.backward(numericValue)
      : activeConv.forward(numericValue);
    return formatCalcNumber(Number(v.toFixed(4)).toString());
  }, [numericValue, activeConv, convReversed]);

  const computeBinary = (a: number, b: number, op: BinaryOp): number => {
    switch (op) {
      case '+':
        return a + b;
      case '−':
        return a - b;
      case '×':
        return a * b;
      case '÷':
        return b === 0 ? NaN : a / b;
      case '^':
        return Math.pow(a, b);
      case 'yroot':
        return b === 0 ? NaN : Math.pow(a, 1 / b);
    }
  };

  const inputDigit = (digit: string) => {
    if (inputStr === 'Error') {
      setInputStr(digit);
      setWaitingForOperand(false);
      return;
    }
    if (waitingForOperand) {
      setInputStr(digit);
      setWaitingForOperand(false);
      return;
    }
    if (inputStr.replace('-', '').replace('.', '').length >= 12) return;
    setInputStr((prev) => (prev === '0' ? digit : prev === '-0' ? `-${digit}` : prev + digit));
  };

  const inputDecimal = () => {
    if (waitingForOperand || inputStr === 'Error') {
      setInputStr('0.');
      setWaitingForOperand(false);
      return;
    }
    if (!inputStr.includes('.')) {
      setInputStr((prev) => `${prev}.`);
    }
  };

  const handleClearOrBackspace = () => {
    if (!waitingForOperand && inputStr !== '0' && inputStr !== 'Error') {
      // Clear current entry (`C`), while second tap clears all (`AC`)
      setInputStr('0');
      return;
    }
    setInputStr('0');
    setAccumulator(null);
    setPendingOp(null);
    setWaitingForOperand(false);
    setExpressionHint('');
  };

  const handleBackspace = () => {
    if (waitingForOperand || inputStr === 'Error') return;
    if (inputStr.length <= 1 || (inputStr.length === 2 && inputStr.startsWith('-'))) {
      setInputStr('0');
    } else {
      setInputStr((prev) => prev.slice(0, -1));
    }
  };

  const handleToggleSign = () => {
    if (inputStr === 'Error') return;
    if (inputStr === '0') {
      setInputStr('-0');
      return;
    }
    setInputStr((prev) => (prev.startsWith('-') ? prev.slice(1) : `-${prev}`));
  };

  const handlePercent = () => {
    const cur = Number(inputStr);
    if (Number.isNaN(cur)) return;
    const next = accumulator !== null && (pendingOp === '+' || pendingOp === '−')
      ? (accumulator * cur) / 100
      : cur / 100;
    setInputStr(cleanResult(next));
    setWaitingForOperand(false);
  };

  const handleOperator = (nextOp: BinaryOp) => {
    const cur = Number(inputStr);
    if (Number.isNaN(cur)) return;

    if (accumulator === null) {
      setAccumulator(cur);
      setExpressionHint(`${formatCalcNumber(inputStr)} ${nextOp}`);
    } else if (pendingOp && !waitingForOperand) {
      const result = computeBinary(accumulator, cur, pendingOp);
      const cleaned = cleanResult(result);
      if (cleaned === 'Error') {
        setInputStr('Error');
        setAccumulator(null);
        setPendingOp(null);
        setExpressionHint('');
        return;
      }
      setAccumulator(Number(cleaned));
      setInputStr(cleaned);
      setExpressionHint(`${formatCalcNumber(cleaned)} ${nextOp}`);
    } else {
      setExpressionHint(`${formatCalcNumber(String(accumulator))} ${nextOp}`);
    }

    setPendingOp(nextOp);
    setWaitingForOperand(true);
  };

  const handleEquals = () => {
    if (pendingOp === null || accumulator === null) return;
    const cur = Number(inputStr);
    if (Number.isNaN(cur)) return;

    const out = computeBinary(accumulator, cur, pendingOp);
    const cleaned = cleanResult(out);
    const fullExpr = `${formatCalcNumber(String(accumulator))} ${pendingOp} ${formatCalcNumber(inputStr)}`;
    const formattedOut = formatCalcNumber(cleaned);

    if (cleaned !== 'Error') {
      setTape((prev) => [{ expr: fullExpr, result: formattedOut }, ...prev.slice(0, 29)]);
    }

    setExpressionHint(`${fullExpr} =`);
    setInputStr(cleaned);
    setAccumulator(null);
    setPendingOp(null);
    setWaitingForOperand(true);
  };

  const applyScientificUnary = (fn: string) => {
    const x = Number(inputStr);
    if (Number.isNaN(x)) return;
    const angle = useRadians ? x : (x * Math.PI) / 180;
    let res = x;
    let label = `${fn}(${formatCalcNumber(inputStr)})`;

    switch (fn) {
      case 'x²':
        res = x * x;
        label = `${formatCalcNumber(inputStr)}²`;
        break;
      case 'x³':
        res = x * x * x;
        label = `${formatCalcNumber(inputStr)}³`;
        break;
      case 'eˣ':
        res = Math.exp(x);
        label = `e^(${formatCalcNumber(inputStr)})`;
        break;
      case '10ˣ':
        res = Math.pow(10, x);
        label = `10^(${formatCalcNumber(inputStr)})`;
        break;
      case '1/x':
        res = x === 0 ? NaN : 1 / x;
        label = `1/(${formatCalcNumber(inputStr)})`;
        break;
      case '√x':
        res = x < 0 ? NaN : Math.sqrt(x);
        label = `√(${formatCalcNumber(inputStr)})`;
        break;
      case '∛x':
        res = Math.cbrt(x);
        label = `∛(${formatCalcNumber(inputStr)})`;
        break;
      case 'ln':
        res = x <= 0 ? NaN : Math.log(x);
        break;
      case 'log₁₀':
        res = x <= 0 ? NaN : Math.log10(x);
        break;
      case 'x!':
        res = factorial(x);
        label = `${formatCalcNumber(inputStr)}!`;
        break;
      case 'sin':
        res = secondFn
          ? useRadians
            ? Math.asin(x)
            : (Math.asin(x) * 180) / Math.PI
          : Math.sin(angle);
        break;
      case 'cos':
        res = secondFn
          ? useRadians
            ? Math.acos(x)
            : (Math.acos(x) * 180) / Math.PI
          : Math.cos(angle);
        break;
      case 'tan':
        res = secondFn
          ? useRadians
            ? Math.atan(x)
            : (Math.atan(x) * 180) / Math.PI
          : Math.tan(angle);
        break;
      case 'sinh':
        res = Math.sinh(x);
        break;
      case 'cosh':
        res = Math.cosh(x);
        break;
      case 'tanh':
        res = Math.tanh(x);
        break;
      case 'e':
        res = Math.E;
        label = 'e';
        break;
      case 'π':
        res = Math.PI;
        label = 'π';
        break;
      case 'Rand':
        res = Number(Math.random().toFixed(6));
        label = 'Rand';
        break;
    }

    const cleaned = cleanResult(res);
    if (cleaned !== 'Error' && label !== 'e' && label !== 'π' && label !== 'Rand') {
      setTape((prev) => [
        { expr: label, result: formatCalcNumber(cleaned) },
        ...prev.slice(0, 29),
      ]);
    }
    setExpressionHint(label);
    setInputStr(cleaned);
    setWaitingForOperand(true);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        inputDigit(e.key);
      } else if (e.key === '.') {
        inputDecimal();
      } else if (e.key === '+') {
        handleOperator('+');
      } else if (e.key === '-') {
        handleOperator('−');
      } else if (e.key === '*') {
        handleOperator('×');
      } else if (e.key === '/') {
        e.preventDefault();
        handleOperator('÷');
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEquals();
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape') {
        handleClearOrBackspace();
      } else if (e.key === '%') {
        handlePercent();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const displayFormatted = formatCalcNumber(inputStr);
  const showAllClear =
    inputStr === '0' && accumulator === null && pendingOp === null;

  return (
    <div className="relative h-full w-full bg-[#1C1C1E] text-white flex flex-col select-none overflow-hidden">
      {/* Top Bar: Mode Switcher + History Tape + Copy */}
      <div className="h-9 px-3 pt-1.5 flex items-center justify-between shrink-0 z-20">
        <div className="flex items-center gap-1 relative">
          {/* History Tape Button */}
          <button
            onClick={() => {
              setTapeOpen((o) => !o);
              setModePopoverOpen(false);
            }}
            title="History Tape"
            className={`p-1.5 rounded-full transition ${
              tapeOpen
                ? 'bg-[#FF9F0A]/20 text-[#FF9F0A]'
                : 'text-[#EBEBF5]/70 hover:bg-white/10 hover:text-white'
            }`}
          >
            <History size={15} />
          </button>

          {/* Calculator Mode Icon Popover Button */}
          <button
            onClick={() => {
              setModePopoverOpen((o) => !o);
              setTapeOpen(false);
            }}
            title="Calculator Mode (Basic, Scientific, Conversions)"
            className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-[11.5px] font-medium transition ${
              modePopoverOpen
                ? 'bg-[#FF9F0A]/20 text-[#FF9F0A]'
                : 'text-[#EBEBF5]/80 hover:bg-white/10 hover:text-white'
            }`}
          >
            <CalcIcon size={14} className="text-[#FF9F0A]" />
            <span className="capitalize">{mode === 'conversions' ? 'Convert' : mode}</span>
          </button>

          {/* Liquid Glass Mode Picker Menu */}
          {modePopoverOpen && (
            <div className="absolute left-0 top-9 w-44 rounded-[12px] bg-[#2C2C2E]/95 backdrop-blur-2xl border border-white/15 shadow-2xl p-1 z-40">
              {(
                [
                  { id: 'basic', label: 'Basic' },
                  { id: 'scientific', label: 'Scientific' },
                  { id: 'conversions', label: 'Conversions' },
                ] as const
              ).map((opt) => {
                const active = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => {
                      setMode(opt.id);
                      setModePopoverOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-[8px] text-[12.5px] transition ${
                      active
                        ? 'bg-[#FF9F0A] text-white font-medium'
                        : 'text-white/90 hover:bg-white/10'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {active && <Check size={13} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {mode === 'scientific' && (
            <span className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-medium tracking-wide text-[#EBEBF5]/80">
              {useRadians ? 'RAD' : 'DEG'}
            </span>
          )}
          <button
            onClick={handleBackspace}
            title="Delete Last Digit"
            className="p-1.5 rounded-full text-[#EBEBF5]/65 hover:bg-white/10 hover:text-white transition"
          >
            <Delete size={14} />
          </button>
          <button
            onClick={() => {
              copyToClipboard(displayFormatted, 'Calculator');
              setCopiedFlash(true);
              window.setTimeout(() => setCopiedFlash(false), 1100);
            }}
            title="Copy Result"
            className="p-1.5 rounded-full text-[#EBEBF5]/65 hover:bg-white/10 hover:text-white transition"
          >
            {copiedFlash ? <Check size={14} className="text-[#34C759]" /> : <Copy size={14} />}
          </button>
        </div>
      </div>

      {/* Slide-Over History Tape Drawer */}
      {tapeOpen && (
        <div className="absolute inset-y-0 left-0 w-60 bg-[#262629]/96 backdrop-blur-2xl border-r border-white/12 z-30 flex flex-col shadow-2xl">
          <div className="h-10 px-3 border-b border-white/10 flex items-center justify-between">
            <span className="text-[12.5px] font-semibold">History</span>
            <div className="flex items-center gap-1">
              {tape.length > 0 && (
                <button
                  onClick={() => setTape([])}
                  title="Clear History"
                  className="p-1 rounded-md text-[#FF453A] hover:bg-[#FF453A]/15"
                >
                  <Trash2 size={13} />
                </button>
              )}
              <button
                onClick={() => setTapeOpen(false)}
                className="p-1 rounded-md text-white/65 hover:bg-white/10"
              >
                <X size={14} />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
            {tape.length === 0 ? (
              <div className="h-full flex items-center justify-center text-[12px] text-white/40">
                No History
              </div>
            ) : (
              tape.map((entry, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    const raw = entry.result.replace(/,/g, '').replace('−', '-');
                    setInputStr(raw);
                    setWaitingForOperand(false);
                    setTapeOpen(false);
                  }}
                  className="w-full text-right px-2.5 py-2 rounded-[10px] hover:bg-white/10 transition"
                >
                  <div className="text-[11px] text-[#8E8E93] truncate nova-tabular">
                    {entry.expr}
                  </div>
                  <div className="text-[16px] font-light text-white nova-tabular truncate">
                    {entry.result}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Display Area */}
      <div
        onClick={() => {
          if (modePopoverOpen) setModePopoverOpen(false);
        }}
        className="px-4 pt-1 pb-2.5 flex flex-col justify-end shrink-0"
      >
        {mode === 'conversions' ? (
          <div className="rounded-[14px] bg-[#2C2C2E]/85 border border-white/10 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <select
                value={convPresetId}
                onChange={(e) => setConvPresetId(e.target.value)}
                className="bg-[#3A3A3C] text-white text-[11.5px] font-medium px-2 py-1 rounded-[7px] outline-none border border-white/10"
              >
                {CONVERSION_PRESETS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.category}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setConvReversed((r) => !r)}
                title="Swap Units"
                className="flex items-center gap-1 px-2 py-1 rounded-[7px] bg-[#FF9F0A]/20 text-[#FF9F0A] text-[11px] font-medium hover:bg-[#FF9F0A]/30 transition"
              >
                <ArrowUpDown size={12} />
                <span>Swap</span>
              </button>
            </div>

            <div className="flex items-baseline justify-between gap-2 border-b border-white/8 pb-1.5">
              <span className="text-[11.5px] text-[#8E8E93]">
                {convReversed ? activeConv.toUnit : activeConv.fromUnit} (
                {convReversed ? activeConv.toSymbol : activeConv.fromSymbol})
              </span>
              <div
                data-testid="calc-display"
                className="text-3xl font-light tracking-tight nova-tabular truncate"
              >
                {displayFormatted}
              </div>
            </div>

            <div className="flex items-baseline justify-between gap-2 pt-0.5">
              <span className="text-[11.5px] text-[#FF9F0A] font-medium">
                {convReversed ? activeConv.fromUnit : activeConv.toUnit} (
                {convReversed ? activeConv.fromSymbol : activeConv.toSymbol})
              </span>
              <div className="text-2xl font-light tracking-tight nova-tabular text-[#FFD60A] truncate">
                {convertedOutput}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-right pt-2">
            <div className="h-5 text-[13px] font-light text-[#8E8E93] truncate nova-tabular">
              {expressionHint || '\u00A0'}
            </div>
            <div
              data-testid="calc-display"
              className={`${
                displayFormatted.length > 10 ? 'text-3xl' : 'text-4xl'
              } font-light tracking-tight nova-tabular text-white truncate leading-tight`}
            >
              {displayFormatted}
            </div>
          </div>
        )}
      </div>

      {/* Tactile Keypad Area */}
      <div className="flex-1 px-3.5 pb-3.5 flex gap-2.5 min-h-0">
        {/* Left Scientific Function Block (visible in Scientific mode) */}
        {mode === 'scientific' && (
          <div className="grid grid-cols-5 gap-1.5 flex-[1.25]">
            {[
              { label: '2nd', action: () => setSecondFn((s) => !s), highlight: secondFn },
              { label: 'x²', action: () => applyScientificUnary('x²') },
              { label: 'x³', action: () => applyScientificUnary('x³') },
              { label: 'xʸ', action: () => handleOperator('^'), highlight: pendingOp === '^' },
              { label: 'eˣ', action: () => applyScientificUnary('eˣ') },
              { label: '10ˣ', action: () => applyScientificUnary('10ˣ') },
              { label: '1/x', action: () => applyScientificUnary('1/x') },
              { label: '√x', action: () => applyScientificUnary('√x') },
              { label: '∛x', action: () => applyScientificUnary('∛x') },
              {
                label: 'ʸ√x',
                action: () => handleOperator('yroot'),
                highlight: pendingOp === 'yroot',
              },
              { label: 'ln', action: () => applyScientificUnary('ln') },
              { label: 'log₁₀', action: () => applyScientificUnary('log₁₀') },
              { label: 'x!', action: () => applyScientificUnary('x!') },
              { label: secondFn ? 'sin⁻¹' : 'sin', action: () => applyScientificUnary('sin') },
              { label: secondFn ? 'cos⁻¹' : 'cos', action: () => applyScientificUnary('cos') },
              { label: secondFn ? 'tan⁻¹' : 'tan', action: () => applyScientificUnary('tan') },
              { label: 'e', action: () => applyScientificUnary('e') },
              { label: 'π', action: () => applyScientificUnary('π') },
              { label: 'Rand', action: () => applyScientificUnary('Rand') },
              {
                label: useRadians ? 'Deg' : 'Rad',
                action: () => setUseRadians((r) => !r),
              },
              { label: 'mc', action: () => setMemory(0) },
              { label: 'm+', action: () => setMemory((m) => m + (Number(inputStr) || 0)) },
              { label: 'm−', action: () => setMemory((m) => m - (Number(inputStr) || 0)) },
              {
                label: 'mr',
                action: () => {
                  setInputStr(cleanResult(memory));
                  setWaitingForOperand(false);
                },
                highlight: memory !== 0,
              },
              { label: 'sinh', action: () => applyScientificUnary('sinh') },
            ].map((btn) => (
              <button
                key={btn.label}
                onClick={btn.action}
                className={`rounded-full text-[12px] font-medium transition active:scale-95 flex items-center justify-center ${
                  btn.highlight
                    ? 'bg-white text-[#1C1C1E]'
                    : 'bg-[#343436] hover:bg-[#48484A] active:bg-[#5A5A5E] text-white'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        )}

        {/* Right 4-Column Primary Apple Keypad */}
        <div className="grid grid-cols-4 gap-2 flex-1">
          {/* Row 1 */}
          <button
            onClick={handleClearOrBackspace}
            className="rounded-full bg-[#6E6E73] hover:bg-[#828287] active:bg-[#9A9AA0] text-white text-[17px] font-medium transition active:scale-95 flex items-center justify-center"
          >
            {showAllClear ? 'AC' : 'C'}
          </button>
          <button
            onClick={handleToggleSign}
            className="rounded-full bg-[#6E6E73] hover:bg-[#828287] active:bg-[#9A9AA0] text-white text-[17px] font-medium transition active:scale-95 flex items-center justify-center"
          >
            +/−
          </button>
          <button
            onClick={handlePercent}
            className="rounded-full bg-[#6E6E73] hover:bg-[#828287] active:bg-[#9A9AA0] text-white text-[17px] font-medium transition active:scale-95 flex items-center justify-center"
          >
            %
          </button>
          <button
            onClick={() => handleOperator('÷')}
            className={`rounded-full text-[22px] font-normal transition active:scale-95 flex items-center justify-center ${
              pendingOp === '÷' && waitingForOperand
                ? 'bg-white text-[#FF9F0A]'
                : 'bg-[#FF9F0A] hover:bg-[#FFB340] active:bg-[#FFD479] text-white'
            }`}
          >
            ÷
          </button>

          {/* Row 2 */}
          {(['7', '8', '9'] as const).map((d) => (
            <button
              key={d}
              onClick={() => inputDigit(d)}
              className="rounded-full bg-[#505050] hover:bg-[#636366] active:bg-[#7A7A7E] text-white text-[20px] font-normal nova-tabular transition active:scale-95 flex items-center justify-center"
            >
              {d}
            </button>
          ))}
          <button
            onClick={() => handleOperator('×')}
            className={`rounded-full text-[22px] font-normal transition active:scale-95 flex items-center justify-center ${
              pendingOp === '×' && waitingForOperand
                ? 'bg-white text-[#FF9F0A]'
                : 'bg-[#FF9F0A] hover:bg-[#FFB340] active:bg-[#FFD479] text-white'
            }`}
          >
            ×
          </button>

          {/* Row 3 */}
          {(['4', '5', '6'] as const).map((d) => (
            <button
              key={d}
              onClick={() => inputDigit(d)}
              className="rounded-full bg-[#505050] hover:bg-[#636366] active:bg-[#7A7A7E] text-white text-[20px] font-normal nova-tabular transition active:scale-95 flex items-center justify-center"
            >
              {d}
            </button>
          ))}
          <button
            onClick={() => handleOperator('−')}
            className={`rounded-full text-[22px] font-normal transition active:scale-95 flex items-center justify-center ${
              pendingOp === '−' && waitingForOperand
                ? 'bg-white text-[#FF9F0A]'
                : 'bg-[#FF9F0A] hover:bg-[#FFB340] active:bg-[#FFD479] text-white'
            }`}
          >
            −
          </button>

          {/* Row 4 */}
          {(['1', '2', '3'] as const).map((d) => (
            <button
              key={d}
              onClick={() => inputDigit(d)}
              className="rounded-full bg-[#505050] hover:bg-[#636366] active:bg-[#7A7A7E] text-white text-[20px] font-normal nova-tabular transition active:scale-95 flex items-center justify-center"
            >
              {d}
            </button>
          ))}
          <button
            onClick={() => handleOperator('+')}
            className={`rounded-full text-[22px] font-normal transition active:scale-95 flex items-center justify-center ${
              pendingOp === '+' && waitingForOperand
                ? 'bg-white text-[#FF9F0A]'
                : 'bg-[#FF9F0A] hover:bg-[#FFB340] active:bg-[#FFD479] text-white'
            }`}
          >
            +
          </button>

          {/* Row 5 */}
          <button
            onClick={() => inputDigit('0')}
            className="col-span-2 rounded-full bg-[#505050] hover:bg-[#636366] active:bg-[#7A7A7E] text-white text-[20px] font-normal nova-tabular transition active:scale-95 flex items-center justify-start pl-6"
          >
            0
          </button>
          <button
            onClick={inputDecimal}
            className="rounded-full bg-[#505050] hover:bg-[#636366] active:bg-[#7A7A7E] text-white text-[20px] font-normal transition active:scale-95 flex items-center justify-center"
          >
            .
          </button>
          <button
            onClick={handleEquals}
            className="rounded-full bg-[#FF9F0A] hover:bg-[#FFB340] active:bg-[#FFD479] text-white text-[22px] font-normal transition active:scale-95 flex items-center justify-center"
          >
            =
          </button>
        </div>
      </div>
    </div>
  );
};
