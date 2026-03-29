import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Sparkles } from 'lucide-react';

const LoadingSpinner = ({ visible, message = "Neural Engine Processing..." }) => {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0f172a]/80 backdrop-blur-md"
        >
          <div className="flex flex-col items-center gap-8">
            <div className="relative">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="w-32 h-32 border-4 border-[#10b981]/10 border-t-[#10b981] rounded-full"
              />
              <div className="absolute inset-0 flex items-center justify-center text-[#10b981]">
                <Bot size={40} className="animate-pulse" />
              </div>
            </div>
            
            <div className="space-y-2 text-center">
              <h2 className="text-xl font-black uppercase tracking-tighter flex items-center gap-3 justify-center">
                <Sparkles size={20} className="text-amber-400" /> {message}
              </h2>
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-500">Aggregating Multi-Agent Analysis</p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LoadingSpinner;
