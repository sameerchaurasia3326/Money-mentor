import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { currencies } from '../constants/currencies';
import { Globe, LayoutDashboard, MessageSquare, Wallet, LogOut, Activity, Flame, Sparkles, Receipt, Users, ScanLine } from 'lucide-react';
import { motion } from 'framer-motion';

const Navbar = () => {
  const { currency, setCurrency } = useFinance();
  const { user, logout, isAuthenticated } = useAuth();

  return (
    <nav className="fixed top-0 w-full z-50 border-b border-white/5 bg-black/40 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
        <NavLink to="/dashboard" className="flex items-center gap-3 group">
          <div className="w-10 h-10 bg-gradient-to-br from-[#10b981] to-[#0ea5e9] rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-110 transition-transform">
            <Wallet className="text-black" size={22} />
          </div>
          <span className="text-xl font-black tracking-tighter uppercase italic bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">
            Money Mentor
          </span>
        </NavLink>

        <div className="hidden md:flex flex-wrap items-center justify-center gap-x-2 gap-y-2 max-w-4xl">
          {isAuthenticated && (
            <>
              <NavLink 
                to="/dashboard" 
                className={({ isActive }) => `flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest transition-colors ${isActive ? 'text-[#10b981]' : 'text-gray-400 hover:text-white'}`}
              >
                <LayoutDashboard size={14} /> Home
              </NavLink>
              <NavLink to="/health" className={({ isActive }) => `flex items-center gap-1 text-[10px] font-black uppercase tracking-widest ${isActive ? 'text-[#10b981]' : 'text-gray-400 hover:text-white'}`}><Activity size={14} /> Health</NavLink>
              <NavLink to="/fire-roadmap" className={({ isActive }) => `flex items-center gap-1 text-[10px] font-black uppercase tracking-widest ${isActive ? 'text-[#10b981]' : 'text-gray-400 hover:text-white'}`}><Flame size={14} /> FIRE</NavLink>
              <NavLink to="/life-events" className={({ isActive }) => `flex items-center gap-1 text-[10px] font-black uppercase tracking-widest ${isActive ? 'text-[#10b981]' : 'text-gray-400 hover:text-white'}`}><Sparkles size={14} /> Events</NavLink>
              <NavLink to="/tax" className={({ isActive }) => `flex items-center gap-1 text-[10px] font-black uppercase tracking-widest ${isActive ? 'text-[#10b981]' : 'text-gray-400 hover:text-white'}`}><Receipt size={14} /> Tax</NavLink>
              <NavLink to="/couples" className={({ isActive }) => `flex items-center gap-1 text-[10px] font-black uppercase tracking-widest ${isActive ? 'text-[#10b981]' : 'text-gray-400 hover:text-white'}`}><Users size={14} /> Couples</NavLink>
              <NavLink to="/portfolio-xray" className={({ isActive }) => `flex items-center gap-1 text-[10px] font-black uppercase tracking-widest ${isActive ? 'text-[#10b981]' : 'text-gray-400 hover:text-white'}`}><ScanLine size={14} /> MF X-Ray</NavLink>
              <NavLink 
                to="/chat" 
                className={({ isActive }) => `flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest transition-colors ${isActive ? 'text-[#10b981]' : 'text-gray-400 hover:text-white'}`}
              >
                <MessageSquare size={14} /> Chat
              </NavLink>
            </>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-full border border-white/10">
            <Globe size={16} className="text-[#10b981]" />
            <select 
              value={currency.code}
              onChange={(e) => {
                const selected = currencies.find(c => c.code === e.target.value);
                if (selected) setCurrency(selected);
              }}
              className="bg-transparent text-sm border-none focus:ring-0 font-bold uppercase cursor-pointer"
            >
              {currencies.map(c => (
                <option key={c.code} value={c.code} className="bg-black text-white py-2">
                  {c.symbol} {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>

          {isAuthenticated && (
            <button 
              onClick={logout}
              className="p-2 text-gray-400 hover:text-red-400 transition-colors"
              title="Logout"
            >
              <LogOut size={20} />
            </button>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
