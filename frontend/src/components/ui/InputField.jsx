import React from 'react';

const InputField = ({ 
  label, 
  icon, 
  error, 
  className = '', 
  ...props 
}) => {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label className="text-sm font-medium text-gray-400 flex items-center gap-2">
          {label}
        </label>
      )}
      <div className="relative group">
        <input 
          {...props}
          className="w-full bg-white/5 border border-gray-600 rounded-xl px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all"
        />
        {icon && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-500/50 group-focus-within:text-emerald-500 transition-colors">
            {icon}
          </div>
        )}
      </div>
      {error && <p className="text-xs text-rose-500 font-bold mt-1 tracking-tight">{error}</p>}
    </div>
  );
};

export default InputField;
