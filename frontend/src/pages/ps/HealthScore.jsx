import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { Activity, ArrowLeft } from 'lucide-react';
import Card from '../../components/ui/Card';
import ProfileGate from '../../components/ps/ProfileGate';
import { getHealthDimensions } from '../../services/api';

const LABELS = {
  emergency_preparedness: 'Emergency',
  insurance_coverage: 'Insurance',
  investment_diversification: 'Diversification',
  debt_health: 'Debt',
  tax_efficiency: 'Tax',
  retirement_readiness: 'Retirement',
};

function HealthScoreContent() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ok = true;
    (async () => {
      const { data: d, error } = await getHealthDimensions();
      if (!ok) return;
      if (error) setErr(error);
      else setData(d);
      setLoading(false);
    })();
    return () => { ok = false; };
  }, []);

  const chartData = data?.dimensions
    ? Object.entries(data.dimensions).map(([k, v]) => ({
        dimension: LABELS[k] || k,
        score: v,
        full: 100,
      }))
    : [];

  if (loading) return <p className="text-gray-500 text-sm">Loading dimensions…</p>;
  if (err) return <Card className="!p-6 border border-rose-500/20 text-rose-300 text-sm">{String(err)}</Card>;

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="grid lg:grid-cols-2 gap-8">
      <Card className="!p-8 min-h-[380px]" hover={false}>
        <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500 mb-6">Wellness radar</p>
        <div className="h-[320px]">
          <ResponsiveContainer>
            <RadarChart data={chartData}>
              <PolarGrid stroke="rgba(255,255,255,0.1)" />
              <PolarAngleAxis dataKey="dimension" tick={{ fill: '#9ca3af', fontSize: 10 }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#6b7280', fontSize: 9 }} />
              <Radar name="Score" dataKey="score" stroke="#10b981" fill="#10b981" fillOpacity={0.35} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card className="!p-8 space-y-6" hover={false}>
        <div>
          <p className="text-[10px] font-black uppercase text-gray-500">Overall score</p>
          <p className="text-5xl font-black text-white">{data?.overall}</p>
        </div>
        <ul className="space-y-3">
          {Object.entries(data?.dimensions || {}).map(([k, v]) => (
            <li key={k} className="flex justify-between text-sm border-b border-white/5 pb-2">
              <span className="text-gray-400">{LABELS[k] || k}</span>
              <span className="font-black text-emerald-400">{v}</span>
            </li>
          ))}
        </ul>
        {data?.notes?.map((n, i) => (
          <p key={i} className="text-[11px] text-gray-500 leading-relaxed">{n}</p>
        ))}
      </Card>
    </motion.div>
  );
}

const HealthScore = () => (
  <div className="max-w-5xl mx-auto py-8 space-y-8">
    <div className="flex items-center gap-4">
      <Link to="/dashboard" className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
        <ArrowLeft size={20} />
      </Link>
      <div>
        <h1 className="text-3xl font-black tracking-tighter flex items-center gap-3">
          <Activity className="text-emerald-400" /> Money Health Score
        </h1>
        <p className="text-gray-500 text-sm mt-1">Six dimensions · ~5 min onboarding on Dashboard</p>
      </div>
    </div>
    <ProfileGate>
      <HealthScoreContent />
    </ProfileGate>
  </div>
);

export default HealthScore;
