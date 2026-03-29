import React from 'react';
import { Link } from 'react-router-dom';
import { useFinance } from '../../context/FinanceContext';
import Card from '../ui/Card';

/**
 * requireCompletedAnalysis: true for FIRE roadmap (needs AI recommendations)
 */
export default function ProfileGate({ children, requireCompletedAnalysis = false }) {
  const { analysisStatus } = useFinance();

  if (analysisStatus === 'NO_PROFILE' || analysisStatus === null) {
    return (
      <Card className="!p-10 text-center border border-amber-500/20 bg-amber-500/5" hover={false}>
        <p className="text-gray-300 mb-4 font-medium">
          Complete your 5-minute financial profile on the Dashboard (income, expenses, savings) to unlock this feature.
        </p>
        <Link to="/dashboard" className="text-emerald-400 font-black uppercase text-xs tracking-widest hover:underline">
          Open Dashboard
        </Link>
      </Card>
    );
  }

  if (requireCompletedAnalysis && analysisStatus !== 'COMPLETED') {
    return (
      <Card className="!p-10 text-center border border-amber-500/20 bg-amber-500/5" hover={false}>
        <p className="text-gray-300 mb-4 font-medium">
          Run <span className="text-white font-black">Generate analysis</span> on the Dashboard and wait for the AI pipeline to finish.
        </p>
        <Link to="/dashboard" className="text-emerald-400 font-black uppercase text-xs tracking-widest hover:underline">
          Open Dashboard
        </Link>
      </Card>
    );
  }

  return children;
}
