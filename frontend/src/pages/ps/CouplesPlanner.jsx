import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, ArrowLeft } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { postCouplesPlan } from '../../services/api';
import { useFinance } from '../../context/FinanceContext';

const CouplesPlanner = () => {
  const { formData } = useFinance();
  const [a, setA] = useState(120000);
  const [b, setB] = useState(90000);
  const [rent, setRent] = useState(25000);
  const [hraA, setHraA] = useState(40000);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  // Sync Partner A income whenever user profile data arrives from API
  useEffect(() => {
    if (formData.income && formData.income > 0) {
      setA(formData.income);
    }
  }, [formData.income]);

  const run = async () => {
    setLoading(true);
    const { data, error } = await postCouplesPlan({
      income_a: Number(a),
      income_b: Number(b),
      monthly_rent: Number(rent),
      hra_received_a: Number(hraA),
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
            <Users className="text-cyan-400" /> Couple&apos;s Money Planner
          </h1>
          <p className="text-gray-500 text-sm mt-1">Joint incomes, HRA, NPS, SIP split, insurance notes</p>
        </div>
      </div>

      <Card className="!p-8 space-y-5" hover={false}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Partner A — monthly income (₹)" value={a} onChange={setA} />
          <Field label="Partner B — monthly income (₹)" value={b} onChange={setB} />
          <Field label="Monthly rent paid (₹)" value={rent} onChange={setRent} />
          <Field label="HRA received (A) annual (₹)" value={hraA} onChange={setHraA} />
        </div>
        <Button onClick={run} loading={loading} className="w-full">Optimize hints</Button>
      </Card>

      {result?.error && (
        <Card className="!p-6 border border-rose-500/30 text-rose-300 text-sm">{String(result.error)}</Card>
      )}

      {result && !result.error && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <Card className="!p-8 space-y-4 border border-cyan-500/20" hover={false}>
            <p className="text-sm text-gray-300">
              <span className="text-white font-black">Combined monthly income:</span>{' '}
              ₹ {result.combined_monthly_income?.toLocaleString?.()}
            </p>
            <p className="text-sm text-gray-400 leading-relaxed">{result.hra_notes}</p>
            <p className="text-sm text-gray-400">{result.nps_matching}</p>
            <div className="text-sm">
              <p className="text-[10px] font-black uppercase text-gray-500 mb-1">SIP split (%)</p>
              <p className="text-white">
                A: {result.sip_split_for_tax_efficiency?.partner_a_pct}% · B: {result.sip_split_for_tax_efficiency?.partner_b_pct}%
              </p>
            </div>
            <p className="text-sm text-gray-400">{result.joint_vs_individual_insurance}</p>
            <p className="text-xs text-gray-500">{result.combined_net_worth_tracker}</p>
          </Card>
        </motion.div>
      )}
    </div>
  );
}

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

export default CouplesPlanner;
