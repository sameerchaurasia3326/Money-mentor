import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, CheckCircle2, AlertCircle, Sparkles, ArrowRight } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import { getFinancialDecision } from '../../services/api';

const DecisionWidget = () => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleConsult = async (e) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;
    
    setLoading(true);
    const { data, error } = await getFinancialDecision(query);
    if (!error) {
      setResult(data);
    }
    setLoading(false);
  };

  return (
    <Card className="col-span-full relative overflow-hidden group">
      <div className="flex flex-col md:flex-row gap-8 items-start">
        <div className="flex-1 space-y-6 w-full">
          <div className="space-y-2">
            <h3 className="text-2xl font-black uppercase tracking-tighter flex items-center gap-2">
              <Sparkles className="text-amber-400" size={24} /> Financial Decision Engine
            </h3>
            <p className="text-gray-400 text-sm font-medium">Verify any purchase against your safety net in seconds.</p>
          </div>

          <form onSubmit={handleConsult} className="relative group">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Can I afford a ₹1L vacation?"
              className="w-full bg-white/5 border border-white/10 rounded-2xl h-16 pl-14 pr-32 text-white font-bold placeholder:text-gray-600 focus:ring-2 focus:ring-emerald-500/50 transition-all outline-none"
            />
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500" size={24} />
            <div className="absolute right-2 top-2 bottom-2">
              <Button 
                type="submit"
                loading={loading}
                className="h-full !rounded-xl !px-6"
              >
                Analyze
              </Button>
            </div>
          </form>

          <div className="flex flex-wrap gap-2">
            {["₹50k Phone", "₹5L Home Reno", "₹10k Watch"].map(item => (
              <button
                key={item}
                onClick={() => { setQuery(`Can I buy a ${item}?`); }}
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-emerald-500/10 text-[10px] font-black uppercase tracking-wider text-gray-400 hover:text-emerald-400 transition-all border border-white/5"
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {result && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="md:w-1/3 w-full"
            >
              <div className={`p-6 rounded-3xl border ${
                result.decision === 'Affordable' 
                  ? 'bg-emerald-500/10 border-emerald-500/20' 
                  : 'bg-red-500/10 border-red-500/20'
              }`}>
                <div className="flex items-center gap-3 mb-4">
                  {result.decision === 'Affordable' 
                    ? <CheckCircle2 className="text-emerald-500" size={28} />
                    : <AlertCircle className="text-red-500" size={28} />
                  }
                  <h4 className={`text-xl font-black uppercase tracking-tighter ${
                    result.decision === 'Affordable' ? 'text-emerald-400' : 'text-red-400'
                  }`}>
                    {result.decision}
                  </h4>
                </div>
                <p className="text-sm text-gray-300 font-medium leading-relaxed mb-6">
                  {result.reason}
                </p>
                <div className="pt-4 border-t border-white/10">
                  <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-gray-500">
                    <span>Impact on Safety Net</span>
                    <span className={result.decision === 'Affordable' ? 'text-emerald-500' : 'text-red-500'}>
                      {result.impact.emergency_fund_status}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Card>
  );
};

export default DecisionWidget;
