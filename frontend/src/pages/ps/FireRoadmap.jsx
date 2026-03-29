import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Flame, ArrowLeft, Calendar } from 'lucide-react';
import Card from '../../components/ui/Card';
import ProfileGate from '../../components/ps/ProfileGate';
import { getFireRoadmap } from '../../services/api';

function FireRoadmapContent() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ok = true;
    (async () => {
      const { data: d, error } = await getFireRoadmap();
      if (!ok) return;
      if (error) setErr(error);
      else setData(d);
      setLoading(false);
    })();
    return () => { ok = false; };
  }, []);

  if (loading) return <p className="text-gray-500 text-sm">Building roadmap…</p>;
  if (err) return <Card className="!p-6 border border-rose-500/20 text-rose-300 text-sm">{String(err)}</Card>;

  return (
    <div className="space-y-6">
      <Card className="!p-6 border border-emerald-500/20 bg-emerald-500/5" hover={false}>
        <p className="text-sm text-gray-300 leading-relaxed">{data?.summary}</p>
        <p className="text-[10px] text-gray-500 mt-3 uppercase tracking-widest">
          Emergency fund gap: {data?.emergency_fund_gap?.toLocaleString?.() ?? data?.emergency_fund_gap} {data?.currency}
        </p>
      </Card>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {data?.months?.map((m) => (
          <motion.div key={m.month} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: m.month * 0.02 }}>
            <Card className="!p-5 h-full border border-white/10" hover={false}>
              <div className="flex items-center gap-2 text-emerald-400 mb-3">
                <Calendar size={16} />
                <span className="text-[10px] font-black uppercase tracking-widest">Month {m.month}</span>
              </div>
              <p className="text-xs text-gray-500 mb-2">Phase: <span className="text-white font-bold">{m.phase}</span></p>
              <p className="text-sm font-black text-white mb-2">SIP: {m.sip_suggestion?.toLocaleString?.() ?? m.sip_suggestion}</p>
              <p className="text-[11px] text-gray-400 leading-relaxed">{m.asset_allocation_hint}</p>
              {m.tax_moves && <p className="text-[10px] text-amber-400 mt-2">{m.tax_moves}</p>}
              {m.insurance_review && <p className="text-[10px] text-blue-400 mt-1">{m.insurance_review}</p>}
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

const FireRoadmap = () => (
  <div className="max-w-5xl mx-auto py-8 space-y-8">
    <div className="flex items-center gap-4">
      <Link to="/dashboard" className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
        <ArrowLeft size={20} />
      </Link>
      <div>
        <h1 className="text-3xl font-black tracking-tighter flex items-center gap-3">
          <Flame className="text-orange-400" /> FIRE Path Planner
        </h1>
        <p className="text-gray-500 text-sm mt-1">Month-by-month roadmap: SIP, allocation, insurance checks, tax moves, emergency targets</p>
      </div>
    </div>
    <ProfileGate requireCompletedAnalysis>
      <FireRoadmapContent />
    </ProfileGate>
  </div>
);

export default FireRoadmap;
