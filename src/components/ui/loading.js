import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ className, size = 'default' }) {
  const sizes = {
    sm: 'h-4 w-4',
    default: 'h-6 w-6',
    lg: 'h-8 w-8',
  };

  return (
    <Loader2
      className={cn('animate-spin', sizes[size], className)}
    />
  );
}

export function LoadingCard({ title = 'Loading...', className }) {
  return (
    <div className={cn('rounded-lg border bg-card p-6', className)}>
      <div className="flex items-center space-x-2">
        <LoadingSpinner />
        <span className="text-sm text-muted-foreground">{title}</span>
      </div>
    </div>
  );
}

export function LoadingTable({ rows = 5 }) {
  return (
    <div className="w-full">
      <div className="space-y-2">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-12 bg-muted animate-pulse rounded" />
        ))}
      </div>
    </div>
  );
}
