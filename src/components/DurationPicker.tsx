import React, { useEffect, useState } from 'react';
import { fmtDuration } from '../lib/time';
import { cn, inputClass, Select } from './ui';

export interface DurationPickerProps {
  value: number;
  onChange: (minutes: number) => void;
  presetOptions?: number[];
  className?: string;
}

const DEFAULT_PRESETS = [10, 15, 20, 25, 30, 45, 60, 75, 90, 120, 150, 180];

export function DurationPicker({
  value,
  onChange,
  presetOptions = DEFAULT_PRESETS,
  className
}: DurationPickerProps) {
  const [customInput, setCustomInput] = useState<string>(String(value || 30));

  useEffect(() => {
    setCustomInput(String(value || ''));
  }, [value]);

  const isPreset = presetOptions.includes(value);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawStr = e.target.value;
    setCustomInput(rawStr);
    const parsed = parseInt(rawStr, 10);
    if (!isNaN(parsed) && parsed > 0) {
      onChange(parsed);
    }
  };

  const handleInputBlur = () => {
    const parsed = parseInt(customInput, 10);
    if (isNaN(parsed) || parsed <= 0) {
      const fallback = value > 0 ? value : 30;
      setCustomInput(String(fallback));
      if (value !== fallback) {
        onChange(fallback);
      }
    }
  };

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="flex-1 min-w-0">
        <Select
          value={isPreset ? value : 'custom'}
          onChange={(e) => {
            const val = e.target.value;
            if (val !== 'custom') {
              const num = Number(val);
              onChange(num);
              setCustomInput(String(num));
            }
          }}>
          {presetOptions.map((m) => (
            <option key={m} value={m}>
              {fmtDuration(m)}
            </option>
          ))}
          {!isPreset && (
            <option value="custom">
              Custom ({fmtDuration(value)})
            </option>
          )}
        </Select>
      </div>

      <div className="relative w-28 shrink-0 flex items-center">
        <input
          type="number"
          min={1}
          max={1440}
          value={customInput}
          onChange={handleInputChange}
          onBlur={handleInputBlur}
          placeholder="Min"
          className={cn(inputClass, 'pr-9 text-right font-mono text-sm')}
        />
        <span className="absolute right-2.5 text-[11px] font-medium text-slate-400 pointer-events-none select-none">
          min
        </span>
      </div>
    </div>
  );
}
