import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ScanLine, ArrowLeft, Upload } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { uploadPortfolioXray } from '../../services/api';

const PortfolioXRay = () => {
  const [file, setFile] = useState(null);
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const run = async () => {
    setLoading(true);
    setErr('');
    const { data: d, error } = await uploadPortfolioXray(file);
    setLoading(false);
    if (error) setErr(error);
    else setData(d);
  };

  return (
    <div className="max-w-3xl mx-auto py-8 space-y-8">
      <div className="flex items-center gap-4">
        <Link to="/dashboard" className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-3xl font-black tracking-tighter flex items-center gap-3">
            <ScanLine className="text-emerald-400" /> MF Portfolio X-Ray
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            CAMS / KFintech CAS-style upload — demo reconstruction in &lt;10s (production: full statement parse)
          </p>
        </div>
      </div>

      <Card className="!p-8 space-y-6 border border-dashed border-white/20" hover={false}>
        <label className="flex flex-col items-center justify-center gap-3 cursor-pointer py-8 rounded-2xl bg-white/[0.02] hover:bg-white/[0.04] transition-colors">
          <Upload className="text-emerald-500" size={32} />
          <span className="text-xs font-black uppercase tracking-widest text-gray-400">
            {file ? file.name : 'Drop CAMS / KFintech PDF or choose file'}
          </span>
          <input
            type="file"
            accept=".pdf,.csv"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </label>
        <Button onClick={run} loading={loading} icon={<ScanLine size={18} />} className="w-full">
          Run X-Ray
        </Button>
        <p className="text-[10px] text-gray-600 text-center uppercase tracking-widest">
          Demo: filename containing “cams” or “kfintech” unlocks richer sample metrics
        </p>
      </Card>

      {err && <Card className="!p-6 border border-rose-500/30 text-rose-300 text-sm">{String(err)}</Card>}

      {data && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <Card className="!p-8 space-y-4" hover={false}>
            <p className="text-[10px] font-black uppercase text-emerald-500">Parsed in {data.parsed_in_seconds}s</p>
            {data.xirr_percent != null && (
              <p className="text-2xl font-black text-white">XIRR: {data.xirr_percent}%</p>
            )}
            <p className="text-sm text-gray-400">Expense ratio drag: {data.expense_ratio_drag_bps} bps</p>
            <p className="text-sm text-gray-400">{data.benchmark_gap}</p>
            <p className="text-xs text-gray-500">{data.note}</p>
          </Card>
          {data.overlap_warnings?.length > 0 && (
            <Card className="!p-6" hover={false}>
              <p className="text-[10px] font-black uppercase text-amber-500 mb-2">Overlap</p>
              <ul className="text-sm text-gray-300 space-y-2">
                {data.overlap_warnings.map((o, i) => (
                  <li key={i}>{o.pair} — {o.overlap_pct}% overlap</li>
                ))}
              </ul>
            </Card>
          )}
          <Card className="!p-6" hover={false}>
            <p className="text-[10px] font-black uppercase text-emerald-500 mb-2">Rebalancing</p>
            <ul className="text-sm text-gray-300 space-y-2 list-disc list-inside">
              {data.rebalancing_plan?.map((line, i) => <li key={i}>{line}</li>)}
            </ul>
          </Card>
        </motion.div>
      )}
    </div>
  );
};

export default PortfolioXRay;
