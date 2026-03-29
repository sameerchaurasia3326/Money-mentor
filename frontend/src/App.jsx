import React from 'react';
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { FinanceProvider } from './context/FinanceContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Chat from './pages/Chat';
import Auth from './pages/Auth';
import HealthScore from './pages/ps/HealthScore';
import FireRoadmap from './pages/ps/FireRoadmap';
import LifeEvents from './pages/ps/LifeEvents';
import TaxWizard from './pages/ps/TaxWizard';
import CouplesPlanner from './pages/ps/CouplesPlanner';
import PortfolioXRay from './pages/ps/PortfolioXRay';
import PageTransition from './components/PageTransition';

// Authenticated routes — no token → /auth (onboarding happens on the dashboard)
const DashboardRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/auth" replace />;
  return children;
};

function AppContent() {
  const location = useLocation();

  return (
    <Layout>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/auth" element={<PageTransition><Auth /></PageTransition>} />
          <Route path="/onboarding" element={<Navigate to="/dashboard" replace />} />
          <Route path="/" element={<DashboardRoute><PageTransition><Dashboard /></PageTransition></DashboardRoute>} />
          <Route path="/dashboard" element={<DashboardRoute><PageTransition><Dashboard /></PageTransition></DashboardRoute>} />
          <Route path="/chat" element={<DashboardRoute><PageTransition><Chat /></PageTransition></DashboardRoute>} />
          <Route path="/health" element={<DashboardRoute><PageTransition><HealthScore /></PageTransition></DashboardRoute>} />
          <Route path="/fire-roadmap" element={<DashboardRoute><PageTransition><FireRoadmap /></PageTransition></DashboardRoute>} />
          <Route path="/life-events" element={<DashboardRoute><PageTransition><LifeEvents /></PageTransition></DashboardRoute>} />
          <Route path="/tax" element={<DashboardRoute><PageTransition><TaxWizard /></PageTransition></DashboardRoute>} />
          <Route path="/couples" element={<DashboardRoute><PageTransition><CouplesPlanner /></PageTransition></DashboardRoute>} />
          <Route path="/portfolio-xray" element={<DashboardRoute><PageTransition><PortfolioXRay /></PageTransition></DashboardRoute>} />
        </Routes>
      </AnimatePresence>
    </Layout>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <FinanceProvider>
          <AppContent />
        </FinanceProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
