import React from 'react';
import Navbar from './Navbar';
import LoadingSpinner from './ui/LoadingSpinner';
import { useFinance } from '../context/FinanceContext';

const Layout = ({ children }) => {
  const { loading } = useFinance();

  return (
    <div className="min-h-screen bg-[#0f172a] text-white selection:bg-[#10b981]/30">
      <LoadingSpinner visible={loading} />
      <Navbar />
      
      {/* pt matches fixed Navbar (h-20 = 5rem) + small gap so titles aren’t clipped */}
      <main className="container mx-auto px-4 sm:px-6 pt-[5.5rem] pb-10 md:pt-24 md:pb-12">
        {children}
      </main>
    </div>
  );
};

export default Layout;
