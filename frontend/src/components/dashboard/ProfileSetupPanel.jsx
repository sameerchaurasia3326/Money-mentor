import React, { useState, useEffect } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { analyzeFinancials } from '../../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowLeft, Wallet, PiggyBank, Receipt, User, Sparkles } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import InputField from '../ui/InputField';
import RangeSlider from '../ui/RangeSlider';

const ProcessingCard = () => {
  const { refreshFinanceState, analysisStatus } = useFinance();

  useEffect(() => {
    if (analysisStatus !== 'PROCESSING') return;
    const id = setInterval(() => {
      refreshFinanceState({ silent: true });
    }, 2500);
    return () => clearInterval(id);
  }, [analysisStatus, refreshFinanceState]);

  return (
    <Card className="!p-10 border border-emerald-500/20 bg-emerald-500/5" hover={false}>
      <div className="flex flex-col items-center text-center gap-6 py-4">
        <div className="relative w-16 h-16">
          <div className="w-16 h-16 border-b-2 border-[#10b981] rounded-full animate-spin" />
          <Sparkles className="absolute inset-0 m-auto text-[#10b981] animate-pulse" size={28} />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-black uppercase tracking-tighter text-white">AI is analyzing your profile</h2>
          <p className="text-xs text-gray-400 font-medium max-w-md">
            Multi-agent pipeline is computing health score, FIRE trajectory, and recommendations. This usually takes about 30 seconds.
          </p>
        </div>
      </div>
    </Card>
  );
};

const ProfileSetupPanel = () => {
  const { formData, setFormData, currency, analysisStatus, refreshFinanceState, setLoading } = useFinance();
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const totalSteps = 4;

  const stepVariants = {
    initial: { opacity: 0, x: 20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 },
  };

  if (analysisStatus === 'COMPLETED') return null;

  if (analysisStatus === 'PROCESSING') {
    return <ProcessingCard />;
  }

  const fillSampleData = () => {
    setFormData({
      age: 28,
      income: 150000,
      expenses: 45000,
      savings: 1200000,
      total_savings: 1200000,
      debt: 0,
      financial_goals: ['FIRE'],
    });
    setStep(totalSteps);
  };

  const runAnalysis = async () => {
    setBusy(true);
    setLoading(true);
    try {
      const payload = {
        age: formData.age,
        income: formData.income,
        expenses: formData.expenses,
        savings: formData.total_savings ?? formData.savings,
        total_savings: formData.total_savings ?? formData.savings,
        debt: formData.debt ?? 0,
        currency: currency.code,
      };
      const { error } = await analyzeFinancials(payload);
      if (error) {
        setBusy(false);
        setLoading(false);
        return;
      }
      await refreshFinanceState({ silent: true });
    } catch {
      /* handled below */
    } finally {
      setBusy(false);
      setLoading(false);
    }
  };

  const handleNext = async () => {
    if (step < totalSteps) {
      setStep((s) => s + 1);
    } else {
      await runAnalysis();
    }
  };

  const handleBack = () => {
    if (step > 1) setStep((s) => s - 1);
  };

  return (
    <Card className="!p-8 md:!p-10 overflow-hidden relative min-h-[520px] flex flex-col border border-white/10" hover={false}>
            <div className="mb-8 space-y-4">
              <div className="flex justify-between items-end gap-4 flex-wrap">
                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#10b981]">Phase {step} of {totalSteps}</p>
                  <div className="flex items-center gap-4 flex-wrap">
                    <h2 className="text-2xl md:text-3xl font-black tracking-tighter text-white">
                      {step === 1 && 'Personal Profile'}
                      {step === 2 && 'Revenue Stream'}
                      {step === 3 && 'Consumption'}
                      {step === 4 && 'Capital Base'}
                    </h2>
                    {step === 1 && (
                      <button
                        type="button"
                        onClick={fillSampleData}
                        className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg bg-[#10b981]/10 text-[#10b981] border border-[#10b981]/20 hover:bg-[#10b981]/20 transition-all active:scale-95"
                      >
                        Fill demo
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((s) => (
                    <div
                      key={s}
                      className={`h-1.5 rounded-full transition-all duration-500 ${s === step ? 'w-8 bg-[#10b981]' : 'w-2 bg-white/10'}`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="min-h-[180px] flex-1 flex flex-col justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  variants={stepVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={{ duration: 0.3 }}
                  className="space-y-8"
                >
                  {step === 1 && (
                    <InputField
                      label="What is your current age?"
                      icon={<User size={14} />}
                      type="number"
                      autoFocus
                      value={formData.age}
                      onChange={(e) => setFormData({ ...formData, age: Number(e.target.value) })}
                      placeholder="e.g. 28"
                    />
                  )}
                  {step === 2 && (
                    <RangeSlider
                      label="Monthly Income"
                      icon={<Wallet size={14} />}
                      value={formData.income}
                      max={1000000}
                      step={5000}
                      onChange={(val) => setFormData({ ...formData, income: val })}
                    />
                  )}
                  {step === 3 && (
                    <RangeSlider
                      label="Monthly Expenses"
                      icon={<Receipt size={14} />}
                      value={formData.expenses}
                      max={500000}
                      step={2000}
                      onChange={(val) => setFormData({ ...formData, expenses: val })}
                    />
                  )}
                  {step === 4 && (
                    <div className="space-y-2">
                      <InputField
                        label="Total Savings (₹)"
                        icon={<PiggyBank size={14} />}
                        type="number"
                        autoFocus
                        value={formData.total_savings ?? formData.savings}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setFormData({ ...formData, total_savings: val, savings: val });
                        }}
                        placeholder="e.g. 50000"
                      />
                      <p className="text-xs text-gray-500 font-medium">
                        Include bank balance + liquid funds (not monthly savings)
                      </p>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-10 flex gap-4">
              {step > 1 && (
                <Button variant="secondary" onClick={handleBack} icon={<ArrowLeft size={18} />} className="flex-1" type="button">
                  Back
                </Button>
              )}
              <Button
                onClick={handleNext}
                loading={busy}
                icon={step === totalSteps ? <Sparkles size={18} /> : <ArrowRight size={18} />}
                className="flex-[2]"
                type="button"
              >
                {busy ? 'Drafting strategy…' : step === totalSteps ? 'Generate analysis' : 'Continue'}
              </Button>
            </div>

            <div className="mt-8 p-5 bg-white/[0.03] border border-white/5 rounded-2xl flex items-center gap-4">
              <div className="w-10 h-10 bg-[#10b981]/10 rounded-xl flex items-center justify-center text-[#10b981] shrink-0">
                <Sparkles size={20} />
              </div>
              <p className="text-[11px] text-gray-400 font-medium leading-relaxed">
                {step === 1 && 'This helps our AI benchmark your goals against your demographic peers.'}
                {step === 2 && 'We use your income to calculate investment capacity and strategy.'}
                {step === 3 && 'Expenses drive savings rate, emergency fund, and risk rules.'}
                {step === 4 && 'Your savings base powers long-term compounding projections.'}
              </p>
            </div>
    </Card>
  );
};

export default ProfileSetupPanel;
