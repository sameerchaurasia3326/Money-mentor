import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Brain, TrendingUp, ShieldCheck, Zap } from 'lucide-react';

const STEPS = [
  { icon: Brain,       label: 'Profiling your financial DNA...',      color: 'text-violet-400',  delay: 0    },
  { icon: TrendingUp,  label: 'Modelling 30-year wealth projection…', color: 'text-emerald-400', delay: 2500 },
  { icon: ShieldCheck, label: 'Calibrating risk tolerance...',         color: 'text-blue-400',    delay: 5000 },
  { icon: Zap,         label: 'Drafting your FIRE strategy...',        color: 'text-amber-400',   delay: 7500 },
];

const OnboardingLoadingScreen = ({ visible }) => {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (!visible) { setActiveStep(0); return; }
    const timers = STEPS.map((s, i) =>
      setTimeout(() => setActiveStep(i), s.delay)
    );
    return () => timers.forEach(clearTimeout);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="onboarding-loading"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.4 }}
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#0a0f1e] overflow-hidden"
        >
          {/* Ambient glow orbs */}
          <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-emerald-500/5 blur-[120px] pointer-events-none" />
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-blue-500/5 blur-[100px] pointer-events-none" />

          <div className="relative flex flex-col items-center gap-10 max-w-sm text-center px-6">
            {/* Spinner + icon */}
            <div className="relative">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                className="w-28 h-28 rounded-full border-2 border-white/5 border-t-emerald-500"
              />
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-2 rounded-full border-2 border-white/5 border-b-cyan-400"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <motion.div
                  animate={{ scale: [1, 1.15, 1] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <Sparkles size={32} className="text-emerald-400" />
                </motion.div>
              </div>
            </div>

            {/* Title */}
            <div className="space-y-2">
              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-2xl font-black uppercase tracking-tighter"
              >
                AI <span className="text-emerald-400">Orchestration</span>
              </motion.h2>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-gray-600">
                Multi-agent analysis in progress
              </p>
            </div>

            {/* Steps */}
            <div className="w-full space-y-3">
              {STEPS.map((step, i) => {
                const Icon = step.icon;
                const done = i < activeStep;
                const active = i === activeStep;
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: active || done ? 1 : 0.25, x: 0 }}
                    transition={{ delay: i * 0.15, duration: 0.4 }}
                    className={`flex items-center gap-3 px-5 py-3 rounded-2xl border transition-all duration-500 ${
                      active
                        ? 'bg-white/5 border-white/10'
                        : done
                        ? 'bg-emerald-500/5 border-emerald-500/10'
                        : 'bg-transparent border-transparent'
                    }`}
                  >
                    <Icon
                      size={16}
                      className={done ? 'text-emerald-400' : active ? step.color : 'text-gray-700'}
                    />
                    <span
                      className={`text-[11px] font-bold uppercase tracking-widest flex-1 text-left ${
                        done ? 'text-emerald-400/70' : active ? 'text-white' : 'text-gray-700'
                      }`}
                    >
                      {step.label}
                    </span>
                    {done && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="text-emerald-400 text-xs font-black"
                      >
                        ✓
                      </motion.span>
                    )}
                    {active && (
                      <motion.div
                        animate={{ opacity: [1, 0.3, 1] }}
                        transition={{ duration: 1, repeat: Infinity }}
                        className="w-1.5 h-1.5 rounded-full bg-white"
                      />
                    )}
                  </motion.div>
                );
              })}
            </div>

            {/* Bottom note */}
            <p className="text-[9px] text-gray-700 font-bold uppercase tracking-widest">
              This takes about 30 seconds
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default OnboardingLoadingScreen;
