import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function Card({ className = '', children, ...rest }: CardProps) {
  return (
    <div
      className={`rounded-2xl bg-cathex-surface p-5 text-cathex-text shadow-sm ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );
}
