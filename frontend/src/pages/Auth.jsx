import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import InputField from '../components/ui/InputField';
import RupeeIcon from '../components/ui/RupeeIcon';
import { Mail, Lock, Sparkles, UserPlus, LogIn, Coins } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import FloatingMoneyItem from '../components/ui/FloatingMoney';

const FloatingMoneyBackground = () => {
  const elements = [...Array(12)].map((_, i) => ({
    id: i,
    icon: i % 2 === 0 ? <RupeeIcon color="#10b981" className="w-full h-full" /> : <Coins className="w-full h-full text-emerald-500" />,
    size: Math.random() * (24 - 12) + 12,
    left: `${Math.random() * 100}%`,
    opacity: Math.random() * (0.1 - 0.05) + 0.05,
    delay: `${Math.random() * 10}s`,
    duration: `${Math.random() * (15 - 8) + 8}s`,
    scale: Math.random() * (1.1 - 0.9) + 0.9,
    glow: `${Math.random() * (16 - 6) + 6}px`,
  }));

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {elements.map((el) => (
        <FloatingMoneyItem
          key={el.id}
          icon={el.icon}
          size={el.size}
          left={el.left}
          opacity={el.opacity}
          delay={el.delay}
          duration={el.duration}
          scale={el.scale}
          glow={el.glow}
        />
      ))}
    </div>
  );
};

const AnimatedBackground = () => (
  <div className="absolute inset-0 overflow-hidden z-0 pointer-events-none">
    <FloatingMoneyBackground />
    <motion.div
      animate={{
        scale: [1, 1.2, 1],
        x: [0, 100, 0],
        y: [0, 50, 0],
      }}
      transition={{
        duration: 20,
        repeat: Infinity,
        ease: "linear",
      }}
      className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] rounded-full bg-emerald-500/10 blur-[120px]"
    />
    <motion.div
      animate={{
        scale: [1, 1.3, 1],
        x: [0, -80, 0],
        y: [0, 100, 0],
      }}
      transition={{
        duration: 25,
        repeat: Infinity,
        ease: "linear",
      }}
      className="absolute top-[20%] -right-[5%] w-[35%] h-[35%] rounded-full bg-blue-500/10 blur-[100px]"
    />
  </div>
);

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setLoading(true);
    try {
      if (isLogin) {
        await login(email, password);
        navigate('/dashboard');
      } else {
        await register(email, password);
        setIsLogin(true);
        setPassword('');
        setSuccessMessage('Account created. Sign in with your email and password.');
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: { 
      opacity: 1, 
      scale: 1,
      transition: { 
        duration: 0.5,
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-950 to-black relative overflow-hidden">
      <AnimatedBackground />
      
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="max-w-md w-full px-6 relative z-10"
      >
        <Card className="!p-8 bg-white/10 backdrop-blur-xl border border-white/10 shadow-2xl rounded-3xl ring-1 ring-white/10 space-y-8 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-emerald-500/10 blur-3xl rounded-full" />
          
          <motion.div variants={itemVariants} className="absolute top-0 right-0 p-6">
            <Sparkles className="text-emerald-500/20 w-10 h-10" />
          </motion.div>

          <div className="text-center space-y-1 relative z-10">
            <motion.h2 variants={itemVariants} className="text-3xl font-bold uppercase text-white tracking-widest">
              Money Mentor
            </motion.h2>
            <motion.p variants={itemVariants} className="text-gray-400 text-sm font-medium">
              Your AI financial advisor
            </motion.p>
            
            <motion.div variants={itemVariants} className="flex bg-white/5 rounded-full p-1 mt-6 border border-white/5">
              <button 
                type="button"
                onClick={() => { setIsLogin(true); setError(''); setSuccessMessage(''); }}
                className={`flex-1 text-center py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${isLogin ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20' : 'text-gray-400 hover:text-white'}`}
              >
                Login
              </button>
              <button 
                type="button"
                onClick={() => { setIsLogin(false); setError(''); setSuccessMessage(''); }}
                className={`flex-1 text-center py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${!isLogin ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20' : 'text-gray-400 hover:text-white'}`}
              >
                Sign Up
              </button>
            </motion.div>
          </div>

          <motion.form 
            variants={itemVariants}
            className="mt-6 space-y-6 relative z-10" 
            onSubmit={handleSubmit}
          >
            <div className="space-y-4">
              <InputField
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                icon={<Mail size={18} />}
                required
              />
              <InputField
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                icon={<Lock size={18} />}
                required
              />
            </div>

            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-black uppercase tracking-widest text-center"
                >
                  {error}
                </motion.div>
              )}
              {successMessage && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase tracking-widest text-center"
                >
                  {successMessage}
                </motion.div>
              )}
            </AnimatePresence>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button
                type="submit"
                loading={loading}
                className="w-full py-3 mt-4 rounded-xl font-semibold bg-emerald-500 text-black shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 transition-all duration-300"
                icon={isLogin ? <LogIn size={20} /> : <UserPlus size={20} />}
              >
                {isLogin ? 'Login Now' : 'Create Account'}
              </Button>
            </motion.div>
          </motion.form>

          <motion.div variants={itemVariants} className="text-sm text-gray-400 mt-4 text-center relative z-10">
            <button
              type="button"
              onClick={() => { setIsLogin(!isLogin); setError(''); setSuccessMessage(''); }}
              className="hover:text-emerald-400 transition-colors"
            >
              {isLogin ? (
                <>Need a new account? <span className="text-emerald-500 hover:underline font-semibold">Register</span></>
              ) : (
                <>Already have an account? <span className="text-emerald-500 hover:underline font-semibold">Login</span></>
              )}
            </button>
          </motion.div>
        </Card>
      </motion.div>
    </div>
  );
};

export default Auth;
