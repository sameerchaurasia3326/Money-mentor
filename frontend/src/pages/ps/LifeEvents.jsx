import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, ArrowLeft } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import ProfileGate from '../../components/ps/ProfileGate';
import { postLifeEventAdvice } from '../../services/api';

const EVENTS = [
  { id: 'bonus', label: 'Bonus / variable pay' },
  { id: 'inheritance', label: 'Inheritance' },
  { id: 'marriage', label: 'Marriage' },
  { id: 'baby', label: 'New baby' },
  { id: 'job_change', label: 'Job change' },
  { id: 'other', label: 'Other' },
];

function LifeEventsForm() {
  const [eventType, setEventType] = useState('bonus');
  const [details, setDetails] = useState('');
  const [amount, setAmount] = useState('');
  const [advice, setAdvice] = useState('');
  const [loading, setLoading] = useState(false);

  const run = async () => {
    setLoading(true);
    setAdvice('');
    const { data, error } = await postLifeEventAdvice({
      event_type: eventType,
      details,
      amount_inr: amount ? Number(amount) : null,
    });
    setLoading(false);
    if (error) setAdvice(`Error: ${error}`);
    else setAdvice(data.advice || '');
  };

  return (
    <>
      <Card className="!p-8 space-y-6" hover={false}>
        <div>
          <label className="text-[10px] font-black uppercase text-gray-500 tracking-widest">Event</label>
          <select
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white"
          >
            {EVENTS.map((e) => (
              <option key={e.id} value={e.id} className="bg-black">{e.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-[10px] font-black uppercase text-gray-500 tracking-widest">Context</label>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={4}
            placeholder="e.g. ₹8L bonus post-tax, single earner, parents dependent…"
            className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600"
          />
        </div>
        <div>
          <label className="text-[10px] font-black uppercase text-gray-500 tracking-widest">Amount (₹ optional)</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-2 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white"
          />
        </div>
        <Button onClick={run} loading={loading} icon={<Sparkles size={18} />} className="w-full">
          Get AI plan
        </Button>
      </Card>
      {advice && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Card className="!p-8 border border-emerald-500/20" hover={false}>
            <p className="text-[10px] font-black uppercase text-emerald-500 mb-4 tracking-widest">Advisor output</p>
            <div className="text-sm text-gray-200 whitespace-pre-wrap leading-relaxed">{advice}</div>
          </Card>
        </motion.div>
      )}
    </>
  );
}

const LifeEvents = () => (
  <div className="max-w-3xl mx-auto py-8 space-y-8">
    <div className="flex items-center gap-4">
      <Link to="/dashboard" className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
        <ArrowLeft size={20} />
      </Link>
      <div>
        <h1 className="text-3xl font-black tracking-tighter flex items-center gap-3">
          <Sparkles className="text-violet-400" /> Life Event Advisor
        </h1>
        <p className="text-gray-500 text-sm mt-1">Tailored to your tax bracket, portfolio, and goals (India)</p>
      </div>
    </div>
    <ProfileGate>
      <LifeEventsForm />
    </ProfileGate>
  </div>
);

export default LifeEvents;
