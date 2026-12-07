import { forwardRef, type HTMLAttributes } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '../../utils';

/**
 * Props for the Card component.
 * Extends Framer Motion's `HTMLMotionProps<'div'>`.
 */
interface CardProps extends HTMLMotionProps<'div'> {
  /**
   * Whether to apply the glassmorphism visual style.
   * @default true
   */
  glass?: boolean;
  /**
   * Enables slight vertical translation (-4px) and shadow glow effect on hover.
   * @default false
   */
  hover?: boolean;
  /**
   * Delay in seconds before running the entrance animation.
   * @default 0
   */
  delay?: number;
}

/**
 * Animated Card container component.
 * Supports glassmorphism styling, entrance animations, and interactive hover states.
 */
export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, glass = true, hover = false, delay = 0, children, ...props }, ref) => (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: 'easeOut' }}
      whileHover={hover ? { y: -4 } : undefined}
      className={cn(
        'rounded-3xl p-6 transition-shadow',
        glass
          ? 'glass shadow-glass dark:shadow-glass-dark'
          : 'bg-white dark:bg-ink-800 border border-ink-200 dark:border-ink-700',
        hover && 'hover:shadow-glow cursor-pointer',
        className,
      )}
      {...props}
    >
      {children}
    </motion.div>
  ),
);
Card.displayName = 'Card';

/**
 * Header container for the Card component.
 * Aligns titles and optional actions horizontally with bottom margin.
 */
export function CardHeader({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex items-start justify-between mb-4', className)} {...props}>
      {children}
    </div>
  );
}

/**
 * Title component for the Card.
 * Renders an `<h3>` element with theme-aware typography styling.
 */
export function CardTitle({ className, children, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn('text-lg font-bold text-ink-900 dark:text-ink-50', className)} {...props}>
      {children}
    </h3>
  );
}

/**
 * Subtitle or descriptive text component for the Card.
 * Renders a `<p>` element with muted theme-aware typography styling.
 */
export function CardDescription({ className, children, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('text-sm text-ink-500 dark:text-ink-400 mt-1', className)} {...props}>
      {children}
    </p>
  );
}

/**
 * Content section container for the Card component.
 * Serves as the main body wrapper for card items.
 */
export function CardContent({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('', className)} {...props}>
      {children}
    </div>
  );
}
