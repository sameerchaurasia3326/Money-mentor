import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import { getFinancialDecision } from '../../services/api';
import { useFinance } from '../../context/FinanceContext';

/** Parse first amount from natural language (₹50k, 5L, 50000). */
function parsePurchaseAmount(text) {
  const raw = String(text || '').toLowerCase().replace(/,/g, '').trim();
  const m = raw.match(/(\d+(?:\.\d+)?)\s*(k|l|lac|lakh|cr|crore)?/i);
  if (!m) return null;
  let value = parseFloat(m[1]);
  const suffix = (m[2] || '').toLowerCase();
  const mult = {
    k: 1000,
    l: 100000,
    lac: 100000,
    lakh: 100000,
    cr: 10000000,
    crore: 10000000,
  };
  value *= mult[suffix] ?? 1;
  return Number.isFinite(value) ? value : null;
}

const CHIP_EXAMPLES = [
  { phrase: 'Phone', query: 'Can I buy a ₹50k phone?' },
  { phrase: 'Home reno', query: 'Can I buy a ₹5L home reno?' },
  { phrase: 'Watch', query: 'Can I buy a ₹10k watch?' },
];

function formatRunwayMonths(value) {
  if (value == null || !Number.isFinite(Number(value))) return '—';
  return `${Number(value).toFixed(1)} mo`;
}

