import React from 'react';
import { useFinance } from '../../context/FinanceContext';

const RangeSlider = ({ 
  label, 
  value, 
  min = 0, 
  max = 500000, 
  step = 1000, 
  onChange, 
  icon 
}) => {
  const { formatValue } = useFinance();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <label className="text-xs font-black uppercase tracking-widest text-[#10b981] flex items-center gap-2">
          {icon} {label}
        </label>
        <span className="text-2xl font-black text-white tracking-tight">
          {formatValue(value)}
        </span>
      </div>
      
      <div className="relative h-12 flex items-center">
        <input 
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#10b981] hover:accent-[#059669] transition-all"
        />
        {/* Step Indicators */}
        <div className="absolute top-8 w-full flex justify-between text-[10px] font-black uppercase tracking-widest text-gray-500">
          <span>{formatValue(min)}</span>
          <span>{formatValue(max)}</span>
        </div>
      </div>
    </div>
  );
};

export default RangeSlider;
