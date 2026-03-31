import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useFinance } from '../context/FinanceContext';
import { motion } from 'framer-motion';
import { CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, XAxis, YAxis } from 'recharts';
import {
  TrendingUp, ShieldAlert, Target, ArrowUpRight, Zap,
  ShieldCheck, AlertTriangle, Download, Briefcase, Sparkles,
  Activity, Flame, Receipt, Users, ScanLine,
} from 'lucide-react';
import Card from '../components/ui/Card';
import { DashboardSkeleton } from '../components/ui/Skeleton';
import DecisionWidget from '../components/dashboard/DecisionWidget';
import AIMentorPanel from '../components/dashboard/AIMentorPanel';
import ProfileSetupPanel from '../components/dashboard/ProfileSetupPanel';

const Dashboard = () => {
  const { analysisResult, formatValue, formData, loading, analysisStatus } = useFinance();

  const chartData = useMemo(() => {
    if (!analysisResult) return [];
    const data = [];
    let currentWealth = formData.savings;
    const monthlySip = analysisResult.investment_recommendation.monthly_sip;
    const annualReturn = 0.12;

    for (let i = 0; i <= 30; i++) {
      data.push({
        year: 2024 + i,
        wealth: Math.round(currentWealth),
      });
      currentWealth = (currentWealth + (monthlySip * 12)) * (1 + annualReturn);
    }
    return data;
  }, [analysisResult, formData.savings]);

  if (loading && analysisStatus === null) {
    return <DashboardSkeleton />;
  }

  const showFullDashboard = analysisStatus === 'COMPLETED' && analysisResult;
  const mentorLocked = analysisStatus === 'NO_PROFILE';

  let emergencyMonths = 0;
  let emergencyProgress = 0;
  let scoreColor = 'emerald';
  let retireAgeLabel = '—';
  const rateDelta = analysisResult?.impact_metrics?.savings_rate_improvement;

  if (showFullDashboard) {
    emergencyMonths = Math.floor(formData.savings / formData.expenses) || 0;
    emergencyProgress = Math.min((emergencyMonths / 6) * 100, 100);
    scoreColor = analysisResult.health_score > 70 ? 'emerald' : analysisResult.health_score > 40 ? 'amber' : 'rose';
    const ytf = analysisResult.fire_status?.years_to_fire;
    retireAgeLabel = Number.isFinite(ytf) ? `${Number(formData.age) + Number(ytf)}` : '—';
  }

  return (
    <div className="flex flex-col xl:flex-row gap-6 py-6 xl:items-start">
      <div className="flex-1 min-w-0 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-4xl font-black tracking-tighter mb-2">
              Finance <span className="text-[#10b981]">Intelligence</span>
            </h1>
            <p className="text-gray-400 font-medium tracking-wide">
              Complete your profile on the left, then explore projections. Ask the AI mentor anytime on the right.
            </p>
          </div>
          {showFullDashboard && (
            <button
              type="button"
              className="px-6 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl flex items-center gap-3 text-xs font-black uppercase tracking-widest transition-all"
            >
              <Download size={16} /> Export PDF
            </button>
          )}
        </div>

        <Card className="!p-5 border border-emerald-500/15 bg-gradient-to-r from-emerald-500/5 to-transparent" hover={false}>
          <p className="text-[10px] font-black uppercase text-emerald-500 mb-3 tracking-[0.2em]">Problem statement toolkit (India)</p>
          <div className="flex flex-wrap gap-2">
            {[
              { to: '/health', label: 'Money Health (6D)', Icon: Activity },
              { to: '/fire-roadmap', label: 'FIRE roadmap', Icon: Flame },
              { to: '/life-events', label: 'Life events', Icon: Sparkles },
              { to: '/tax', label: 'Tax wizard', Icon: Receipt },
              { to: '/couples', label: 'Couples', Icon: Users },
              { to: '/portfolio-xray', label: 'MF X-Ray', Icon: ScanLine },
            ].map(({ to, label, Icon }) => (
              <Link
                key={to}
                to={to}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest text-gray-300 hover:text-emerald-400 hover:border-emerald-500/30 transition-all"
              >
                <Icon size={14} /> {label}
              </Link>
            ))}
          </div>
        </Card>

        <ProfileSetupPanel />

        {showFullDashboard && (
          <>
            {formData.expenses >= formData.income && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-6 bg-rose-500/10 border border-rose-500/20 rounded-3xl flex items-center gap-6"
              >
                <div className="w-12 h-12 bg-rose-500/20 rounded-2xl flex items-center justify-center text-rose-500 shrink-0">
                  <ShieldAlert size={28} />
                </div>
                <div>
                  <h3 className="text-lg font-black uppercase tracking-tighter text-rose-400">Survival Alert: Negative Cash Flow</h3>
                  <p className="text-xs text-gray-400 font-medium leading-relaxed">
                    Your monthly expenses ({formatValue(formData.expenses)}) exceed your income ({formatValue(formData.income)}).
                    The AI has switched to <span className="text-white font-black italic">Survival Mode</span> to prioritize debt mitigation.
                  </p>
                </div>
              </motion.div>
            )}

            {formData.savings === 0 && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-6 bg-amber-500/10 border border-amber-500/20 rounded-3xl flex items-center gap-6"
              >
                <div className="w-12 h-12 bg-amber-500/20 rounded-2xl flex items-center justify-center text-amber-500 shrink-0">
                  <AlertTriangle size={28} />
                </div>
                <div>
                  <h3 className="text-lg font-black uppercase tracking-tighter text-amber-400">Zero-Base Detected</h3>
                  <p className="text-xs text-gray-400 font-medium leading-relaxed">
                    You currently have no liquid capital. The AI recommends building a <span className="text-white font-black italic">Starter Emergency Fund</span> before initiating any long-term SIP.
                  </p>
                </div>
              </motion.div>
            )}

            <motion.div
              variants={{
                hidden: { opacity: 0 },
                show: {
                  opacity: 1,
                  transition: { staggerChildren: 0.1 },
                },
              }}
              initial="hidden"
              animate="show"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              <Card className="flex flex-col items-center justify-center text-center !py-10">
                <div className="relative w-32 h-32 flex items-center justify-center mb-6">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-white/5" />
                    <circle
                      cx="64"
                      cy="64"
                      r="58"
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="transparent"
                      strokeDasharray={364.4}
                      strokeDashoffset={364.4 * (1 - analysisResult.health_score / 100)}
                      className={`text-${scoreColor}-400 transition-all duration-1000`}
                    />
                  </svg>
                  <span className="absolute text-4xl font-black">{analysisResult.health_score}</span>
                </div>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-500 mb-2">Health Score</p>
                <div className="flex flex-col gap-2">
                  <div className={`px-4 py-1.5 rounded-full bg-${scoreColor}-400/10 border border-${scoreColor}-400/20 text-[10px] font-black uppercase text-${scoreColor}-400 text-center`}>
                    {analysisResult.health_score > 70 ? 'Excellent' : analysisResult.health_score > 40 ? 'Moderate' : 'Critical'} status
                  </div>
                  <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest text-center">
                    Ahead of <span className="text-emerald-400">60%</span> of users
                  </p>
                </div>
              </Card>

              <Card className="lg:col-span-2 space-y-8 !p-10 hover:shadow-[0_0_40px_rgba(16,185,129,0.05)] transition-all duration-500">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-black uppercase tracking-tighter flex items-center gap-3">
                    <Target size={24} className="text-[#10b981]" /> FIRE Strategy
                  </h3>
                  <span className="text-[10px] font-black uppercase px-3 py-1 bg-white/5 rounded-lg text-emerald-400 border border-emerald-500/20">Live plan</span>
                </div>

                <div className="grid grid-cols-3 gap-8">
                  <div className="space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Monthly SIP</p>
                    <p className="text-xl font-black text-white">{formatValue(analysisResult.investment_recommendation.monthly_sip)}</p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Retire age</p>
                    <p className="text-xl font-black text-white">{retireAgeLabel}</p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Target Wealth</p>
                    <p className="text-xl font-black text-[#10b981]">{formatValue(formData.expenses * 300)}</p>
                  </div>
                </div>

                <div className="p-4 bg-emerald-400/5 border border-emerald-400/10 rounded-2xl flex items-center gap-4 group cursor-default">
                  <Zap size={20} className="text-emerald-400 shrink-0 group-hover:scale-125 transition-transform duration-500" />
                  <p className="text-xs text-gray-300 font-medium leading-relaxed">
                    Your strategy is focused on <span className="text-white font-bold">Equity Compounding</span> with a 12% annual target.
                  </p>
                </div>
              </Card>

              <Card className="flex flex-col justify-between !p-8 hover:shadow-[0_0_40px_rgba(59,130,246,0.05)] transition-all duration-500">
                <div className="space-y-6">
                  <div className="flex items-center gap-3 text-blue-400">
                    <ShieldCheck size={24} />
                    <h3 className="text-lg font-black uppercase tracking-tighter text-white">Safety Net</h3>
                  </div>
                  <div className="space-y-2">
                    <p className="text-3xl font-black text-white">{emergencyMonths} Months</p>
                    <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">Runway coverage</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${emergencyProgress}%` }}
                      transition={{ duration: 1.5, ease: 'easeOut' }}
                      className="h-full bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.6)]"
                    />
                  </div>
                  <div className="flex justify-between text-[8px] font-black uppercase tracking-widest text-gray-500">
                    <span>0M</span>
                    <span>Target 6M</span>
                  </div>
                </div>
              </Card>
            </motion.div>

            {/* ── Your Financial Profile Summary ───────────────────────────── */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="!p-8" hover={false}>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-black uppercase tracking-tighter flex items-center gap-3">
                    <Briefcase size={20} className="text-emerald-400" />
                    Your Financial Profile
                  </h3>
                  <span className="text-[10px] font-black uppercase px-3 py-1 bg-emerald-500/10 rounded-lg text-emerald-400 border border-emerald-500/20">
                    Live data
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                  {[
                    {
                      label: 'Monthly Income',
                      value: formatValue(formData.income),
                      color: 'text-emerald-400',
                      bg: 'bg-emerald-500/10 border-emerald-500/20',
                    },
                    {
                      label: 'Monthly Expenses',
                      value: formatValue(formData.expenses),
                      color: 'text-rose-400',
                      bg: 'bg-rose-500/10 border-rose-500/20',
                    },
                    {
                      label: 'Monthly Surplus',
                      value: formatValue(Math.max(0, formData.income - formData.expenses)),
                      color: formData.income > formData.expenses ? 'text-emerald-400' : 'text-rose-400',
                      bg: formData.income > formData.expenses
                        ? 'bg-emerald-500/10 border-emerald-500/20'
                        : 'bg-rose-500/10 border-rose-500/20',
                    },
                    {
                      label: 'Total Savings',
                      value: formatValue(formData.savings || formData.total_savings || 0),
                      color: 'text-blue-400',
                      bg: 'bg-blue-500/10 border-blue-500/20',
                    },
                    {
                      label: 'Debt',
                      value: formatValue(formData.debt || 0),
                      color: formData.debt > 0 ? 'text-amber-400' : 'text-gray-400',
                      bg: formData.debt > 0
                        ? 'bg-amber-500/10 border-amber-500/20'
                        : 'bg-white/5 border-white/10',
                    },
                    {
                      label: 'Age',
                      value: formData.age ? `${formData.age} yrs` : '—',
                      color: 'text-purple-400',
                      bg: 'bg-purple-500/10 border-purple-500/20',
                    },
                  ].map(({ label, value, color, bg }) => (
                    <div key={label} className={`p-4 rounded-2xl border ${bg} flex flex-col gap-1`}>
                      <p className="text-[9px] font-black uppercase tracking-widest text-gray-500">{label}</p>
                      <p className={`text-base font-black ${color} tabular-nums`}>{value}</p>
                    </div>
                  ))}
                </div>
              </Card>
            </motion.div>

            <div className="mb-4">
              <DecisionWidget />
            </div>


            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <Card className="lg:col-span-2 !p-10 hover:shadow-[0_0_50px_rgba(16,185,129,0.03)] transition-all duration-500" hover={false}>
                <div className="flex items-center justify-between mb-12">
                  <div>
                    <h2 className="text-2xl font-black uppercase tracking-tighter mb-1">Growth Forecast</h2>
                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">30-Year Compounding Analysis</p>
                  </div>
                  <div className="flex gap-4">
                    <ChartLegend color="bg-[#10b981]" label="Aggressive" />
                    <ChartLegend color="bg-white/20" label="Moderate" />
                  </div>
                </div>
                <div className="h-[350px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorWealth" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                      <XAxis dataKey="year" stroke="#4b5563" fontSize={10} tickLine={false} axisLine={false} dy={20} />
                      <YAxis hide />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)' }}
                        itemStyle={{ fontWeight: '900', color: '#fff' }}
                        cursor={{ stroke: '#10b981', strokeWidth: 2, strokeDasharray: '5 5' }}
                        formatter={(val) => formatValue(val)}
                      />
                      <Area
                        type="monotone"
                        dataKey="wealth"
                        stroke="#10b981"
                        strokeWidth={4}
                        fillOpacity={1}
                        fill="url(#colorWealth)"
                        animationDuration={2500}
                        animationBegin={500}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <div className="space-y-8 flex flex-col">
                <Card className="!p-8 flex-1">
                  <h3 className="text-lg font-black uppercase tracking-tighter flex items-center gap-3 mb-8">
                    <Sparkles size={20} className="text-amber-400" /> Strategic Actions
                  </h3>

                  <div className="space-y-6">
                    <ActionItem
                      icon={<ArrowUpRight size={14} />}
                      title="SIP Booster"
                      desc={`Increase monthly SIP to ${formatValue(analysisResult.investment_recommendation.monthly_sip * 1.2)}`}
                      impact="+4Y FIRE"
                    />
                    <ActionItem
                      icon={<AlertTriangle size={14} />}
                      title="Risk Hedge"
                      desc="Reallocate 10% to Debt for emergency stability"
                      impact="Safety First"
                    />
                    <ActionItem
                      icon={<Briefcase size={14} />}
                      title="Tax Engine"
                      desc="Utilize 80C instruments to save yearly taxes"
                      impact="Max Savings"
                    />
                  </div>
                </Card>

                <Card className="!p-8 bg-[#10b981]/10 border-[#10b981]/20 shadow-[0_0_50px_rgba(16,185,129,0.1)]">
                  <h3 className="text-xs font-black uppercase tracking-widest text-[#10b981] mb-6 flex items-center gap-2">
                    <TrendingUp size={14} /> Total Impact Summary
                  </h3>

                  <div className="space-y-8">
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Annual Savings Growth</p>
                      <motion.h4 initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="text-3xl font-black text-white">
                        +{formatValue(analysisResult.impact_metrics?.annual_savings_improvement || 0)}
                      </motion.h4>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <p className="text-[8px] font-black uppercase tracking-widest text-gray-500">30Y Projection</p>
                        <p className="text-lg font-black text-[#10b981]">{formatValue(analysisResult.impact_metrics?.projected_wealth_30y || 0)}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[8px] font-black uppercase tracking-widest text-gray-500">Savings Rate Δ</p>
                        <p className="text-lg font-black text-emerald-400">
                          +{rateDelta != null ? Number(rateDelta).toFixed(1) : '0.0'}%
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-[#10b981]/10">
                      <p className="text-[9px] text-[#10b981] font-bold uppercase tracking-widest">
                        Personalized plan active • {analysisResult.investment_recommendation.strategy_type} Strategy
                      </p>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </>
        )}
      </div>

      <aside className="w-full xl:w-[min(440px,100%)] shrink-0 xl:sticky xl:top-24 self-start">
        <AIMentorPanel locked={mentorLocked} />
      </aside>
    </div>
  );
};

const ChartLegend = ({ color, label }) => (
  <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-400">
    <div className={`w-2 h-2 rounded-full ${color}`} /> {label}
  </div>
);

const ActionItem = ({ icon, title, desc, impact }) => (
  <div className="space-y-2 group cursor-pointer">
    <div className="flex justify-between items-center">
      <p className="text-[10px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-2">
        {icon} {title}
      </p>
      <span className="text-[8px] font-black bg-white/10 px-2 py-0.5 rounded text-white group-hover:bg-[#10b981] group-hover:text-black transition-colors">{impact}</span>
    </div>
    <p className="text-xs text-gray-300 font-medium leading-relaxed">{desc}</p>
  </div>
);

export default Dashboard;
