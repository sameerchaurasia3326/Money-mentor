import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFinance } from '../context/FinanceContext';
import { useAuth } from '../context/AuthContext';
import { analyzeFinancials, getAnalysisStatus, markOnboarded } from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowLeft, Wallet, PiggyBank, Receipt, TrendingUp, User, Sparkles } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import InputField from '../components/ui/InputField';
import RangeSlider from '../components/ui/RangeSlider';
import OnboardingLoadingScreen from '../components/ui/OnboardingLoadingScreen';

const Onboarding = () => {
  const { user_id, formData, setFormData, setLoading, loading, setAnalysisResult } = useFinance();
  const { setUser } = useAuth();
  const [step, setStep] = useState(1);
  const totalSteps = 4;
  const navigate = useNavigate();

  const stepVariants = {
    initial: { opacity: 0, x: 20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 }
  };

  const handleNext = async () => {
    if (step < totalSteps) {
      setStep(s => s + 1);
    } else {
      setLoading(true);
      try {
        // Trigger background analysis
        const { error } = await analyzeFinancials(formData);
        if (error) { setLoading(false); return; }

        // Poll until COMPLETED (up to 60 seconds)
        let attempts = 0;
        const poll = setInterval(async () => {
          attempts++;
          const { data: statusData } = await getAnalysisStatus();
          if (statusData?.status === 'COMPLETED') {
            clearInterval(poll);
            setAnalysisResult(statusData.data);

            // Mark onboarding complete in DB
            await markOnboarded();

            // Update AuthContext state + localStorage so UI stays consistent
            localStorage.setItem('is_onboarded', 'true');
            setUser((prev) => ({ ...prev, is_onboarded: true }));

            setLoading(false);
            // Pass state so Dashboard can show the welcome banner
            navigate('/dashboard', { state: { fromOnboarding: true } });
          } else if (attempts >= 24) { // 24 * 2.5s = 60s timeout
            clearInterval(poll);
            setLoading(false);
          }
        }, 2500);
      } catch {
        setLoading(false);
      }
    }
  };

  const handleBack = () => {
    if (step > 1) setStep(s => s - 1);
  };

  const fillSampleData = () => {
    setFormData({
      age: 28,
      income: 150000,
      expenses: 45000,
      savings: 1200000,
      debt: 0,
      financial_goals: ['FIRE'],
    });
    setStep(totalSteps); // Skip to last step
  };

  const ProcessingOverlay = () => (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="absolute inset-0 z-50 bg-[#0f172a]/95 backdrop-blur-xl flex flex-col items-center justify-center p-12 text-center"
    >
      <div className="relative mb-12">
        <div className="w-24 h-24 border-b-2 border-[#10b981] rounded-full animate-spin" />
        <Sparkles className="absolute inset-0 m-auto text-[#10b981] animate-pulse" size={32} />
      </div>
      <div className="space-y-4">
        <h2 className="text-2xl font-black tracking-tighter uppercase italic">Agentic Orchestration</h2>
        <div className="space-y-1">
          <p className="text-xs font-bold text-emerald-400 animate-pulse uppercase tracking-[0.2em]">Strategist drafting blueprint...</p>
          <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Hydrating 30-Year Projections</p>
        </div>
      </div>
    </motion.div>
  );

  return (
    <>
      {/* Full-screen loading overlay during AI analysis */}
      <OnboardingLoadingScreen visible={loading} />

      <div className="max-w-2xl mx-auto py-12 relative overflow-visible">
      <Card className="!p-12 overflow-hidden relative min-h-[600px] flex flex-col" hover={false}>
        <AnimatePresence>
          {loading && <ProcessingOverlay />}
        </AnimatePresence>

        {/* Progress Header */}
        <div className="mb-12 space-y-4">
          <div className="flex justify-between items-end">
            <div className="space-y-1">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#10b981]">Phase {step} of {totalSteps}</p>
              <div className="flex items-center gap-4">
                <h1 className="text-3xl font-black tracking-tighter">
                  {step === 1 && "Personal Profile"}
                  {step === 2 && "Revenue Stream"}
                  {step === 3 && "Consumption"}
                  {step === 4 && "Capital Base"}
                </h1>
                {step === 1 && (
                  <button 
                    onClick={fillSampleData}
                    className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg bg-[#10b981]/10 text-[#10b981] border border-[#10b981]/20 hover:bg-[#10b981]/20 transition-all active:scale-95"
                  >
                    🚀 Fill Demo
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

        <div className="min-h-[200px] flex-1 flex flex-col justify-center">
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
                  onChange={(e) => setFormData({...formData, age: Number(e.target.value)})}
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
                  onChange={(val) => setFormData({...formData, income: val})}
                />
              )}

              {step === 3 && (
                <RangeSlider 
                  label="Monthly Expenses"
                  icon={<Receipt size={14} />}
                  value={formData.expenses}
                  max={500000}
                  step={2000}
                  onChange={(val) => setFormData({...formData, expenses: val})}
                />
              )}

              {step === 4 && (
                <InputField 
                  label="Current Net Savings"
                  icon={<PiggyBank size={14} />}
                  type="number"
                  autoFocus
                  value={formData.savings}
                  onChange={(e) => setFormData({...formData, savings: Number(e.target.value)})}
                  placeholder="e.g. 50000"
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-16 flex gap-4">
          {step > 1 && (
            <Button 
              variant="secondary" 
              onClick={handleBack}
              icon={<ArrowLeft size={18} />}
              className="flex-1"
            >
              Back
            </Button>
          )}
          <Button 
            onClick={handleNext}
            loading={loading}
            icon={step === totalSteps ? <Sparkles size={18} /> : <ArrowRight size={18} />}
            className="flex-[2]"
          >
            {loading ? "Drafting Strategy..." : step === totalSteps ? "Generate Analysis" : "Continue"}
          </Button>
        </div>

        {/* Floating Context */}
        <div className="mt-12 p-6 bg-white/3 border border-white/5 rounded-2xl flex items-center gap-4">
          <div className="w-10 h-10 bg-[#10b981]/10 rounded-xl flex items-center justify-center text-[#10b981]">
            <Sparkles size={20} />
          </div>
          <p className="text-[11px] text-gray-400 font-medium leading-relaxed">
            {step === 1 && "This helps our AI benchmark your goals against your demographic peers."}
            {step === 2 && "We use your income to calculate high-yield investment potential."}
            {step === 3 && "Expenses are analyzed to identify savings leaks and optimization points."}
            {step === 4 && "Your savings base is the engine of your future compounding growth."}
          </p>
        </div>
      </Card>
      </div>
    </>
  );
};

export default Onboarding;
