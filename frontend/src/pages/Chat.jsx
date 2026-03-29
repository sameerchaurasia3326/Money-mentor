import React, { useState, useRef, useEffect } from 'react';
import { useFinance } from '../context/FinanceContext';
import { chatWithMentor } from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, User, Sparkles, Car, TrendingUp, AlertCircle, ChevronRight } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';

const Chat = () => {
  const { analysisResult, analysisStatus, formData, currency } = useFinance();
  const [messages, setMessages] = useState(() => {
    const saved = localStorage.getItem('chat_history');
    return saved ? JSON.parse(saved) : [];
  });
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
    localStorage.setItem('chat_history', JSON.stringify(messages));
  }, [messages, isTyping]);

  const highlightNumbers = (text) => {
    if (!text) return text;
    // Highlight currency, percentages, big numbers, and key terms
    const parts = text.split(/(\$|₹|€|\d+(?:\.\d+)?%?|Affordable|Recommended|Buy|Sell|Save|Invest|Analysis|Reasoning|Action Plan)/gi);
    return parts.map((part, i) => {
      const isHeader = /Analysis|Reasoning|Action Plan/i.test(part);
      const isDecision = /Affordable|Recommended|Buy|Sell|Save|Invest/i.test(part);
      const isNumber = /[\d.]+/.test(part);
      const isSymbol = /[\$|₹|€]/.test(part);
      
      if (isHeader) {
        return <span key={i} className="block text-lg font-black uppercase tracking-tighter text-white mt-4 mb-2 first:mt-0">{part}</span>;
      }
      if (isDecision) {
        return <span key={i} className="px-1.5 py-0.5 rounded bg-[#10b981]/20 text-[#10b981] font-black uppercase text-[10px] tracking-widest mx-1 border border-[#10b981]/20">{part}</span>;
      }
      if (isNumber || isSymbol) {
        return <span key={i} className="text-[#10b981] font-black">{part}</span>;
      }
      return part;
    });
  };

  if (analysisStatus !== 'COMPLETED' || !analysisResult) {
    return <Navigate to="/dashboard" replace />;
  }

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

  const handleSend = async (text) => {
    const userMsg = text || input.trim();
    if (!userMsg || isTyping) return;

    if (!text) setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    
    setIsTyping(true);
    try {
      const { data: response, error } = await chatWithMentor(userMsg, buildChatContext());
      if (error) {
        setMessages(prev => [...prev, { role: 'bot', content: "Error: " + error }]);
      } else {
        setMessages(prev => [...prev, { role: 'bot', content: response.response }]);
      }
    } catch (err) {
      setMessages(prev => [...prev, { role: 'bot', content: "I'm sorry, I encountered an error connecting to my core brain. Please try again." }]);
    } finally {
      setIsTyping(false);
    }
  };

  const suggestions = [
    { text: "Can I afford a car?", icon: <Car size={14} />, color: "emerald" },
    { text: "How much should I invest?", icon: <TrendingUp size={14} />, color: "blue" },
    { text: "Am I overspending?", icon: <AlertCircle size={14} />, color: "amber" },
  ];

  return (
    <div className="max-w-5xl mx-auto h-[calc(100vh-140px)] flex flex-col pt-4">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 pb-10 scrollbar-hide">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-12 max-w-2xl mx-auto">
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="w-24 h-24 bg-[#10b981]/10 rounded-[32px] flex items-center justify-center text-[#10b981] shadow-2xl"
            >
              <Bot size={48} />
            </motion.div>
            <div className="space-y-4">
              <div className="flex flex-col items-center gap-2">
                <h1 className="text-4xl font-black tracking-tighter">AI Money <span className="text-[#10b981]">Assistant</span></h1>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-600">Secure Context-Aware Session</p>
              </div>
              <p className="text-gray-400 font-medium text-lg leading-relaxed">
                Your financial strategy is drafted. Ask me anything about your health score, retirement plans, or current spending habits.
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
              {suggestions.map((s, idx) => (
                <button 
                  key={idx}
                  onClick={() => handleSend(s.text)}
                  className="group p-6 bg-white/5 border border-white/10 rounded-2xl text-left hover:bg-[#10b981]/10 hover:border-[#10b981]/50 transition-all active:scale-95 flex flex-col gap-3"
                >
                  <div className={`w-8 h-8 rounded-lg bg-${s.color}-500/10 flex items-center justify-center text-${s.color}-400 group-hover:scale-110 transition-transform`}>
                    {s.icon}
                  </div>
                  <span className="text-sm font-bold text-gray-300 group-hover:text-white transition-colors">{s.text}</span>
                  <ChevronRight size={14} className="text-gray-600 group-hover:text-[#10b981] group-hover:translate-x-1 transition-all mt-auto" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-8 max-w-4xl mx-auto pt-8">
            <div className="flex justify-between items-center mb-12">
               <div>
                <h2 className="text-2xl font-black uppercase tracking-tighter">Active Session</h2>
                <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Live Financial Context Integrated</p>
              </div>
              <button 
                onClick={() => setMessages([])}
                className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest text-gray-500 hover:text-red-400 hover:border-red-400/20 transition-all"
              >
                Reset intelligence
              </button>
            </div>
            <AnimatePresence>
              {messages.map((msg, idx) => (
                <motion.div 
                  key={idx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex gap-6 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-lg ${msg.role === 'user' ? 'bg-[#0ea5e9] text-black' : 'bg-[#10b981] text-black'}`}>
                      {msg.role === 'user' ? <User size={20} /> : <Bot size={20} />}
                    </div>
                    <div className={`p-6 rounded-[28px] shadow-xl ${msg.role === 'user' ? 'bg-[#0ea5e9]/10 text-white rounded-tr-none border border-[#0ea5e9]/20' : 'bg-white/5 text-gray-200 rounded-tl-none border border-white/10'}`}>
                      <div className="text-base font-medium leading-relaxed whitespace-pre-wrap">
                        {msg.role === 'bot' ? highlightNumbers(msg.content) : msg.content}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
              {isTyping && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                  <div className="bg-white/5 px-8 py-5 rounded-3xl flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:0s]" />
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.4s]" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Input Bar Area */}
      <div className="px-4 pb-8">
        <div className="max-w-4xl mx-auto relative">
          <Card className="!p-2 bg-white/5 !rounded-[32px] shadow-2xl overflow-visible" hover={false}>
            <form 
              onSubmit={(e) => { e.preventDefault(); handleSend(); }}
              className="flex items-center gap-2 p-3"
            >
              <div className="flex-1 relative group pl-4">
                <input 
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Tell me something like: How do I save $500 more?"
                  className="w-full bg-transparent border-none focus:ring-0 text-white font-bold tracking-tight text-lg placeholder:text-gray-600 block py-4"
                />
              </div>
              <Button 
                type="submit" 
                disabled={!input.trim() || isTyping} 
                className="!rounded-2xl h-14 w-14 !p-0 shadow-xl"
                icon={<Send size={24} />}
              />
            </form>
          </Card>
          <p className="text-center mt-4 text-[10px] font-black uppercase tracking-widest text-gray-600">
            Powered by <span className="text-emerald-500">MoneyMentor Core Agents</span> • Financial Independence Engine
          </p>
        </div>
      </div>
    </div>
  );
};

export default Chat;
