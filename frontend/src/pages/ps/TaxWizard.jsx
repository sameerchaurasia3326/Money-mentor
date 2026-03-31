import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Receipt, ArrowLeft } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { postTaxCompare } from '../../services/api';
import { useFinance } from '../../context/FinanceContext';

const TaxWizard = () => {
  const { formData } = useFinance();
  const [gross, setGross] = useState(1200000);
  const [c80, setC80] = useState(150000);
  const [d80, setD80] = useState(25000);
  const [hra, setHra] = useState(0);
  const [nps, setNps] = useState(50000);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  // Sync gross annual whenever user profile data arrives from API
  useEffect(() => {
    if (formData.income && formData.income > 0) {
      setGross(Math.round(formData.income * 12));
    }
  }, [formData.income]);

  const run = async () => {
    setLoading(true);
    const { data, error } = await postTaxCompare({
      gross_annual: Number(gross),
      deduction_80c: Number(c80),
      deduction_80d: Number(d80),
      hra_exempt: Number(hra),
      nps_80ccd: Number(nps),
    });
    setLoading(false);
    if (error) setResult({ error });
    else setResult(data);
  };

  return (
    <div className="max-w-3xl mx-auto py-8 space-y-8">
      <div className="flex items-center gap-4">
        <Link to="/dashboard" className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-3xl font-black tracking-tighter flex items-center gap-3">
            <Receipt className="text-amber-400" /> Tax Wizard
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Manual salary structure (Form 16 upload can be added with OCR). Old vs new regime — illustrative slabs.
          </p>
        </div>
      </div>

      <Card className="!p-8 space-y-5" hover={false}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Gross annual (₹)" value={gross} onChange={setGross} />
          <Field label="80C claimed (₹)" value={c80} onChange={setC80} />
          <Field label="80D (health) (₹)" value={d80} onChange={setD80} />
          <Field label="HRA exempt est. (₹)" value={hra} onChange={setHra} />
          <Field label="NPS 80CCD(1B) (₹)" value={nps} onChange={setNps} />
        </div>
        <Button onClick={run} loading={loading} className="w-full">Compare regimes</Button>
      </Card>

      {result?.error && (
        <Card className="!p-6 border border-rose-500/30 text-rose-300 text-sm">{String(result.error)}</Card>
      )}

      {result && !result.error && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <Card className="!p-8 border border-emerald-500/20" hover={false}>
            <p className="text-[10px] font-black uppercase text-emerald-500 mb-4">Comparison (pre-cess demo)</p>
            <div className="grid sm:grid-cols-2 gap-6 text-sm">
              <div>
                <p className="text-gray-500 text-[10px] uppercase font-black mb-1">Old regime tax</p>
                <p className="text-2xl font-black text-white">₹ {result.tax_old_regime_estimate?.toLocaleString?.()}</p>
                <p className="text-xs text-gray-500 mt-1">Taxable: ₹ {result.taxable_old_regime?.toLocaleString?.()}</p>
              </div>
              <div>
                <p className="text-gray-500 text-[10px] uppercase font-black mb-1">New regime tax</p>
                <p className="text-2xl font-black text-white">₹ {result.tax_new_regime_estimate?.toLocaleString?.()}</p>
                <p className="text-xs text-gray-500 mt-1">Taxable: ₹ {result.taxable_new_regime?.toLocaleString?.()}</p>
              </div>
            </div>
            <p className="mt-6 text-emerald-400 font-black text-sm uppercase tracking-tight">
              Likely better: {result.likely_better?.replace('_', ' ')} · Δ ~ ₹ {result.approx_annual_difference?.toLocaleString?.()}
            </p>
            <p className="text-[10px] text-gray-500 mt-4">{result.disclaimer}</p>
          </Card>
          <Card className="!p-6" hover={false}>
            <p className="text-[10px] font-black uppercase text-gray-500 mb-3">Ranked tax-saving moves</p>
            <ul className="space-y-2">
              {result.ranked_tax_saving_moves?.map((x) => (
                <li key={x.rank} className="text-sm text-gray-300">
                  <span className="text-emerald-400 font-black mr-2">{x.rank}.</span>
                  {x.instrument} — {x.max_benefit}
                </li>
              ))}
            </ul>
          </Card>
        </motion.div>
      )}
    </div>
  );
};

function Field({ label, value, onChange }) {
  return (
    <div>
      <label className="text-[10px] font-black uppercase text-gray-500 tracking-widest">{label}</label>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white"
      />
    </div>
  );
}

export default TaxWizard;
