import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Sparkles, Bot, User, Loader2, MessageSquare } from 'lucide-react';
import { chatWithMentor } from '../../services/api';
import { useFinance } from '../../context/FinanceContext';
import Card from '../ui/Card';

const QUICK_PROMPTS = [
  "Can I afford a car?",
  "How much should I invest?",
  "Am I on track to retire early?",
  "How can I reduce my expenses?",
];

const AIMentorPanel = ({ locked = false }) => {
  const { formData, currency, analysisStatus, analysisResult } = useFinance();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const buildChatContext = () => ({
    form_snapshot: {
      age: formData.age,
      income: formData.income,
      expenses: formData.expenses,
      savings: formData.savings,
      debt: formData.debt ?? 0,
      financial_goals: formData.financial_goals,
      currency: currency?.code,
    },
    analysis_status: analysisStatus,
    analysis_snapshot: analysisResult
      ? {
          health_score: analysisResult.health_score,
          fire_status: analysisResult.fire_status,
          investment_recommendation: analysisResult.investment_recommendation,
          summary: analysisResult.summary,
          affordability: analysisResult.affordability,
        }
      : null,
  });

  const sendMessage = async (text) => {
    const question = text || input.trim();
    if (!question || loading || locked) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: question }]);
    setLoading(true);

    const { data, error } = await chatWithMentor(question, buildChatContext());
    setLoading(false);

    if (error) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: '⚠️ Failed to get a response. Please try again.', isError: true },
      ]);
    } else {
      setMessages((prev) => [...prev, { role: 'assistant', text: data.response }]);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <Card className="!p-0 overflow-hidden border border-white/10" hover={false}>
      {locked && (
        <div className="px-6 py-4 bg-amber-500/10 border-b border-amber-500/20 text-[11px] font-bold text-amber-200/90 text-center uppercase tracking-widest">
          Complete your profile (left) to unlock personalized AI answers
        </div>
      )}
      {/* Header */}
      <div className="flex items-center gap-4 px-8 py-6 border-b border-white/5 bg-white/2">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <Sparkles size={18} className="text-black" />
        </div>
        <div>
          <h2 className="text-base font-black uppercase tracking-tighter">AI Mentor</h2>
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Personalized financial intelligence</p>
        </div>
        <div className="ml-auto flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Live</span>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2 px-8 pt-5 pb-3">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            onClick={() => sendMessage(prompt)}
            disabled={loading || locked}
            className="px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest
              bg-white/5 hover:bg-emerald-500/10 border border-white/10 hover:border-emerald-500/30
              text-gray-400 hover:text-emerald-400 transition-all duration-200 active:scale-95
              disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Message Area */}
      <div className="h-72 overflow-y-auto px-8 py-4 space-y-4 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10">
        <AnimatePresence initial={false}>
          {messages.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center h-full gap-3 text-center pt-8"
            >
              <MessageSquare size={32} className="text-white/10" />
              <p className="text-xs text-gray-600 font-bold uppercase tracking-widest">
                Ask anything about your finances
              </p>
            </motion.div>
          )}

          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center shrink-0 mt-0.5 shadow-md shadow-emerald-500/20">
                  <Bot size={14} className="text-black" />
                </div>
              )}
              <div
                className={`max-w-[80%] px-5 py-3.5 rounded-2xl text-sm font-medium leading-relaxed
                  ${msg.role === 'user'
                    ? 'bg-emerald-500/15 border border-emerald-500/20 text-white rounded-br-sm'
                    : msg.isError
                      ? 'bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-bl-sm'
                      : 'bg-white/5 border border-white/10 text-gray-200 rounded-bl-sm'
                  }`}
              >
                {msg.text}
              </div>
              {msg.role === 'user' && (
                <div className="w-7 h-7 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  <User size={14} className="text-gray-400" />
                </div>
              )}
            </motion.div>
          ))}

          {loading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-3 justify-start"
            >
              <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/20">
                <Bot size={14} className="text-black" />
              </div>
              <div className="px-5 py-3.5 rounded-2xl rounded-bl-sm bg-white/5 border border-white/10 flex items-center gap-2">
                <Loader2 size={14} className="text-emerald-400 animate-spin" />
                <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Thinking...</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      {/* Input Area */}
      <div className="px-8 pb-6 pt-3 border-t border-white/5">
        <div className="flex gap-3 items-end">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={loading || locked}
            placeholder={locked ? 'Save your profile first…' : 'Ask your AI mentor anything...'}
            rows={1}
            className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-5 py-3.5 text-sm text-white
              placeholder-gray-600 resize-none focus:outline-none focus:ring-1 focus:ring-emerald-500/50
              focus:border-emerald-500/30 transition-all duration-200 disabled:opacity-50 leading-relaxed
              scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10"
            style={{ maxHeight: '120px' }}
            onInput={(e) => {
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
            }}
          />
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading || locked}
            className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center
              shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/40 transition-all duration-200
              disabled:opacity-30 disabled:cursor-not-allowed disabled:shadow-none shrink-0"
          >
            <Send size={18} className="text-black" />
          </motion.button>
        </div>
        <p className="text-[9px] text-gray-600 font-bold uppercase tracking-widest mt-2 text-center">
          Press Enter to send · Shift+Enter for new line
        </p>
      </div>
    </Card>
  );
};

export default AIMentorPanel;
