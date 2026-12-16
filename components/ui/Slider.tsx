import React from 'react';

export interface SliderProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange?: (val: number) => void;
  'aria-label'?: string;
  className?: string;
}

export const Slider: React.FC<SliderProps> = ({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  'aria-label': ariaLabel,
  className = '',
}) => {
  return (
    <div className={`atom-slider ${className}`}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange?.(Number(e.target.value))}
        aria-label={ariaLabel}
        className="atom-slider-input"
      />
    </div>
  );
};
