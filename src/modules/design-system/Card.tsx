import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function Card({ className = '', children, ...rest }: CardProps) {
  return (
    <div className={cn('rounded-2xl border border-line bg-panel p-4 text-fg', className)} {...rest}>
      {children}
    </div>
  );
}
