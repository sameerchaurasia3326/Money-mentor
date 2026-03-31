import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getAnalysisStatus, markOnboarded } from '../services/api';
import { currencies } from '../constants/currencies';
import { useAuth } from './AuthContext';

const FinanceContext = createContext();

export const FinanceProvider = ({ children }) => {
  const { isAuthenticated, setUser } = useAuth();
  const [user_id] = useState(`user_${Math.random().toString(36).substr(2, 9)}`);
  const [formData, setFormData] = useState({
    age: 30,
    income: 100000,
    expenses: 40000,
    savings: 500000,
    total_savings: 500000,
    debt: 0,
    financial_goals: ['FIRE'],
  });
  const [currency, setCurrency] = useState(currencies[0]);
  const [analysisResult, setAnalysisResult] = useState(null);
  /** @type {null | 'NO_PROFILE' | 'PROCESSING' | 'COMPLETED'} */
  const [analysisStatus, setAnalysisStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const formatValue = (val) => {
    return new Intl.NumberFormat(currency.locale, {
      style: 'currency',
      currency: currency.code,
      maximumFractionDigits: 0,
    }).format(val);
  };

  const refreshFinanceState = useCallback(async (opts = {}) => {
    const silent = opts.silent === true;
    const token = localStorage.getItem('token');
    if (!token) {
      setAnalysisStatus(null);
      setAnalysisResult(null);
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    try {
      const { data, error } = await getAnalysisStatus();
      if (error || !data) {
        setAnalysisStatus('NO_PROFILE');
        setAnalysisResult(null);
        return;
      }
      setAnalysisStatus(data.status);
      if (data.profile) {
        setFormData((prev) => ({
          ...prev,
          age: data.profile.age ?? prev.age,
          income: data.profile.income ?? prev.income,
          expenses: data.profile.expenses ?? prev.expenses,
          savings: data.profile.savings ?? prev.savings,
          total_savings: data.profile.total_savings ?? data.profile.savings ?? prev.total_savings ?? prev.savings,
          debt: data.profile.debt ?? prev.debt,
        }));
        const c = currencies.find((x) => x.code === data.profile.currency);
        if (c) setCurrency(c);
      }
      if (data.status === 'COMPLETED' && data.data) {
        setAnalysisResult(data.data);
        if (localStorage.getItem('is_onboarded') !== 'true') {
          const { error: markErr } = await markOnboarded();
          if (!markErr) localStorage.setItem('is_onboarded', 'true');
        }
        setUser((prev) => (prev ? { ...prev, is_onboarded: true } : prev));
      } else {
        setAnalysisResult(null);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [setUser]);

  useEffect(() => {
    if (!isAuthenticated) {
      setAnalysisResult(null);
      setAnalysisStatus(null);
      setLoading(false);
      return;
    }
    refreshFinanceState();
  }, [isAuthenticated, refreshFinanceState]);

  return (
    <FinanceContext.Provider value={{
      user_id,
      formData,
      setFormData,
      currency,
      setCurrency,
      analysisResult,
      setAnalysisResult,
      analysisStatus,
      setAnalysisStatus,
      loading,
      setLoading,
      refreshFinanceState,
      formatValue,
    }}>
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => useContext(FinanceContext);
