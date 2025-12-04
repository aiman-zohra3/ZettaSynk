import React from 'react';

export function Shimmer({ className = "" }) {
  return (
    <div
      className={`animate-pulse bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 bg-[length:200%_100%] rounded ${className}`}
      style={{
        animation: 'shimmer 1.5s ease-in-out infinite',
      }}
    >
      <style jsx>{`
        @keyframes shimmer {
          0% {
            background-position: -200% 0;
          }
          100% {
            background-position: 200% 0;
          }
        }
      `}</style>
    </div>
  );
}

export function ModuleCardSkeleton() {
  return (
    <div className="border rounded-lg p-6 space-y-4">
      {/* Header with icon and badge */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Shimmer className="h-8 w-8 rounded" />
          <div className="space-y-2">
            <Shimmer className="h-5 w-24 rounded" />
          </div>
        </div>
        <Shimmer className="h-6 w-16 rounded-full" />
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Shimmer className="h-4 w-full rounded" />
        <Shimmer className="h-4 w-3/4 rounded" />
      </div>

      {/* Footer with records and button */}
      <div className="flex items-center justify-between pt-4">
        <div className="space-y-2">
          <Shimmer className="h-6 w-16 rounded" />
          <Shimmer className="h-3 w-20 rounded" />
        </div>
        <Shimmer className="h-9 w-24 rounded" />
      </div>
    </div>
  );
}

export function StatsCardSkeleton() {
  return (
    <div className="border rounded-lg p-6 space-y-3">
      <div className="flex items-center justify-between">
        <Shimmer className="h-4 w-24 rounded" />
        <Shimmer className="h-4 w-4 rounded" />
      </div>
      <Shimmer className="h-8 w-16 rounded" />
      <Shimmer className="h-3 w-32 rounded" />
    </div>
  );
}
