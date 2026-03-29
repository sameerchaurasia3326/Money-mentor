import React from 'react';
import { motion } from 'framer-motion';

const Card = ({ children, className = '', hover = true, delay = 0 }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay }}
      whileHover={hover ? { 
        y: -8, 
        scale: 1.015,
        backgroundColor: "rgba(255, 255, 255, 0.05)",
        boxShadow: "0 20px 40px -10px rgba(0, 0, 0, 0.5), 0 0 20px rgba(16, 185, 129, 0.05)",
        borderColor: "rgba(16, 185, 129, 0.4)"
      } : {}}
      className={`
        bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 
        transition-colors duration-500
        ${className}
      `}
    >
      {children}
    </motion.div>
  );
};

export default Card;
