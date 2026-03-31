import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the JWT is missing or expired, protected routes return 401 — send user back to login
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const url = String(error.config?.url || '');
    if (
      status === 401 &&
      !url.includes('/login') &&
      !url.includes('/signup') &&
      !url.includes('/api/auth/register')
    ) {
      localStorage.removeItem('token');
      localStorage.removeItem('is_onboarded');
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/auth')) {
        window.location.assign('/auth');
      }
    }
    return Promise.reject(error);
  }
);

export const login = async (email, password) => {
  const response = await api.post('/login', { email, password });
  if (response.data.access_token) {
    localStorage.setItem('token', response.data.access_token);
  }
  return response.data;
};

/** Sign up only — does not store a session; user must log in afterward. */
export const register = async (email, password) => {
  const response = await api.post('/signup', { email, password });
  return response.data;
};

export const logout = () => {
  localStorage.removeItem('token');
};

export const analyzeFinancials = async (data) => {
  try {
    const response = await api.post('/api/analyze', data);
    return { data: response.data, error: null };
  } catch (error) {
    console.error('API Error (analyze):', error);
    return { data: null, error: error.response?.data?.detail || error.message };
  }
};

export const getAnalysisStatus = async () => {
  try {
    const response = await api.get('/api/analyze/status');
    return { data: response.data, error: null };
  } catch (error) {
    console.error('API Error (status):', error);
    return { data: null, error: error.response?.data?.detail || error.message };
  }
};

export const markOnboarded = async () => {
  try {
    const response = await api.patch('/api/user/onboarded');
    return { data: response.data, error: null };
  } catch (error) {
    console.error('API Error (markOnboarded):', error);
    return { data: null, error: error.response?.data?.detail || error.message };
  }
};

export const chatWithMentor = async (message, context = null) => {
  try {
    const body = { message };
    if (context && typeof context === 'object' && Object.keys(context).length > 0) {
      body.context = context;
    }
    const response = await api.post('/api/chat', body);
    return { data: response.data, error: null };
  } catch (error) {
    console.error('API Error (chat):', error);
    return { data: null, error: error.response?.data?.detail || error.message };
  }
};

/**
 * Build POST /api/decision body: all keys are numbers (never strings).
 * @param {{ income: unknown, expenses: unknown, savings: unknown, debt?: unknown, purchase_amount: unknown }} raw
 * @returns {{ income: number, expenses: number, savings: number, debt: number, purchase_amount: number }}
 */
export function buildPurchaseDecisionPayload(raw) {
  const income = Number(raw.income);
  const expenses = Number(raw.expenses);
  const savings = Number(raw.savings);
  const debt = Number(raw.debt ?? 0);
  const purchase_amount = Number(raw.purchase_amount);
  const out = { income, expenses, savings, debt, purchase_amount };
  for (const [key, val] of Object.entries(out)) {
    if (!Number.isFinite(val)) {
      throw new Error(`Invalid or missing numeric field: ${key}`);
    }
  }
  return out;
}

/**
 * Example (axios):
 *   const body = buildPurchaseDecisionPayload({
 *     income: 150000,
 *     expenses: 45000,
 *     savings: 500000,
 *     debt: 0,
 *     purchase_amount: 50000,
 *   });
 *   await api.post('/api/decision', body);
 *
 * Example (fetch):
 *   const body = buildPurchaseDecisionPayload({ ... });
 *   await fetch('http://localhost:8000/api/decision', {
 *     method: 'POST',
 *     headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
 *     body: JSON.stringify(body),
 *   });
 */
export const getFinancialDecision = async (payload) => {
  try {
    const body = buildPurchaseDecisionPayload(payload);
    const response = await api.post('/api/decision', body);
    return { data: response.data, error: null };
  } catch (error) {
    console.error('API Error (decision):', error);
    const msg = error.message?.includes('Invalid or missing')
      ? error.message
      : error.response?.data?.detail || error.message;
    return { data: null, error: msg };
  }
};

/** PS: 6-dimension Money Health (needs saved profile) */
export const getHealthDimensions = async () => {
  try {
    const response = await api.get('/api/ps/health-dimensions');
    return { data: response.data, error: null };
  } catch (error) {
    return { data: null, error: error.response?.data?.detail || error.message };
  }
};

/** PS: FIRE month-by-month roadmap (needs completed analysis) */
export const getFireRoadmap = async () => {
  try {
    const response = await api.get('/api/ps/fire-roadmap');
    return { data: response.data, error: null };
  } catch (error) {
    return { data: null, error: error.response?.data?.detail || error.message };
  }
};

export const postLifeEventAdvice = async (payload) => {
  try {
    const response = await api.post('/api/ps/life-event', payload);
    return { data: response.data, error: null };
  } catch (error) {
    return { data: null, error: error.response?.data?.detail || error.message };
  }
};

export const postTaxCompare = async (payload) => {
  try {
    const response = await api.post('/api/ps/tax/compare', payload);
    return { data: response.data, error: null };
  } catch (error) {
    return { data: null, error: error.response?.data?.detail || error.message };
  }
};

export const postCouplesPlan = async (payload) => {
  try {
    const response = await api.post('/api/ps/couples/plan', payload);
    return { data: response.data, error: null };
  } catch (error) {
    return { data: null, error: error.response?.data?.detail || error.message };
  }
};

export const uploadPortfolioXray = async (file) => {
  const token = localStorage.getItem('token');
  const form = new FormData();
  if (file) form.append('file', file);
  try {
    const res = await fetch(`${API_BASE_URL}/api/portfolio/xray`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    if (!res.ok) {
      const t = await res.text();
      return { data: null, error: t || res.statusText };
    }
    const data = await res.json();
    return { data, error: null };
  } catch (e) {
    return { data: null, error: e.message };
  }
};

export default api;
