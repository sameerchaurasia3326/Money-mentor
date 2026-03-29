import React from 'react';

const Skeleton = ({ className = "" }) => {
  return (
    <div className={`relative overflow-hidden bg-white/5 rounded-2xl ${className}`}>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
    </div>
  );
};

export const DashboardSkeleton = () => {
  return (
    <div className="space-y-8 py-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-3">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>
        <Skeleton className="h-12 w-40" />
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Skeleton className="h-64 col-span-1" />
        <Skeleton className="h-64 lg:col-span-2" />
        <Skeleton className="h-64 col-span-1" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Skeleton className="h-[450px] lg:col-span-2" />
        <Skeleton className="h-[450px] col-span-1" />
      </div>
    </div>
  );
};

export default Skeleton;
