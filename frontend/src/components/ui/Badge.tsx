import { type ReactNode } from 'react';
import { cn } from '../../utils';

type BadgeVariant = 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'danger' | 'neutral';

const variants: Record<BadgeVariant, string> = {
  primary: 'bg-primary-100 text-primary-700 dark:bg-primary-500/20 dark:text-primary-300',
  secondary: 'bg-secondary-100 text-secondary-700 dark:bg-secondary-500/20 dark:text-secondary-300',
  accent: 'bg-accent-100 text-accent-700 dark:bg-accent-500/20 dark:text-accent-300',
  success: 'bg-success-100 text-success-700 dark:bg-success-500/20 dark:text-success-300',
  warning: 'bg-warning-100 text-warning-700 dark:bg-warning-500/20 dark:text-warning-300',
  danger: 'bg-danger-100 text-danger-700 dark:bg-danger-500/20 dark:text-danger-300',
  neutral: 'bg-ink-100 text-ink-600 dark:bg-ink-700 dark:text-ink-300',
};

export function Badge({
  variant = 'neutral',
  children,
  className,
  dot,
}: {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold',
        variants[variant],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
