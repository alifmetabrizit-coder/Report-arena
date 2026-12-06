import React from 'react';
import {Minus, Plus} from 'lucide-react';

interface StepperInputProps {
  label: string;
  icon?: React.ReactNode;
  subLabel?: string;
  value: number;
  onChange: (nextValue: number) => void;
  accentClass?: string;
  size?: 'md' | 'lg';
  inputId?: string;
}

export const StepperInput: React.FC<StepperInputProps> = ({
  label,
  icon,
  subLabel,
  value,
  onChange,
  accentClass = 'text-slate-700 dark:text-slate-200',
  size = 'md',
  inputId,
}) => {
  const handleDecrement = () => {
    onChange(Math.max(0, value - 1));
  };

  const handleIncrement = () => {
    onChange(Math.min(999999, value + 1));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === '') {
      onChange(0);
      return;
    }
    const parsed = parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      onChange(Math.max(0, Math.min(999999, parsed)));
    }
  };

  const controlHeight = size === 'lg' ? 'h-12' : 'h-10';
  const btnWidth = size === 'lg' ? 'w-12' : 'w-10';
  const textSize = size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className="rounded-xl p-3.5 bg-slate-50/70 dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className={`inline-flex items-center gap-1.5 text-[13px] font-semibold leading-none whitespace-nowrap truncate ${accentClass}`}
        >
          {icon}
          <span className="truncate">{label}</span>
        </label>
        {subLabel && (
          <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 shrink-0 whitespace-nowrap">
            {subLabel}
          </span>
        )}
      </div>

      <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0D131F] overflow-hidden focus-within:ring-2 focus-within:ring-[#2563EB]/50 focus-within:border-[#2563EB]">
        <button
          type="button"
          onClick={handleDecrement}
          aria-label={`${label} কমান`}
          className={`press-feedback ${controlHeight} ${btnWidth} shrink-0 inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 border-r border-slate-200 dark:border-slate-800 cursor-pointer`}
        >
          <Minus className="w-4 h-4 stroke-[2.25]" />
        </button>

        <input
          id={inputId}
          type="number"
          min={0}
          max={999999}
          inputMode="numeric"
          value={value}
          onChange={handleInputChange}
          onFocus={(e) => e.target.select()}
          className={`${controlHeight} ${textSize} w-full min-w-0 bg-transparent px-2 text-center font-bold tabular-nums text-slate-900 dark:text-white focus:outline-none`}
        />

        <button
          type="button"
          onClick={handleIncrement}
          aria-label={`${label} বাড়ান`}
          className={`press-feedback ${controlHeight} ${btnWidth} shrink-0 inline-flex items-center justify-center text-[#2563EB] dark:text-sky-400 hover:bg-blue-500/10 border-l border-slate-200 dark:border-slate-800 cursor-pointer`}
        >
          <Plus className="w-4 h-4 stroke-[2.25]" />
        </button>
      </div>
    </div>
  );
};