const DecisionWidget = () => {
  const { formData, formatValue } = useFinance();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [errorText, setErrorText] = useState('');

  const handleConsult = async (e) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    const purchaseAmount = parsePurchaseAmount(query);
    if (purchaseAmount == null) {
      setErrorText('Could not read a purchase amount. Try e.g. ₹50k or 50000.');
      return;
    }

    setLoading(true);
    setErrorText('');
    // Total liquid bank balance only — never monthly surplus (income − expenses)
    const totalBankBalance = Number(formData.total_savings ?? formData.savings);
    const { data, error } = await getFinancialDecision({
      income: formData.income,
      expenses: formData.expenses,
      savings: totalBankBalance,
      debt: formData.debt ?? 0,
      purchase_amount: purchaseAmount,
    });
    if (!error) {
      setResult(data);
    } else {
      setResult(null);
      setErrorText(error);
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
            {CHIP_EXAMPLES.map(({ phrase, query: q }) => (
              <button
                key={phrase}
                type="button"
                onClick={() => setQuery(q)}
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-emerald-500/10 text-[10px] font-black uppercase tracking-wider text-gray-400 hover:text-emerald-400 transition-all border border-white/5"
              >
                {phrase}
              </button>
            ))}
          </div>

          {errorText && (
            <p className="text-xs font-bold text-rose-400">{errorText}</p>
          )}
        </div>

        <AnimatePresence mode="wait">
          {result && (() => {
            const rec           = result.recommendation;   // SAFE | MANAGEABLE | RISKY | NOT_RECOMMENDED
            const beforeRunway  = result.emergency_before ?? result.before_months;
            const afterRunway   = result.emergency_after  ?? result.after_months;
            const impact        = result.impact;
            const purchase      = result.purchase_amount;

            // ── Label config keyed by backend recommendation ────────────────
            const CONFIG = {
              SAFE: {
                label:      '✅ Safe',
                cardCls:    'bg-emerald-500/10 border-emerald-500/20',
                titleCls:   'text-emerald-400',
                icon:       <CheckCircle2 className="text-emerald-400 shrink-0" size={28} />,
              },
              MANAGEABLE: {
                label:      '⚠️ Manageable',
                cardCls:    'bg-yellow-500/10 border-yellow-500/20',
                titleCls:   'text-yellow-300',
                icon:       <AlertCircle className="text-yellow-400 shrink-0" size={28} />,
              },
              RISKY: {
                label:      '⚠️ Risky',
                cardCls:    'bg-orange-500/10 border-orange-500/20',
                titleCls:   'text-orange-400',
                icon:       <AlertCircle className="text-orange-400 shrink-0" size={28} />,
              },
              NOT_RECOMMENDED: {
                label:      '❌ Avoid',
                cardCls:    'bg-red-500/10 border-red-500/20',
                titleCls:   'text-red-400',
                icon:       <AlertCircle className="text-red-400 shrink-0" size={28} />,
              },
              INSUFFICIENT_DATA: {
                label:      'ℹ️ Insufficient Data',
                cardCls:    'bg-sky-500/10 border-sky-500/20',
                titleCls:   'text-sky-300',
                icon:       <AlertCircle className="text-sky-400 shrink-0" size={28} />,
              },
            };

            const cfg = CONFIG[rec] ?? CONFIG['INSUFFICIENT_DATA'];

            const impactColor =
              impact === 'Low'      ? 'text-emerald-400' :
              impact === 'Moderate' ? 'text-yellow-400'  :
              impact === 'High'     ? 'text-red-400'     : 'text-gray-400';

            return (
              <motion.div
                key={rec}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="md:w-1/3 w-full md:min-w-[280px]"
              >
                <div className={`p-6 rounded-3xl border ${cfg.cardCls}`}>

                  {/* ── Header ────────────────────────────────────────────── */}
                  <div className="flex items-center gap-3 mb-4">
                    {cfg.icon}
                    <div className="min-w-0">
                      <h4 className={`text-xl font-black uppercase tracking-tighter ${cfg.titleCls}`}>
                        {cfg.label}
                      </h4>
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-0.5">
                        Financial Decision Engine
                      </p>
                    </div>
                  </div>

                  {/* ── Low savings banner ────────────────────────────────── */}
                  {result.savings_warning && (
                    <p className="text-[11px] text-amber-200/95 bg-amber-500/15 border border-amber-500/25 rounded-xl px-3 py-2.5 mb-4 font-medium leading-snug">
                      <span className="font-black uppercase tracking-wide text-amber-400">⚠ Low savings — </span>
                      {result.savings_warning}
                    </p>
                  )}

                  {/* ── Runway stats ──────────────────────────────────────── */}
                  <dl className="space-y-3 mb-5 text-[11px]">
                    <div className="flex justify-between gap-4 border-b border-white/5 pb-2">
                      <dt className="font-bold uppercase tracking-widest text-gray-500 shrink-0">Emergency runway (before)</dt>
                      <dd className="font-black text-white tabular-nums text-right">{formatRunwayMonths(beforeRunway)}</dd>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-white/5 pb-2">
                      <dt className="font-bold uppercase tracking-widest text-gray-500 shrink-0">Emergency runway (after)</dt>
                      <dd className="font-black text-gray-200 tabular-nums text-right">{formatRunwayMonths(afterRunway)}</dd>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-white/5 pb-2">
                      <dt className="font-bold uppercase tracking-widest text-gray-500 shrink-0">Impact level</dt>
                      <dd className={`font-black uppercase tabular-nums text-right ${impactColor}`}>
                        {impact ?? '—'}
                      </dd>
                    </div>
                    {Number.isFinite(Number(purchase)) && (
                      <div className="flex justify-between gap-4">
                        <dt className="font-bold uppercase tracking-widest text-gray-500 shrink-0">Purchase analyzed</dt>
                        <dd className="font-black text-gray-200 tabular-nums text-right">{formatValue(Number(purchase))}</dd>
                      </div>
                    )}
                  </dl>

                  {/* ── Explanation ───────────────────────────────────────── */}
                  {result.explanation && (
                    <p className="text-sm text-gray-300 font-medium leading-relaxed mb-4">
                      {result.explanation}
                    </p>
                  )}

                  {/* ── Next step ─────────────────────────────────────────── */}
                  {result.next_step && (
                    <p className="text-xs text-white/80 font-semibold">
                      Next step:{' '}
                      <span className="text-emerald-300">{result.next_step}</span>
                    </p>
                  )}
                </div>
              </motion.div>
            );
          })()}
        </AnimatePresence>
      </div>
    </Card>
  );
};

export default DecisionWidget;

