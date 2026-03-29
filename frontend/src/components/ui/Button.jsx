import React from 'react';
import { motion } from 'framer-motion';

const Button = ({ 
  children, 
  variant = 'primary', 
  className = '', 
  loading = false, 
  icon,
  ...props 
}) => {
  const baseStyles = "px-6 py-4 rounded-xl font-black uppercase tracking-widest text-sm transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
    primary: "bg-[#10b981] text-black shadow-lg shadow-emerald-500/20 hover:scale-[1.02] active:scale-95",
    secondary: "bg-white/10 text-white backdrop-blur-md border border-white/10 hover:bg-white/15",
    ghost: "text-gray-400 hover:text-white hover:bg-white/5",
    outline: "border-2 border-[#10b981] text-[#10b981] hover:bg-[#10b981] hover:text-black"
  };

  return (
    <motion.button
      whileHover={{ y: -2, scale: 1.02 }}
      whileTap={{ scale: 0.95 }}
      className={`${baseStyles} ${variants[variant]} ${className}`}
      disabled={loading}
      {...props}
    >
      {loading ? (
        <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        <>
          {icon && <span className="shrink-0">{icon}</span>}
          {children}
        </>
      )}
    </motion.button>
  );
};

export default Button;
